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
      <View style={styles.thumbnailWrap}>
        <View style={styles.placeholder} />
        {!thumbnailFailed && map.thumbnailUrl ? (
          <Image
            source={{ uri: map.thumbnailUrl }}
            style={styles.thumbnailImage}
            resizeMode="cover"
            onError={() => setThumbnailFailed(true)}
          />
        ) : null}
      </View>
      <Text style={styles.title} numberOfLines={1}>
        {map.title}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { width: 172, marginRight: 10, marginBottom: 12 },
  thumbnailWrap: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: colors.surface,
    position: 'relative',
  },
  placeholder: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  thumbnailImage: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
  },
  title: {
    color: colors.secondaryText,
    fontSize: 12,
    marginTop: 7,
    textAlign: 'center',
  },
});
