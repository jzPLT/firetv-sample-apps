/**
 * Vega WebView Content Launcher Demo
 * ------------------------------------
 * RN shell that:
 *   1. Registers as a Fire TV Content Launcher provider via @amazon-devices/kepler-media-content-launcher
 *   2. Parses incoming IContentSearch payloads into a flat LaunchIntent
 *   3. Pushes the intent into a WebView (bridge pattern matches vega-webview-iap-demo)
 *   4. Exposes a Simulate panel so the demo can be tested without Fire TV Launcher / KCP CLI
 *
 * Fails gracefully if the Content Launcher SDK is missing (the Simulate panel still works).
 */

import React, {useCallback, useEffect, useRef, useState} from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

// ── Native module imports (defensive — demo must still run in simulate-only mode) ────
let WebView: any = null;
let ContentLauncherServerComponent: any = null;
let ContentLauncherStatusType: any = {SUCCESS: 0, FAILURE: 1, AUTH_FAILED: 2, URL_NOT_AVAILABLE: 3};
let useComponentInstance: any = () => null;
let importErr: string | null = null;

try {
  WebView = require('@amazon-devices/webview').WebView;
} catch (e: any) {
  importErr = 'WebView: ' + e.message;
}
try {
  const cl = require('@amazon-devices/kepler-media-content-launcher');
  ContentLauncherServerComponent = cl.ContentLauncherServerComponent;
  ContentLauncherStatusType = cl.ContentLauncherStatusType ?? ContentLauncherStatusType;
} catch (e: any) {
  importErr = (importErr ? importErr + '\n' : '') + 'ContentLauncher: ' + e.message;
}
try {
  useComponentInstance = require('@amazon-devices/react-native-kepler').useComponentInstance;
} catch (e: any) {
  importErr = (importErr ? importErr + '\n' : '') + 'Kepler: ' + e.message;
}

// ── Types ─────────────────────────────────────────────────────────────────────────────
// ParameterEnum values from IContentSearch (stable as of kepler-media-content-launcher 2.0.x).
// See FrenchPress design doc: ACTOR=0, GENRE=6, TYPE=12, VIDEO=13, SEASON=14, EPISODE=15, ANY=13(no ext ids)
const PARAM_TYPE = {
  ACTOR: 0,
  GENRE: 6,
  TYPE: 12,
  VIDEO: 13,
  SEASON: 14,
  EPISODE: 15,
} as const;

export interface LaunchIntent {
  source: 'content-launcher' | 'simulate';
  autoPlay: boolean;
  contentId: string | null; // primary external id (gti, amzn_id, catalogContentId, etc.)
  type: string | null;      // VIDEO | GENRE | ACTOR | ANY | ...
  title: string | null;     // search value or display title
  season: string | null;
  episode: string | null;
  extras: Array<{name: string; value: string}>; // all external ids flattened
  rawParams: any[];         // echo of parameter list for inspection
}

// ── Pure parse function (exported for future jest tests) ──────────────────────────────
export function parseContentSearch(contentSearch: any, autoPlay: boolean): LaunchIntent {
  const parameterList = contentSearch?.getParameterList?.() ?? [];
  let contentId: string | null = null;
  let type: string | null = null;
  let title: string | null = null;
  let season: string | null = null;
  let episode: string | null = null;
  const extras: Array<{name: string; value: string}> = [];
  const rawParams: any[] = [];

  for (let i = 0; i < parameterList.length; i++) {
    const param = parameterList[i];
    const paramType = param.getParamType();
    const value = param.getValue();
    const externalIdList = param.getExternalIdList?.() ?? [];

    for (let j = 0; j < externalIdList.length; j++) {
      const extId = externalIdList[j];
      const n = extId.getName();
      const v = extId.getValue();
      extras.push({name: n, value: v});
      // Primary contentId heuristic — prefer the most specific identifier first.
      if (!contentId && (n === 'catalogContentId' || n === 'contentId' || n === 'amzn_id' || n === 'gti')) {
        contentId = v;
      }
    }

    switch (paramType) {
      case PARAM_TYPE.VIDEO:
        type = 'VIDEO';
        if (value) title = value;
        break;
      case PARAM_TYPE.SEASON:
        season = value;
        break;
      case PARAM_TYPE.EPISODE:
        episode = value;
        break;
      case PARAM_TYPE.ACTOR:
        type = type ?? 'ACTOR';
        if (!title) title = value;
        break;
      case PARAM_TYPE.GENRE:
        type = type ?? 'GENRE';
        if (!title) title = value;
        break;
      default:
        if (!title && value) title = value;
    }
    rawParams.push({paramType, value, externalIds: externalIdList.map((e: any) => ({name: e.getName(), value: e.getValue()}))});
  }

  return {
    source: 'content-launcher',
    autoPlay,
    contentId,
    type,
    title,
    season,
    episode,
    extras,
    rawParams,
  };
}

