import React, {useEffect, useState} from 'react';
import {View, Text, Pressable, ScrollView, StyleSheet} from 'react-native';
import {NativeVideoPlayer} from '../components/NativeVideoPlayer';
import {WebViewVideoPlayer} from '../components/WebViewVideoPlayer';
import {DRMVideoPlayer} from '../components/DRMVideoPlayer';
import {RecommendationRow} from '../components/RecommendationRow';
import {SubEntService} from '../services/SubEntService';
import {ContentPersonalizationService} from '../services/ContentPersonalizationService';
import {EntitlementLevel} from '../types/iap';

type PlayerMode = 'native' | 'webview' | 'drm';

interface Props {
  navigation: any;
}

export const HomeScreen: React.FC<Props> = ({navigation}) => {
  const [mode, setMode] = useState<PlayerMode>('native');
  const [entitlement, setEntitlement] = useState<EntitlementLevel | null>(null);

  useEffect(() => {
    return SubEntService.subscribe(setEntitlement);
  }, []);

  const canStream = (quality: 'SD' | 'HD' | '4K') => SubEntService.canStream(quality);
  const goToStore = () => navigation.navigate('Store');
  const recommendations = ContentPersonalizationService.getRecommendations(6);

  const tabs: {key: PlayerMode; label: string}[] = [
    {key: 'native', label: 'React Native'},
    {key: 'webview', label: 'WebView'},
    {key: 'drm', label: 'DRM (EME)'},
  ];

  return (
    <ScrollView style={styles.container}>
      {/* Top bar */}
      <View style={styles.topBar}>
        <Text style={styles.appTitle}>Vega Video IAP Demo</Text>
        <View style={styles.topRight}>
          {entitlement ? (
            <Text style={styles.tierBadge}>{entitlement.tier.toUpperCase()} • {entitlement.quality}</Text>
          ) : (
            <Text style={styles.tierBadge}>FREE</Text>
          )}
          <Pressable style={styles.storeBtn} onPress={goToStore}>
            <Text style={styles.storeBtnText}>🛒 Store</Text>
          </Pressable>
        </View>
      </View>

      {/* Player mode tabs */}
      <View style={styles.tabs}>
        {tabs.map(t => (
          <Pressable
            key={t.key}
            style={[styles.tab, mode === t.key && styles.tabActive]}
            onPress={() => setMode(t.key)}
            hasTVPreferredFocus={mode === t.key}>
            <Text style={[styles.tabText, mode === t.key && styles.tabTextActive]}>{t.label}</Text>
          </Pressable>
        ))}
      </View>

      {/* Player */}
      <View style={styles.playerContainer}>
        {mode === 'native' && <NativeVideoPlayer canStream={canStream} onUpgradePress={goToStore} />}
        {mode === 'webview' && <WebViewVideoPlayer canStream={canStream} onUpgradePress={goToStore} />}
        {mode === 'drm' && (
          <DRMVideoPlayer
            sourceUri="https://example.com/content/dash/manifest.mpd"
            licenseServerUrl="https://license.example.com/widevine"
          />
        )}
      </View>

      {/* Recommendations */}
      <RecommendationRow
        title="Recommended For You"
        items={recommendations}
        onSelect={id => ContentPersonalizationService.reportUserActivity('BROWSE', id)}
      />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: '#0a0a0a'},
  topBar: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, backgroundColor: '#111'},
  appTitle: {color: '#fff', fontSize: 24, fontWeight: 'bold'},
  topRight: {flexDirection: 'row', alignItems: 'center', gap: 12},
  tierBadge: {color: '#FF9900', fontSize: 16, fontWeight: 'bold', backgroundColor: '#1a1a0a', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, borderWidth: 1, borderColor: '#FF9900'},
  storeBtn: {backgroundColor: '#FF9900', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 8},
  storeBtnText: {color: '#000', fontSize: 16, fontWeight: 'bold'},
  tabs: {flexDirection: 'row', backgroundColor: '#1a1a1a'},
  tab: {flex: 1, paddingVertical: 14, alignItems: 'center', borderBottomWidth: 3, borderBottomColor: 'transparent'},
  tabActive: {borderBottomColor: '#FF9900'},
  tabText: {color: '#666', fontSize: 16, fontWeight: 'bold'},
  tabTextActive: {color: '#FF9900'},
  playerContainer: {minHeight: 500},
});
