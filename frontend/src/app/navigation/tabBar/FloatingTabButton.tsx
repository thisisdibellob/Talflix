import React, { useRef } from 'react';
import { Animated, StyleSheet } from 'react-native';
import type { BottomTabBarButtonProps } from '@react-navigation/bottom-tabs';
import { PlatformPressable } from '@react-navigation/elements';
import { TAB_PRESS_SCALE, TAB_RADIUS } from './tabBarStyle';

/** 누르는 동안 살짝 줄어들었다가 튕기며 돌아오는 탭 버튼. */
export function FloatingTabButton({
  style,
  onPressIn,
  onPressOut,
  ...props
}: BottomTabBarButtonProps) {
  const scale = useRef(new Animated.Value(1)).current;

  return (
    <Animated.View style={[styles.buttonContainer, { transform: [{ scale }] }]}>
      <PlatformPressable
        {...props}
        style={[style, styles.tabButton]}
        pressOpacity={0.65}
        android_ripple={{
          color: 'rgba(255, 255, 255, 0.18)',
          borderless: false,
        }}
        onPressIn={event => {
          Animated.timing(scale, {
            toValue: TAB_PRESS_SCALE,
            duration: 80,
            useNativeDriver: true,
          }).start();
          onPressIn?.(event);
        }}
        onPressOut={event => {
          Animated.spring(scale, {
            toValue: 1,
            speed: 24,
            bounciness: 6,
            useNativeDriver: true,
          }).start();
          onPressOut?.(event);
        }}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  buttonContainer: {
    flex: 1,
    // Android ripple은 자기 뷰의 borderRadius로 잘리지 않으므로 부모에서 둥글게 클리핑
    borderRadius: TAB_RADIUS,
    overflow: 'hidden',
  },
  tabButton: {
    // 기본값(위 정렬 + 안쪽 여백) 대신 아이콘과 라벨을 묶어 세로 가운데에 둔다
    justifyContent: 'center',
    padding: 0,
    borderRadius: TAB_RADIUS,
    overflow: 'hidden',
  },
});
