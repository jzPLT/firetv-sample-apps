import React from 'react';
import {View, Text, ScrollView, StyleSheet} from 'react-native';

let PurchasingService: any = null;
let iapErr: string | null = null;
try {
  PurchasingService = require('@amazon-devices/keplerscript-appstore-iap-lib').PurchasingService;
} catch (e: any) { iapErr = e.message; }

export default function Level4() {
  const [result, setResult] = React.useState('⏳ Calling getUserData()...');

  React.useEffect(() => {
    if (!PurchasingService) { setResult(`❌ IAP import: ${iapErr}`); return; }
    setResult('✅ IAP module imported. Calling getUserData()...');
    PurchasingService.getUserData({})
      .then((r: any) => setResult(`✅ getUserData: ${JSON.stringify(r, null, 2)}`))
      .catch((e: any) => setResult(`⚠️ getUserData error (expected on dev device): ${e.message}`));
  }, []);

  return (
    <ScrollView style={s.root}>
      <Text style={s.h}>Level 4: IAP Module</Text>
      <Text style={s.ok}>Import: {iapErr ? `❌ ${iapErr}` : '✅ PurchasingService loaded'}</Text>
      <Text style={s.mono}>{result}</Text>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  root: {flex: 1, backgroundColor: '#0a0a0a', padding: 40},
  h: {color: '#fff', fontSize: 22, fontWeight: 'bold', marginBottom: 20},
  ok: {color: '#4caf50', fontSize: 16, marginVertical: 8},
  mono: {color: '#ccc', fontSize: 13, fontFamily: 'monospace', marginTop: 12},
});
