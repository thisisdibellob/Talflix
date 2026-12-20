import React, { useLayoutEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  StyleSheet,
  View,
  type StyleProp,
  type TextStyle,
} from 'react-native';

type Props = {
  value: number;
  /** 한 줄 높이. 숫자가 이만큼 밀려난다. */
  height: number;
  style: StyleProp<TextStyle>;
};

/** 값이 늘면 위로, 줄면 아래로 밀려나며 바뀌는 숫자. */
export function RollingCount({ value, height, style }: Props) {
  const [shown, setShown] = useState({ current: value, previous: value });
  const progress = useRef(new Animated.Value(1)).current;

  // 값이 바뀐 렌더에서 바로 이전 값을 기억해 둔다.
  if (shown.current !== value) {
    setShown({ current: value, previous: shown.current });
  }

  const { current, previous } = shown;
  useLayoutEffect(() => {
    if (current === previous) {
      return;
    }
    progress.setValue(0);
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: 280,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
      isInteraction: false,
    });
    animation.start();
    return () => animation.stop();
  }, [current, previous, progress]);

  const offset = current >= previous ? height : -height;

  return (
    <View style={[styles.window, { height }]}>
      <Animated.Text
        style={[
          style,
          {
            transform: [
              {
                translateY: progress.interpolate({
                  inputRange: [0, 1],
                  outputRange: [offset, 0],
                }),
              },
            ],
          },
        ]}
      >
        {current}
      </Animated.Text>
      {current !== previous && (
        <Animated.Text
          accessibilityElementsHidden
          importantForAccessibility="no"
          style={[
            style,
            styles.leaving,
            {
              // 다 밀려난 뒤에는 완전히 숨긴다.
              opacity: progress.interpolate({
                inputRange: [0, 0.99, 1],
                outputRange: [1, 1, 0],
              }),
              transform: [
                {
                  translateY: progress.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0, -offset],
                  }),
                },
              ],
            },
          ]}
        >
          {previous}
        </Animated.Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  window: { alignSelf: 'stretch', overflow: 'hidden' },
  leaving: { position: 'absolute', top: 0, left: 0, right: 0 },
});
