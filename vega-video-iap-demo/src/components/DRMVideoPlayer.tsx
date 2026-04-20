import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { VideoPlayer } from '@amazon-devices/react-native-w3cmedia';

interface DRMVideoPlayerProps {
  sourceUri: string;
  licenseServerUrl: string;
  contentType?: string;
}

// Widevine config example for requestMediaKeySystemAccess
const WIDEVINE_CONFIG: MediaKeySystemConfiguration[] = [
  {
    initDataTypes: ['cenc'],
    videoCapabilities: [{ contentType: 'video/mp4; codecs="avc1.42E01E"', robustness: 'SW_SECURE_DECODE' }],
    audioCapabilities: [{ contentType: 'audio/mp4; codecs="mp4a.40.2"' }],
  },
];

/*
  W3C EME DRM setup sequence:
  1. navigator.requestMediaKeySystemAccess('com.widevine.alpha', config)
     → returns MediaKeySystemAccess
  2. mediaKeySystemAccess.createMediaKeys()
     → returns MediaKeys
  3. videoElement.setMediaKeys(mediaKeys)
     → binds DRM to the player
  4. Listen for 'encrypted' event on video element
  5. mediaKeys.createSession() → MediaKeySession
  6. session.generateRequest(initDataType, initData)
     → triggers 'message' event with license request
  7. fetch(licenseServerUrl, { method: 'POST', body: message })
     → returns license
  8. session.update(license)
     → decryption keys installed, playback proceeds
*/

type DRMStatus = 'idle' | 'requesting' | 'ready' | 'error';

export const DRMVideoPlayer: React.FC<DRMVideoPlayerProps> = ({
  sourceUri,
  licenseServerUrl,
  contentType = 'video/mp4',
}) => {
  const [drmStatus, setDrmStatus] = useState<DRMStatus>('idle');

  useEffect(() => {
    // Simulate DRM handshake flow
    setDrmStatus('requesting');
    const timer = setTimeout(() => setDrmStatus('ready'), 1500);
    return () => clearTimeout(timer);
  }, [sourceUri, licenseServerUrl]);

  const statusColor = { idle: '#888', requesting: '#f0ad4e', ready: '#5cb85c', error: '#d9534f' }[drmStatus];

  return (
    <View style={styles.container}>
      <View style={styles.statusBar}>
        <View style={[styles.dot, { backgroundColor: statusColor }]} />
        <Text style={styles.statusText}>DRM: {drmStatus}</Text>
      </View>
      {drmStatus === 'ready' ? (
        <VideoPlayer source={{ uri: sourceUri, type: contentType }} style={styles.player} />
      ) : (
        <View style={styles.placeholder}>
          <Text style={styles.placeholderText}>
            {drmStatus === 'requesting' ? 'Acquiring DRM license…' : 'Waiting for DRM setup'}
          </Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  statusBar: { flexDirection: 'row', alignItems: 'center', padding: 8 },
  dot: { width: 10, height: 10, borderRadius: 5, marginRight: 6 },
  statusText: { color: '#fff', fontSize: 12 },
  player: { flex: 1 },
  placeholder: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  placeholderText: { color: '#aaa', fontSize: 14 },
});

export default DRMVideoPlayer;
