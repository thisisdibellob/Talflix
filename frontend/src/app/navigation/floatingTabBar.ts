import { useSafeAreaInsets } from 'react-native-safe-area-context';

export const FLOATING_TAB_BAR_HEIGHT = 58;

export function useFloatingTabBarLayout() {
  const insets = useSafeAreaInsets();
  const bottom = insets.bottom + 12;
  return {
    bottom,
    left: insets.left + 32,
    right: insets.right + 32,
    contentPaddingBottom: bottom + FLOATING_TAB_BAR_HEIGHT + 20,
  };
}
