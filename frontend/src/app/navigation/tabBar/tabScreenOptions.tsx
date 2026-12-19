import React from 'react';
import { StyleSheet } from 'react-native';
import { isLiquidGlassSupported } from '@callstack/liquid-glass';
import type { BottomTabBarButtonProps } from '@react-navigation/bottom-tabs';
import {
  LegacyIcon,
  type LegacyIconName,
} from '../../../components/LegacyIcon';
import { NewWorkIcon } from '../../../components/NewWorkIcon';
import { colors } from '../../../constants/theme';
import { FLOATING_TAB_BAR_HEIGHT } from '../floatingTabBar';
import type { MainTabParamList } from '../types';
import { FloatingTabButton } from './FloatingTabButton';
import { TabBarBackground } from './TabBarBackground';
import {
  TAB_BAR_PADDING,
  TAB_BAR_RADIUS,
  TAB_ICON_SIZE,
  TAB_RADIUS,
} from './tabBarStyle';

const labels: Record<keyof MainTabParamList, string> = {
  Home: '홈',
  Search: '검색',
  NewWork: '새로운 작품',
  User: '마이페이지',
};
const icons: Record<
  Exclude<keyof MainTabParamList, 'NewWork'>,
  LegacyIconName
> = {
  Home: 'home',
  Search: 'search',
  User: 'user',
};

function TabIcon({
  name,
  focused,
}: {
  name: keyof MainTabParamList;
  focused: boolean;
}) {
  const color = focused ? colors.point : colors.muted;
  if (name === 'NewWork') {
    return <NewWorkIcon size={TAB_ICON_SIZE} color={color} />;
  }
  return <LegacyIcon name={icons[name]} size={TAB_ICON_SIZE} color={color} />;
}

/** 떠 있는 탭바의 탭별 화면 옵션. 위치(tabBarStyle의 bottom·좌우 여백)는 호출부에서 더한다. */
export const tabScreenOptions = ({
  route,
}: {
  route: { name: keyof MainTabParamList };
}) => ({
  headerShown: false,
  tabBarShowLabel: true,
  tabBarLabel: labels[route.name],
  tabBarLabelPosition: 'below-icon' as const,
  tabBarActiveTintColor: colors.point,
  tabBarInactiveTintColor: colors.secondaryText,
  tabBarBackground: () => <TabBarBackground />,
  tabBarActiveBackgroundColor: 'transparent',
  tabBarInactiveBackgroundColor: 'transparent',
  tabBarItemStyle: styles.tabItem,
  tabBarIconStyle: styles.tabIcon,
  tabBarLabelStyle: styles.tabLabel,
  tabBarHideOnKeyboard: true,
  tabBarButton: (props: BottomTabBarButtonProps) => (
    <FloatingTabButton {...props} />
  ),
  tabBarIcon: ({ focused }: { focused: boolean }) => (
    <TabIcon name={route.name} focused={focused} />
  ),
});

export const tabBarStyles = StyleSheet.create({
  tabBar: {
    position: 'absolute',
    height: FLOATING_TAB_BAR_HEIGHT,
    // 글래스는 자체 테두리 광택이 있어 배경색과 테두리를 비운다
    backgroundColor: isLiquidGlassSupported
      ? 'transparent'
      : 'rgba(45, 47, 54, 0.88)',
    borderRadius: TAB_BAR_RADIUS,
    borderWidth: isLiquidGlassSupported ? 0 : 1,
    borderTopWidth: isLiquidGlassSupported ? 0 : 1,
    borderColor: '#494B52',
    paddingTop: TAB_BAR_PADDING.vertical,
    paddingBottom: TAB_BAR_PADDING.vertical,
    paddingHorizontal: TAB_BAR_PADDING.horizontal,
    shadowOpacity: 0,
    elevation: 0,
  },
});

const styles = StyleSheet.create({
  tabItem: {
    borderRadius: TAB_RADIUS,
    overflow: 'hidden',
  },
  // 기본 아이콘 칸(31x28)이 글리프보다 커서 위아래 여백이 어긋나므로 크기를 맞춘다
  tabIcon: {
    width: TAB_ICON_SIZE,
    height: TAB_ICON_SIZE,
  },
  tabLabel: {
    fontSize: 10,
    lineHeight: 13,
    fontWeight: '600',
    includeFontPadding: false,
    marginTop: 1,
    // 아이콘 글리프 위쪽의 빈 여백만큼 올려 눈에 보이는 중심을 맞춘다
    marginBottom: 2,
  },
});
