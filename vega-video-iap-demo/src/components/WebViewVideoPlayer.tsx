import React from 'react';
import {View, Text, Pressable, StyleSheet} from 'react-native';
import {WebView} from '@amazon-devices/webview';

interface Props {
  canStream: (quality: 'SD' | 'HD' | '4K') => boolean;
  onUpgradePress: () => void;
}

export const WebViewVideoPlayer: React.FC<Props> = ({canStream, onUpgradePress}) => {
  const allowed = canStream('HD');

  if (!allowed) {
    return (
      <View style={styles.locked}>
        <Text style={styles.lockIcon}>🔒</Text>
        <Text style={styles.lockText}>WebView player requires Standard tier or above</Text>
        <Pressable style={styles.upgradeBtn} onPress={onUpgradePress}>
          <Text style={styles.upgradeBtnText}>Upgrade Plan</Text>
        </Pressable>
      </View>
    );
  }

  // In production, load your own hosted player page or local HTML
  // For demo, we load a local HTML file from assets
  return (
    <View style={styles.container}>
      <Text style={styles.header}>WebView Player (HTML5)</Text>
      <WebView
        source={{uri: 'file:///pkg/assets/html/player.html'}}
        javaScriptEnabled={true}
        hasTVPreferredFocus={true}
        style={styles.webview}
        onLoadStart={e => console.log('[WebView] Loading:', e.nativeEvent.url)}
        onError={e => console.log('[WebView] Error:', e.nativeEvent.url)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: '#000'},
  header: {color: '#4ECDC4', fontSize: 20, fontWeight: 'bold', padding: 16},
  webview: {flex: 1},
  locked: {flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#0a0a0a'},
  lockIcon: {fontSize: 64},
  lockText: {color: '#ccc', fontSize: 20, marginTop: 12, textAlign: 'center', paddingHorizontal: 40},
  upgradeBtn: {marginTop: 16, backgroundColor: '#FF9900', paddingHorizontal: 32, paddingVertical: 12, borderRadius: 8},
  upgradeBtnText: {color: '#000', fontSize: 18, fontWeight: 'bold'},
});
