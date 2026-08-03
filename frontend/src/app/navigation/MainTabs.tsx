import React from 'react';
import { StyleSheet, Text } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { colors } from '../../constants/theme';
import { HomeScreen } from '../../screens/home/HomeScreen';
import { NewWorkScreen } from '../../screens/new-work/NewWorkScreen';
import { SearchScreen } from '../../screens/search/SearchScreen';
import { UserScreen } from '../../screens/user/UserScreen';

export type MainTabParamList = {
  Home: undefined;
  Search: undefined;
  NewWork: undefined;
  User: undefined;
};

const Tab = createBottomTabNavigator<MainTabParamList>();
const icons: Record<keyof MainTabParamList, string> = {
  Home: '⌂',
  Search: '⌕',
  NewWork: '✦',
  User: '●',
};

function TabIcon({
  name,
  focused,
}: {
  name: keyof MainTabParamList;
  focused: boolean;
}) {
  return (
    <Text style={[styles.icon, focused && styles.activeIcon]}>
      {icons[name]}
    </Text>
  );
}

const tabScreenOptions = ({
  route,
}: {
  route: { name: keyof MainTabParamList };
}) => ({
  headerShown: false,
  tabBarShowLabel: false,
  tabBarStyle: styles.tabBar,
  tabBarIcon: ({ focused }: { focused: boolean }) => (
    <TabIcon name={route.name} focused={focused} />
  ),
});

export function MainTabs() {
  return (
    <Tab.Navigator screenOptions={tabScreenOptions}>
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Search" component={SearchScreen} />
      <Tab.Screen name="NewWork" component={NewWorkScreen} />
      <Tab.Screen name="User" component={UserScreen} />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: colors.background,
    borderTopColor: colors.surface,
    height: 66,
    paddingTop: 7,
  },
  icon: { fontSize: 25, color: colors.muted },
  activeIcon: { color: colors.point },
});
