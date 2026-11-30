import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { colors } from '../../../constants/theme';
import { getImageAsset } from '../../../data/images.generated';

/** 0번은 빈 원, 1~4번은 기본 프로필 이미지. */
export function ProfileAvatar({
  index,
  size,
}: {
  index: number;
  size: number;
}) {
  const image = index > 0 ? getImageAsset(`profile_${index}`) : undefined;
  const shape = { width: size, height: size, borderRadius: size / 2 };
  return image ? (
    <Image source={image} style={[styles.base, shape]} />
  ) : (
    <View style={[styles.base, shape]} />
  );
}

const styles = StyleSheet.create({
  base: { backgroundColor: colors.surface },
});
