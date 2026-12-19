import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, I18nManager, StyleSheet, View } from 'react-native';
import { isLiquidGlassSupported } from '@callstack/liquid-glass';
import { useNavigationState } from '@react-navigation/native';
import { TAB_BAR_PADDING, TAB_PRESS_SCALE, TAB_RADIUS } from './tabBarStyle';

/** 선택된 탭 뒤로 미끄러지며 따라가는 배경. */
export function TabHighlight() {
  const index = useNavigationState(state => state.index);
  const count = useNavigationState(state => state.routes.length);
  const [trackWidth, setTrackWidth] = useState(0);
  const position = useRef(new Animated.Value(index)).current;

  useLayoutEffect(() => {
    const animation = Animated.timing(position, {
      toValue: index,
      duration: 250,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
      isInteraction: false,
    });
    animation.start();
    return () => animation.stop();
  }, [index, position]);

  const tabWidth = trackWidth / count;
  const translateX = useMemo(
    () =>
      position.interpolate({
        inputRange: [0, 1],
        outputRange: [0, I18nManager.isRTL ? -tabWidth : tabWidth],
      }),
    [position, tabWidth],
  );

  return (
    <View
      style={styles.highlightTrack}
      onLayout={event => setTrackWidth(event.nativeEvent.layout.width)}
    >
      <Animated.View
        style={[
          styles.highlight,
          {
            width: tabWidth,
            transform: [{ translateX }, { scale: TAB_PRESS_SCALE }],
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  highlightTrack: {
    position: 'absolute',
    top: TAB_BAR_PADDING.vertical,
    bottom: TAB_BAR_PADDING.vertical,
    left: TAB_BAR_PADDING.horizontal,
    right: TAB_BAR_PADDING.horizontal,
  },
  highlight: {
    position: 'absolute',
    start: 0,
    top: 0,
    bottom: 0,
    // 글래스 위에서는 뒤 배경이 비치도록 반투명하게 둔다
    backgroundColor: isLiquidGlassSupported
      ? 'rgba(255, 255, 255, 0.14)'
      : '#42444B',
    borderRadius: TAB_RADIUS,
    borderCurve: 'continuous',
  },
});
