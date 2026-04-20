import React from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';

interface ContentCard {
  contentId: string;
  title: string;
  quality?: string;
}

export function RecommendationRow({ items, title }: { items: ContentCard[]; title: string }) {
  return (
    <View style={styles.container}>
      <Text style={styles.heading}>{title}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {items.map((item) => (
          <View key={item.contentId} style={styles.card}>
            <View style={styles.thumbnail} />
            {item.quality && <Text style={styles.badge}>{item.quality}</Text>}
            <Text style={styles.title} numberOfLines={1}>{item.title}</Text>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginVertical: 12 },
  heading: { color: '#fff', fontSize: 18, fontWeight: '600', marginBottom: 8, marginLeft: 16 },
  card: { width: 140, marginHorizontal: 6 },
  thumbnail: { width: 140, height: 80, backgroundColor: '#333', borderRadius: 4 },
  badge: {
    position: 'absolute', top: 4, right: 4,
    backgroundColor: '#e50914', color: '#fff', fontSize: 10,
    paddingHorizontal: 4, paddingVertical: 1, borderRadius: 2, overflow: 'hidden',
  },
  title: { color: '#ccc', fontSize: 12, marginTop: 4 },
});
