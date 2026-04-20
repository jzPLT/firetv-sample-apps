import React from 'react';
import {View, Text, ScrollView, TouchableOpacity, StyleSheet} from 'react-native';

export default function Level1() {
  const [count, setCount] = React.useState(0);
  return (
    <ScrollView style={s.root}>
      <Text style={s.h}>Level 1: RN Core Components</Text>
      <Text style={s.ok}>✅ View, Text, ScrollView render OK</Text>
      <TouchableOpacity style={s.btn} onPress={() => setCount(c => c + 1)}>
        <Text style={s.btnTxt}>Tap count: {count}</Text>
      </TouchableOpacity>
      <Text style={s.ok}>{count > 0 ? '✅ TouchableOpacity works' : '⏳ Tap the button'}</Text>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  root: {flex: 1, backgroundColor: '#0a0a0a', padding: 40},
  h: {color: '#fff', fontSize: 22, fontWeight: 'bold', marginBottom: 20},
  ok: {color: '#4caf50', fontSize: 16, marginVertical: 8},
  btn: {backgroundColor: '#333', padding: 16, borderRadius: 8, marginVertical: 12},
  btnTxt: {color: '#fff', fontSize: 16, textAlign: 'center'},
});
