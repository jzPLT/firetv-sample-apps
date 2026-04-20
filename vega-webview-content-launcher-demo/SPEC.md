# Spec: Vega WebView Content Launcher Demo

## Objective

A demo app for Vega OS (Fire TV) that shows how a WebView-based streaming app can handle
Fire TV **Content Launcher** deep-links. The app:

1. Registers as a Content Launcher provider in its manifest
2. Receives `handleLaunchContent()` callbacks in the RN shell
3. Parses the `IContentSearch` parameters (contentId, title, season/episode, autoPlay)
4. Bridges the parsed intent to the WebView via `injectJavaScript` (same pattern as the IAP demo)
5. The WebView renders a "Now Playing / Browsing" UI plus a **debug terminal** that logs every bridge call
6. Provides a **Simulate** panel in the RN UI so a tester can trigger launches without the Fire TV launcher / Alexa / KCP CLI

**Target audience:** Amazon Solution Engineers demoing Content Launcher integration to Fire TV partners
(U-NEXT, Hulu JP, DMM, AbemaTV, Lemino, etc.) that have web-based storefronts and use WebView on Vega.

## Why this demo

Partners with web-based apps often ask: "Our store is HTML. How do we react to Fire TV deep-links?"
This demo answers: Content Launcher runs in the RN shell (native API), and RN pushes the launch intent
into the WebView — the same bridge pattern already used for IAP.

## Tech Stack

- **Runtime:** React Native on Vega OS (KeplerScript 2.0)
- **WebView:** `@amazon-devices/webview` ^3.3.0
- **Content Launcher SDK:** `@amazon-devices/kepler-media-content-launcher` ^2.0.0
- **Kepler hooks:** `useComponentInstance()` from `@amazon-devices/react-native-kepler`
- **UI:** Single HTML file `store.html` loaded via `file:///pkg/assets/html/store.html`
- **Bridge:** `postMessage` (Web→RN) + `injectJavaScript` (RN→Web)
- **Test devices:** Callie (Vega), Karat (FOS8 — for reference, Content Launcher is Vega-first)

## Package / Ids

- package id: `com.example.vega.webviewcontentlauncher`
- component: `com.example.vega.webviewcontentlauncher.main`
- partner-id: `DEMO_PARTNER_ID` (placeholder — real partner-id assigned by Amazon)

## Project Structure

```
vega-webview-content-launcher-demo/
├── src/
│   └── App.tsx              → RN shell: WebView + CL handler + Simulate panel
├── assets/
│   └── html/
│       └── store.html       → "Now Playing / Browse" UI + debug terminal
├── manifest.toml            → Vega manifest with Content Launcher registration
├── package.json             → Dependencies + kepler config
├── app.json                 → Component ID registration
├── index.js                 → Entry point
├── tsconfig.json
├── metro.config.js
├── babel.config.js
├── SPEC.md                  → This file
├── PLAN.md
└── README.md
```

## Architecture

```
┌──────────────────────────────────────────────────────────────┐
│                         TV Screen                             │
│                                                               │
│  ┌────────────────────────────┬──────────────────────────────┐│
│  │                            │  Simulate Panel  (RN, 30%)   ││
│  │   WebView  (70% width)     │  ┌────────────────────────┐  ││
│  │                            │  │ ▶ Play "Demo Movie"    │  ││
│  │  ┌──────────────────────┐  │  │ ▶ Play "Show" S1E3     │  ││
│  │  │ Now Playing / Browse │  │  │ 🔍 Search "comedy"     │  ││
│  │  └──────────────────────┘  │  │ ✨ Custom payload…     │  ││
│  │  ┌──────────────────────┐  │  └────────────────────────┘  ││
│  │  │   Debug Terminal     │  │                              ││
│  │  │   > launch received  │  │  Status: ✓ CL registered    ││
│  │  │   < ack SUCCESS      │  │          partnerId=DEMO...  ││
│  │  └──────────────────────┘  │                              ││
│  └────────────────────────────┴──────────────────────────────┘│
└──────────────────────────────────────────────────────────────┘
```

Bridge flow (real Content Launcher invocation):

```
Fire TV Launcher / Alexa / KCP CLI
          │
          │ launchContent(searchParams, autoPlay)
          ▼
   ┌──────────────────┐
   │  RN App.tsx      │  handleLaunchContent()
   │                  │    ├─ parses IContentSearch
   │                  │    ├─ logs intentData
   │                  │    └─ injectJavaScript → WebView
   └──────────────────┘
          │
          ▼
   ┌──────────────────┐
   │  store.html      │  window.__onLaunch(payload)
   │                  │    ├─ updates "Now Playing"
   │                  │    └─ appends to debug terminal
   └──────────────────┘
```

Bridge flow (Simulate button — for quick local testing):

```
  Simulate Panel button press
          │
          ▼
   sameHandler(fakeContentSearch)   ← in-process, bypasses native
          │
          ▼
   injectJavaScript → WebView (same as real flow)
```

