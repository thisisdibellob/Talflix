import { useLayoutEffect, useRef } from 'react';
import { Animated, Easing } from 'react-native';

/**
 * active가 바뀔 때만 progress를 0 → 1로 재생한다.
 * 처음 화면에 나타날 때는 이미 눌린 상태여도 재생하지 않고 끝난 모습(1)으로 둔다.
 */
export function useToggleProgress(active: boolean, duration: number) {
  const progress = useRef(new Animated.Value(1)).current;
  const previous = useRef(active);

  // 새 아이콘이 완성된 모습으로 한 프레임 번쩍이지 않도록 그리기 전에 되감는다.
  useLayoutEffect(() => {
    if (previous.current === active) {
      return;
    }
    previous.current = active;
    progress.setValue(0);
    Animated.timing(progress, {
      toValue: 1,
      duration,
      easing: Easing.linear,
      useNativeDriver: true,
      isInteraction: false,
    }).start();
  }, [active, duration, progress]);

  // 화면을 벗어나면 재생을 멈춘다.
  useLayoutEffect(() => () => progress.stopAnimation(), [progress]);

  return progress;
}

/** 취소할 때 쓰는 약한 효과: 살짝 줄었다가 돌아온다. */
export function cancelScale(progress: Animated.Value) {
  return progress.interpolate({
    inputRange: [0, 0.2, 0.45, 1],
    outputRange: [1, 0.86, 1, 1],
  });
}
