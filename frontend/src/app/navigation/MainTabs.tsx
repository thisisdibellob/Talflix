import React from 'react';
import { Alert, StyleSheet } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { colors } from '../../constants/theme';
import { HomeScreen } from '../../screens/home/HomeScreen';
import { NewWorkScreen } from '../../screens/new-work/NewWorkScreen';
import { SearchScreen } from '../../screens/search/SearchScreen';
import { UserScreen } from '../../screens/user/UserScreen';
import { LegacyIcon, type LegacyIconName } from '../../components/LegacyIcon';
import { useAppState } from '../AppState';

export type MainTabParamList = {
  Home: undefined;
  Search: undefined;
  NewWork: undefined;
  User: undefined;
};

const Tab = createBottomTabNavigator<MainTabParamList>();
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
      size={26}
      color={focused ? colors.point : colors.muted}
    />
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
  const { ensureAuthentication, ready } = useAppState();

  return (
    <Tab.Navigator
      screenOptions={tabScreenOptions}
      screenListeners={({ route, navigation }) => ({
        tabPress: event => {
          if (route.name === 'Home') {
            return;
          }
          event.preventDefault();
          if (ready) {
            ensureAuthentication()
              .then(authenticated => {
                if (authenticated) {
                  navigation.navigate(route.name);
                } else {
                  navigation.getParent()?.navigate('Auth');
                }
              })
              .catch(() =>
                Alert.alert('오류', '인증 상태를 확인하지 못했습니다.'),
              );
          }
        },
      })}
    >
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
    paddingTop: 5,
  },
});
