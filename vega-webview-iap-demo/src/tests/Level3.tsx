import React from 'react';
import {View, Text, StyleSheet} from 'react-native';

let WebView: any = null;
let err: string | null = null;
try { WebView = require('@amazon-devices/webview').WebView; } catch (e: any) { err = e.message; }

export default function Level3() {
  const [loadStatus, setLoadStatus] = React.useState('⏳ Loading file:// asset...');

  if (err) return (
    <View style={s.root}>
      <Text style={s.h}>Level 3: WebView File Asset</Text>
      <Text style={s.fail}>❌ WebView: {err}</Text>
    </View>
  );
  return (
    <View style={s.root}>
      <Text style={s.h}>Level 3: WebView File Asset</Text>
      <Text style={loadStatus.startsWith('✅') ? s.ok : loadStatus.startsWith('❌') ? s.fail : s.pending}>{loadStatus}</Text>
      <WebView
        source={{uri: 'file:///pkg/assets/html/store.html'}}
        javaScriptEnabled={true}
        allowFileAccess={true}
        domStorageEnabled={true}
        onLoad={() => setLoadStatus('✅ store.html loaded from file:///pkg/assets/')}
        onError={(e: any) => setLoadStatus(`❌ Load error: ${e.nativeEvent?.description || 'unknown'}`)}
        style={s.wv}
      />
    </View>
  );
}

const s = StyleSheet.create({
  root: {flex: 1, backgroundColor: '#0a0a0a', padding: 40},
  h: {color: '#fff', fontSize: 22, fontWeight: 'bold', marginBottom: 20},
  ok: {color: '#4caf50', fontSize: 16, marginVertical: 8},
  fail: {color: '#ff6b6b', fontSize: 16, marginVertical: 8},
  pending: {color: '#ffb74d', fontSize: 16, marginVertical: 8},
  wv: {flex: 1, marginTop: 12},
});
