import React, {useCallback, useRef, useState} from 'react';
import {View, Text, Pressable, StyleSheet} from 'react-native';

// In production, import from @amazon-devices/react-native-w3cmedia
// import {VideoPlayer} from '@amazon-devices/react-native-w3cmedia';

// Demo: simulated player UI
const SAMPLE_VIDEOS = [
  {id: '1', title: 'Big Buck Bunny', uri: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8', quality: 'HD' as const},
  {id: '2', title: 'Sintel (4K)', uri: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8', quality: '4K' as const},
  {id: '3', title: 'Tears of Steel', uri: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8', quality: 'SD' as const},
];

interface Props {
  canStream: (quality: 'SD' | 'HD' | '4K') => boolean;
  onUpgradePress: () => void;
}

export const NativeVideoPlayer: React.FC<Props> = ({canStream, onUpgradePress}) => {
  const [selectedVideo, setSelectedVideo] = useState(SAMPLE_VIDEOS[0]);
  const [isPlaying, setIsPlaying] = useState(false);

  const allowed = canStream(selectedVideo.quality);

  return (
    <View style={styles.container}>
      {/* Player area */}
      <View style={styles.playerArea}>
        {allowed ? (
          <View style={styles.videoSurface}>
            <Text style={styles.nowPlaying}>
              {isPlaying ? '▶' : '⏸'} {selectedVideo.title} [{selectedVideo.quality}]
            </Text>
            {/* In production: <VideoPlayer source={{uri: selectedVideo.uri}} /> */}
          </View>
        ) : (
          <View style={styles.lockedOverlay}>
            <Text style={styles.lockIcon}>🔒</Text>
            <Text style={styles.lockText}>{selectedVideo.quality} requires a higher tier</Text>
            <Pressable style={styles.upgradeBtn} onPress={onUpgradePress}>
              <Text style={styles.upgradeBtnText}>Upgrade Plan</Text>
            </Pressable>
          </View>
        )}
      </View>

      {/* Transport controls */}
      {allowed && (
        <View style={styles.controls}>
          <Pressable style={styles.controlBtn} onPress={() => setIsPlaying(!isPlaying)} hasTVPreferredFocus>
            <Text style={styles.controlText}>{isPlaying ? '⏸ Pause' : '▶ Play'}</Text>
          </Pressable>
        </View>
      )}

      {/* Video list */}
      <View style={styles.videoList}>
        {SAMPLE_VIDEOS.map(v => (
          <Pressable
            key={v.id}
            style={[styles.videoItem, selectedVideo.id === v.id && styles.videoItemActive]}
            onPress={() => {setSelectedVideo(v); setIsPlaying(false);}}>
            <Text style={styles.videoTitle}>{v.title}</Text>
            <Text style={[styles.videoBadge, !canStream(v.quality) && styles.videoBadgeLocked]}>
              {v.quality} {!canStream(v.quality) ? '🔒' : ''}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {flex: 1},
  playerArea: {height: 360, backgroundColor: '#000', justifyContent: 'center', alignItems: 'center'},
  videoSurface: {flex: 1, justifyContent: 'center', alignItems: 'center'},
  nowPlaying: {color: '#fff', fontSize: 28, fontWeight: 'bold'},
  lockedOverlay: {alignItems: 'center'},
  lockIcon: {fontSize: 64},
  lockText: {color: '#ccc', fontSize: 20, marginTop: 12},
  upgradeBtn: {marginTop: 16, backgroundColor: '#FF9900', paddingHorizontal: 32, paddingVertical: 12, borderRadius: 8},
  upgradeBtnText: {color: '#000', fontSize: 18, fontWeight: 'bold'},
  controls: {flexDirection: 'row', justifyContent: 'center', padding: 12, backgroundColor: '#111'},
  controlBtn: {backgroundColor: '#333', paddingHorizontal: 24, paddingVertical: 10, borderRadius: 6},
  controlText: {color: '#fff', fontSize: 18},
  videoList: {padding: 16},
  videoItem: {flexDirection: 'row', justifyContent: 'space-between', padding: 14, marginBottom: 8, backgroundColor: '#1a1a1a', borderRadius: 8, borderWidth: 2, borderColor: 'transparent'},
  videoItemActive: {borderColor: '#FF9900'},
  videoTitle: {color: '#fff', fontSize: 18},
  videoBadge: {color: '#4ECDC4', fontSize: 16, fontWeight: 'bold'},
  videoBadgeLocked: {color: '#666'},
});
