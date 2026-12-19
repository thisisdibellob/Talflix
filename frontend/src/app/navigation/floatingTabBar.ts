import { Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export const FLOATING_TAB_BAR_HEIGHT = 58;

export function useFloatingTabBarLayout() {
  const insets = useSafeAreaInsets();
  // iOS는 홈 인디케이터 영역이 비어 보이므로 안전 영역 안쪽으로 조금 내린다
  const bottom =
    Platform.OS === 'ios'
      ? Math.max(insets.bottom - 12, 12)
      : insets.bottom + 12;
  return {
    bottom,
    left: insets.left + 32,
    right: insets.right + 32,
    contentPaddingBottom: bottom + FLOATING_TAB_BAR_HEIGHT + 20,
  };
}