// ── Simulate presets (exercise the same dispatch path) ────────────────────────────────
const SIMULATE_PRESETS: Array<{label: string; build: () => LaunchIntent}> = [
  {
    label: '▶  Quickplay "Demo Movie"',
    build: () => ({
      source: 'simulate', autoPlay: true, contentId: 'demo-movie-001', type: 'VIDEO',
      title: 'Demo Movie', season: null, episode: null,
      extras: [{name: 'catalogContentId', value: 'demo-movie-001'}],
      rawParams: [],
    }),
  },
  {
    label: '▶  Quickplay "Demo Show" S1E3',
    build: () => ({
      source: 'simulate', autoPlay: true, contentId: 'demo-show-001', type: 'VIDEO',
      title: 'Demo Show', season: '1', episode: '3',
      extras: [{name: 'catalogContentId', value: 'demo-show-001'}],
      rawParams: [],
    }),
  },
  {
    label: '🔍  Search "comedy"',
    build: () => ({
      source: 'simulate', autoPlay: false, contentId: null, type: 'GENRE',
      title: 'comedy', season: null, episode: null,
      extras: [],
      rawParams: [],
    }),
  },
  {
    label: '✨  Multi-GTI (ambiguous)',
    build: () => ({
      source: 'simulate', autoPlay: true, contentId: 'demo-movie-a', type: 'VIDEO',
      title: 'Multiple Matches', season: null, episode: null,
      extras: [
        {name: 'catalogContentId', value: 'demo-movie-a'},
        {name: 'catalogContentId', value: 'demo-movie-b'},
      ],
      rawParams: [],
    }),
  },
  {
    label: '🗑  Clear WebView logs',
    build: () => ({
      source: 'simulate', autoPlay: false, contentId: '__clear__', type: 'CLEAR',
      title: null, season: null, episode: null, extras: [], rawParams: [],
    }),
  },
];

