import React from 'react';
import { StyleSheet } from 'react-native';
import type { BottomTabBarButtonProps } from '@react-navigation/bottom-tabs';
import {
  LegacyIcon,
  type LegacyIconName,
} from '../../../components/LegacyIcon';
import { colors } from '../../../constants/theme';
import { FLOATING_TAB_BAR_HEIGHT } from '../floatingTabBar';
import type { MainTabParamList } from '../types';
import { FloatingTabButton } from './FloatingTabButton';
import { TabHighlight } from './TabHighlight';
import { TAB_BAR_PADDING, TAB_RADIUS } from './tabBarStyle';

const labels: Record<keyof MainTabParamList, string> = {
  Home: '홈',
  Search: '검색',
  NewWork: '새로운 작품',
  User: '마이페이지',
};
const icons: Record<keyof MainTabParamList, LegacyIconName> = {
  Home: 'home',
  Search: 'search',
  NewWork: 'newWork',
  User: 'user',
};

function TabIcon({
  name,
  focused,
}: {
  name: keyof MainTabParamList;
  focused: boolean;
}) {
  return (
    <LegacyIcon
      name={icons[name]}
      size={23}
      color={focused ? colors.point : colors.muted}
    />
  );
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
  tabBarBackground: () => <TabHighlight />,
  tabBarActiveBackgroundColor: 'transparent',
  tabBarInactiveBackgroundColor: 'transparent',
  tabBarItemStyle: styles.tabItem,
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
    backgroundColor: 'rgba(45, 47, 54, 0.97)',
    borderRadius: 29,
    borderWidth: 1,
    borderTopWidth: 1,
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
  tabLabel: {
    fontSize: 9,
    fontWeight: '600',
    marginBottom: 1,
  },
});
