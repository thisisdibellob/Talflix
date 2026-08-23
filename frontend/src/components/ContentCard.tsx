import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { getImageAsset } from '../data/images.generated';
import type { Content } from '../types/content';
import { colors } from '../constants/theme';

type Props = {
  content: Content;
  onPress: (content: Content) => void;
  compact?: boolean;
  width?: number;
  variant?: 'mini' | 'original' | 'grid';
};

export function ContentCard({
  content,
  onPress,
  compact = false,
  width,
  variant = compact ? 'mini' : 'grid',
}: Props) {
  const image = getImageAsset(`img_${content.code}1`);
  return (
    <Pressable
      style={[
        styles.container,
        variant === 'mini' && styles.mini,
        variant === 'original' && styles.original,
        width ? { width } : undefined,
      ]}
      onPress={() => onPress(content)}
    >
      <View
        style={[
          styles.imageFrame,
          variant === 'original' && styles.originalImage,
        ]}
      >
        {image ? (
          <Image source={image} style={styles.image} resizeMode="cover" />
        ) : (
          <View style={styles.placeholder} />
        )}
      </View>
      <Text
        style={[
          styles.title,
          variant === 'mini' && styles.miniTitle,
          variant === 'original' && styles.originalTitle,
        ]}
        numberOfLines={1}
      >
        {content.title}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { width: 172, marginRight: 10, marginBottom: 12 },
  mini: { width: 150, height: 120, marginBottom: 0 },
  original: { width: 250, height: 180, marginBottom: 0 },
  imageFrame: {
    aspectRatio: 16 / 9,
    overflow: 'hidden',
    borderRadius: 10,
    backgroundColor: colors.surface,
  },
  image: { width: '100%', height: '100%' },
  placeholder: { flex: 1, backgroundColor: colors.surface },
  title: {
    color: colors.secondaryText,
    fontSize: 12,
    marginTop: 7,
    textAlign: 'center',
  },
  miniTitle: { fontSize: 10, marginTop: 6 },
  originalImage: { height: 140.625, aspectRatio: undefined },
  originalTitle: { fontSize: 13, marginTop: 8 },
});