## Manifest additions (the key part)

```toml
[[components.interactive]]
id = "com.example.vega.webviewcontentlauncher.main"
runtime-module = "/com.amazon.kepler.keplerscript.runtime.loader_2@IKeplerScript_2_0"
launch-type = "singleton"
categories = ["com.amazon.category.main", "com.amazon.category.kepler.media"]

[[offers.module]]
id = "/com.example.vega.webviewcontentlauncher.module@IContentLauncher"
includes-messages = ["pkg://com.example.vega.webviewcontentlauncher.main"]

[[extras]]
key = "interface.provider"
component-id = "com.example.vega.webviewcontentlauncher.main"

[extras.value.application]
[[extras.value.application.interface]]
interface_name = "com.amazon.kepler.media.IContentLauncherServer"
attribute_options = ["partner-id"]
static-values = { partner-id = "DEMO_PARTNER_ID" }

[[needs.module]]
id = "/com.amazon.kepler.media@IContentLauncher1"
```

## Bridge contract

**RN → WebView (launch received):**
```js
window.__onLaunch({
  autoPlay: true,
  contentId: "amzn1.dv.gti.abc-123",
  type: "VIDEO",        // VIDEO | ACTOR | GENRE | ANY
  title: "Demo Movie",
  season: null,         // or "1"
  episode: null,        // or "3"
  raw: {…}              // full param list for inspection
})
```

**WebView → RN (optional user actions inside the web UI):**
```js
window.ReactNativeWebView.postMessage(JSON.stringify({
  type: "web_event", action: "played" | "browsed" | "clearLogs",
  payload: {…}
}))
```

RN ack back to the web via `__iapCallback`-style `__onAck` to confirm receipt.

## UI: Simulate Panel (RN side, the "easily testable" piece)

Plain RN `<Pressable>` buttons (D-pad focusable):

1. **▶ Quickplay — "Demo Movie"** — fires a VIDEO, autoPlay=true, contentId=`demo-movie-001`
2. **▶ Quickplay — "Demo Show" S1E3** — VIDEO + SEASON + EPISODE, autoPlay=true
3. **🔍 Search "comedy"** — GENRE + ANY, autoPlay=false
4. **✨ Custom (multi-GTI)** — 2 VIDEO params with external IDs, autoPlay=true
5. **🗑 Clear logs** — clears the debug terminal

Each button builds a synthetic `IContentSearch`-shaped object and dispatches through the same
`processLaunchIntent()` function the real handler uses. This way, the simulate path exercises the
exact same bridge code — if it works simulated, it works for real.

## Code style

- Functional components, hooks, try/catch for SDK calls
- `require()` for native modules (to gracefully degrade if package missing)
- `injectJavaScript` + global `window.__onLaunch` for RN→Web (HTML polls if it arrives before ready)
- All launch data JSON-stringified through the bridge

## Testing Strategy

### Simulate buttons (always works, no device)
Works in Metro dev / any Vega device. Tests the parse+bridge code path.

### Real Content Launcher (requires Vega device + KCP CLI)
1. Build + deploy via Vega Studio
2. Use KCP CLI to send a `launchContent` command to `com.example.vega.webviewcontentlauncher.main`
3. Verify:
   - RN debug log: `handleLaunchContent intentData={…}`
   - WebView "Now Playing" updates
   - Return status SUCCESS
4. Check device log: `adb shell journalctl --follow | grep webviewcontentlauncher`

### Unit testable pieces
`parseContentSearch(contentSearch)` is a pure function exported from App.tsx for future jest tests.

## Success Criteria

1. App builds with no TypeScript errors
2. App launches on Callie (or metro dev) without crashes
3. The WebView loads and shows the idle state
4. Pressing any Simulate button:
   - Appends a "← simulated launch" entry to the debug terminal
   - Updates the "Now Playing / Browsing" section in the WebView
   - Logs the parsed `intentData` in RN console
5. (If deployed to Vega device) A real KCP CLI `launchContent` command triggers the same UI update
6. `Status: ✓ CL registered` indicator lights up in the Simulate panel once `setHandlerForComponent` succeeds

## Boundaries

- **Always:** Use `allowFileAccess={true}` on WebView. `require()` native modules. Graceful fallback
  if Content Launcher SDK is missing (simulate-only mode).
- **Ask first:** Adding new manifest interfaces (Account Login, Content Personalization).
- **Never:** Actually play a video (no player — "Now Playing" is just a card). Call real partner
  APIs. Hardcode real partner-id.

## Open Questions — resolved

- **Partner-id:** placeholder `DEMO_PARTNER_ID` — documented in README.
- **V1 vs V2 handler API:** using V2 — `setHandlerForComponent(handler, componentInstance)`.
- **Autoplay=false semantics:** treated as "search/browse" → surfaces the ANY parameter in the UI.
