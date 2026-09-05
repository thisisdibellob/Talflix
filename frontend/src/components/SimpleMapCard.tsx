import React, { useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../constants/theme';
import type { SimpleMapInfo } from '../services/content/contentService';

type Props = {
  map: SimpleMapInfo;
  onPress: (map: SimpleMapInfo) => void;
  width?: number;
};

export function SimpleMapCard({ map, onPress, width }: Props) {
  const [thumbnailFailed, setThumbnailFailed] = useState(false);

  useEffect(() => {
    setThumbnailFailed(false);
  }, [map.thumbnailUrl]);

  return (
    <Pressable
      style={[styles.container, width ? { width } : undefined]}
      onPress={() => onPress(map)}
    >
      {map.thumbnailUrl && !thumbnailFailed ? (
        <Image
          source={{ uri: map.thumbnailUrl }}
          style={styles.thumbnail}
          resizeMode="cover"
          onError={() => setThumbnailFailed(true)}
        />
      ) : (
        <View style={styles.placeholder} />
      )}
      <Text style={styles.title} numberOfLines={1}>
        {map.title}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { width: 172, marginRight: 10, marginBottom: 12 },
  thumbnail: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: 10,
  },
  placeholder: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: 10,
    backgroundColor: colors.surface,
  },
  title: {
    color: colors.secondaryText,
    fontSize: 12,
    marginTop: 7,
    textAlign: 'center',
  },
});
