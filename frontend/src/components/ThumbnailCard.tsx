import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../constants/theme';
import { RemoteImage } from './RemoteImage';

type Props = {
  title: string;
  thumbnailUrl: string;
  onPress: () => void;
  width?: number;
  /** 'wide'는 16:9 맵 썸네일, 'round'는 원형 제작자 썸네일. */
  shape: 'wide' | 'round';
};

/** 썸네일 아래에 한 줄 제목이 붙는 카드. */
export function ThumbnailCard({
  title,
  thumbnailUrl,
  onPress,
  width,
  shape,
}: Props) {
  return (
    <Pressable
      style={[
        styles.container,
        shape === 'round' && styles.roundContainer,
        width ? { width } : undefined,
      ]}
      onPress={onPress}
    >
      <View
        style={[
          styles.thumbnail,
          shape === 'round' ? styles.round : styles.wide,
        ]}
      >
        <RemoteImage uri={thumbnailUrl} style={styles.image} />
      </View>
      <Text style={styles.title} numberOfLines={1}>
        {title}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { width: 172, marginRight: 10, marginBottom: 12 },
  roundContainer: { alignItems: 'center' },
  thumbnail: {
    overflow: 'hidden',
    backgroundColor: colors.surface,
    position: 'relative',
  },
  wide: { width: '100%', aspectRatio: 16 / 9, borderRadius: 10 },
  round: { width: '56%', aspectRatio: 1, borderRadius: 9999 },
  image: { width: '100%', height: '100%' },
  title: {
    color: colors.secondaryText,
    fontSize: 12,
    marginTop: 7,
    textAlign: 'center',
  },
});
