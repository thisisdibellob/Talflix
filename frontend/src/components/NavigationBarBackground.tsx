import React from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../constants/theme';

/**
 * Android 시스템 내비게이션 바 영역을 앱 배경색으로 채운다.
 * Android 15부터는 화면이 바 뒤까지 그려져 콘텐츠가 비치므로 직접 덮는다.
 */
export function NavigationBarBackground() {
  const insets = useSafeAreaInsets();
  if (Platform.OS !== 'android') {
    return null;
  }
  return (
    <View
      pointerEvents="none"
      style={[styles.background, { height: insets.bottom }]}
    />
  );
}

const styles = StyleSheet.create({
  background: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.background,
  },
});