// ── App ───────────────────────────────────────────────────────────────────────────────
export default function App() {
  const webViewRef = useRef<any>(null);
  const componentInstance = useComponentInstance();
  const [clStatus, setClStatus] = useState<'unavailable' | 'pending' | 'registered' | 'error'>(
    ContentLauncherServerComponent ? 'pending' : 'unavailable',
  );
  const [clError, setClError] = useState<string | null>(null);
  const registeredRef = useRef(false);

  // Forward a launch intent to the WebView.
  const sendToWeb = useCallback((fnName: string, payload: any) => {
    const json = JSON.stringify(payload);
    const js = `if (window.${fnName}) window.${fnName}(${json}); else (window.__queue = window.__queue || []).push({fn: ${JSON.stringify(fnName)}, payload: ${json}}); true;`;
    webViewRef.current?.injectJavaScript(js);
  }, []);

  // Central dispatcher — both real and simulated launches flow through here.
  const processLaunchIntent = useCallback((intent: LaunchIntent) => {
    console.log('[CL] processLaunchIntent', JSON.stringify(intent));
    if (intent.type === 'CLEAR') {
      sendToWeb('__onClear', {});
      return;
    }
    sendToWeb('__onLaunch', intent);
  }, [sendToWeb]);

  // Register the Content Launcher handler once the componentInstance is ready.
  useEffect(() => {
    if (!ContentLauncherServerComponent) return; // SDK missing — simulate only
    if (!componentInstance || registeredRef.current) return;
    registeredRef.current = true;

    try {
      const factory = new ContentLauncherServerComponent();
      const handler = {
        async handleLaunchContent(contentSearch: any, autoPlay: boolean, _opts: any) {
          try {
            const intent = parseContentSearch(contentSearch, autoPlay);
            processLaunchIntent(intent);
            return factory.makeLauncherResponseBuilder()
              .contentLauncherStatus(ContentLauncherStatusType.SUCCESS)
              .build();
          } catch (e: any) {
            console.log('[CL] handler error:', e?.message);
            return factory.makeLauncherResponseBuilder()
              .contentLauncherStatus(ContentLauncherStatusType.FAILURE)
              .build();
          }
        },
      };
      const server = factory.getOrMakeServer();
      if (server.setHandlerForComponent) {
        server.setHandlerForComponent(handler, componentInstance);
      } else {
        server.setHandler(handler);
      }
      setClStatus('registered');
      console.log('[CL] registered for', componentInstance?.toString?.() ?? 'instance');
    } catch (e: any) {
      setClStatus('error');
      setClError(e?.message ?? String(e));
      console.log('[CL] register error:', e?.message);
    }
  }, [componentInstance, processLaunchIntent]);

  // Handle optional messages from the WebView (web_event).
  const onMessage = useCallback((event: any) => {
    let msg: any;
    try {
      msg = JSON.parse(event.nativeEvent.data);
    } catch {
      return;
    }
    if (msg?.type === 'web_event') {
      console.log('[web_event]', msg.action, msg.payload);
      sendToWeb('__onAck', {action: msg.action, received: true});
    }
  }, [sendToWeb]);

  if (importErr && !WebView) {
    // WebView absolutely required — bail with a useful error screen.
    return (
      <View style={styles.err}>
        <Text style={styles.errTitle}>Import Error</Text>
        <Text style={styles.errMsg}>{importErr}</Text>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      {/* Left: WebView */}
      <View style={styles.webPane}>
        <WebView
          ref={webViewRef}
          source={{uri: 'file:///pkg/assets/html/store.html'}}
          javaScriptEnabled={true}
          allowFileAccess={true}
          domStorageEnabled={true}
          onMessage={onMessage}
          onError={(e: any) =>
            console.log('WebView error:', e.nativeEvent?.description)
          }
          style={styles.webView}
        />
      </View>

      {/* Right: Simulate panel */}
      <View style={styles.sidePane}>
        <Text style={styles.sideTitle}>Simulate</Text>
        <Text style={styles.sideSub}>Trigger Content Launcher locally</Text>

        {SIMULATE_PRESETS.map((p, idx) => (
          <Pressable
            key={idx}
            style={(state: any) => [
              styles.btn,
              state.focused && styles.btnFocus,
              state.pressed && styles.btnPress,
            ]}
            onPress={() => processLaunchIntent(p.build())}>
            <Text style={styles.btnLabel}>{p.label}</Text>
          </Pressable>
        ))}

        <View style={styles.statusBox}>
          <Text style={styles.statusTitle}>Content Launcher</Text>
          <Text style={[styles.statusLine, statusColor(clStatus)]}>
            {statusIcon(clStatus)} {statusText(clStatus)}
          </Text>
          {clError && <Text style={styles.statusErr}>{clError}</Text>}
          {importErr && <Text style={styles.statusErr}>{importErr}</Text>}
          <Text style={styles.statusMeta}>partnerId: DEMO_PARTNER_ID</Text>
        </View>
      </View>
    </View>
  );
}

function statusIcon(s: string) {
  return s === 'registered' ? '✓' : s === 'unavailable' ? '⚠' : s === 'error' ? '✗' : '…';
}
function statusText(s: string) {
  return s === 'registered' ? 'Registered'
    : s === 'unavailable' ? 'SDK unavailable (simulate only)'
    : s === 'error' ? 'Registration failed'
    : 'Waiting for componentInstance';
}
function statusColor(s: string) {
  return {color: s === 'registered' ? '#4ade80' : s === 'error' ? '#f87171' : s === 'unavailable' ? '#facc15' : '#94a3b8'};
}

const styles = StyleSheet.create({
  root: {flex: 1, flexDirection: 'row', backgroundColor: '#0a0a0a'},
  webPane: {flex: 7},
  webView: {flex: 1},
  sidePane: {
    flex: 3, padding: 16, backgroundColor: '#111827',
    borderLeftWidth: 1, borderLeftColor: '#1f2937',
  },
  sideTitle: {color: '#f3f4f6', fontSize: 22, fontWeight: 'bold', marginBottom: 2},
  sideSub: {color: '#9ca3af', fontSize: 12, marginBottom: 12},
  btn: {
    backgroundColor: '#1f2937', paddingVertical: 12, paddingHorizontal: 14,
    borderRadius: 6, marginBottom: 8, borderWidth: 2, borderColor: 'transparent',
  },
  btnFocus: {borderColor: '#60a5fa', backgroundColor: '#1e3a8a'},
  btnPress: {backgroundColor: '#2563eb'},
  btnLabel: {color: '#e5e7eb', fontSize: 14, fontWeight: '500'},
  statusBox: {
    marginTop: 16, padding: 12, backgroundColor: '#0f172a', borderRadius: 6,
  },
  statusTitle: {color: '#9ca3af', fontSize: 11, textTransform: 'uppercase', marginBottom: 4},
  statusLine: {fontSize: 14, fontWeight: '600'},
  statusErr: {color: '#f87171', fontSize: 11, marginTop: 4, fontFamily: 'monospace'},
  statusMeta: {color: '#6b7280', fontSize: 11, marginTop: 4, fontFamily: 'monospace'},
  err: {flex: 1, backgroundColor: '#1a0a0a', justifyContent: 'center', alignItems: 'center', padding: 40},
  errTitle: {color: '#ff6b6b', fontSize: 24, fontWeight: 'bold', marginBottom: 16},
  errMsg: {color: '#ff9999', fontSize: 16, textAlign: 'center'},
});
