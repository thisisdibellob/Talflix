import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../constants/theme';

/** Bottom notice that fades out on its own; pass a new message object to show it again. */
export function Toast({
  message,
  onHide,
  bottomOffset = 24,
}: {
  message: { text: string } | null;
  onHide: () => void;
  /** 화면 아래 안전 영역에서 띄울 거리. */
  bottomOffset?: number;
}) {
  const opacity = useRef(new Animated.Value(0)).current;
  const insets = useSafeAreaInsets();
  useEffect(() => {
    if (!message) return;
    opacity.setValue(0);
    const animation = Animated.sequence([
      Animated.timing(opacity, { toValue: 1, duration: 150, useNativeDriver: true }),
      Animated.delay(2200),
      Animated.timing(opacity, { toValue: 0, duration: 250, useNativeDriver: true }),
    ]);
    animation.start(({ finished }) => finished && onHide());
    return () => animation.stop();
  }, [message, onHide, opacity]);
  if (!message) return null;
  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.toast, { bottom: insets.bottom + bottomOffset, opacity }]}
      accessibilityLiveRegion="polite"
    >
      <Text style={styles.text}>{message.text}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  toast: {
    position: 'absolute',
    left: 24,
    right: 24,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 10,
    backgroundColor: '#3A3C44',
  },
  text: { color: colors.text, fontSize: 13, textAlign: 'center' },
});
