import React, { useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../constants/theme';
import type { SimpleCreatorInfo } from '../services/search/searchService';

type Props = {
  creator: SimpleCreatorInfo;
  onPress: (creator: SimpleCreatorInfo) => void;
  width?: number;
};

export function CreatorCard({ creator, onPress, width }: Props) {
  const [thumbnailFailed, setThumbnailFailed] = useState(false);

  useEffect(() => {
    setThumbnailFailed(false);
  }, [creator.thumbnailUrl]);

  return (
    <Pressable
      style={[styles.container, width ? { width } : undefined]}
      onPress={() => onPress(creator)}
    >
      <View style={styles.thumbnailWrap}>
        <View style={styles.placeholder} />
        {!thumbnailFailed && creator.thumbnailUrl ? (
          <Image
            source={{ uri: creator.thumbnailUrl }}
            style={styles.thumbnailImage}
            resizeMode="cover"
            onError={() => setThumbnailFailed(true)}
          />
        ) : null}
      </View>
      <Text style={styles.title} numberOfLines={1}>
        {creator.creator}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    width: 172,
    marginRight: 10,
    marginBottom: 12,
    alignItems: 'center',
  },
  thumbnailWrap: {
    width: '56%',
    aspectRatio: 1,
    borderRadius: 9999,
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
