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
};

export function ContentCard({
  content,
  onPress,
  compact = false,
  width,
}: Props) {
  const image = getImageAsset(`img_${content.code}1`);
  return (
    <Pressable
      style={[
        styles.container,
        compact && styles.compact,
        width ? { width } : undefined,
      ]}
      onPress={() => onPress(content)}
    >
      <View style={styles.imageFrame}>
        {image ? (
          <Image source={image} style={styles.image} resizeMode="cover" />
        ) : (
          <View style={styles.placeholder} />
        )}
      </View>
      <Text style={styles.title} numberOfLines={1}>
        {content.title}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { width: 172, marginRight: 10, marginBottom: 12 },
  compact: { width: 150 },
  imageFrame: {
    aspectRatio: 16 / 9,
    overflow: 'hidden',
    borderRadius: 8,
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
});
