import React from 'react';
import {View, Text, StyleSheet} from 'react-native';

let WebView: any = null;
let err: string | null = null;
try { WebView = require('@amazon-devices/webview').WebView; } catch (e: any) { err = e.message; }

export default function Level2() {
  if (err) return (
    <View style={s.root}>
      <Text style={s.h}>Level 2: WebView Import</Text>
      <Text style={s.fail}>❌ {err}</Text>
    </View>
  );
  return (
    <View style={s.root}>
      <Text style={s.h}>Level 2: WebView Inline HTML</Text>
      <Text style={s.ok}>✅ WebView module imported</Text>
      <WebView
        source={{html: '<html><body style="background:#111;color:#4caf50;font-size:32px;display:flex;align-items:center;justify-content:center;height:100vh;margin:0"><p>✅ WebView renders inline HTML</p></body></html>'}}
        allowFileAccess={true}
        domStorageEnabled={true}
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
  wv: {flex: 1, marginTop: 12},
});
