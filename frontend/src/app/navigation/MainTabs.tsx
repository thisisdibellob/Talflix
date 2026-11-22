import React, { useRef } from 'react';
import { Alert, Animated, StyleSheet } from 'react-native';
import {
  createBottomTabNavigator,
  type BottomTabBarButtonProps,
} from '@react-navigation/bottom-tabs';
import { PlatformPressable } from '@react-navigation/elements';
import { colors } from '../../constants/theme';
import { HomeScreen } from '../../screens/home/HomeScreen';
import { NewWorkScreen } from '../../screens/new-work/NewWorkScreen';
import { SearchScreen } from '../../screens/search/SearchScreen';
import { UserScreen } from '../../screens/user/UserScreen';
import { LegacyIcon, type LegacyIconName } from '../../components/LegacyIcon';
import { useAppState } from '../AppState';
import {
  FLOATING_TAB_BAR_HEIGHT,
  useFloatingTabBarLayout,
} from './floatingTabBar';

export type MainTabParamList = {
  Home: undefined;
  Search: undefined;
  NewWork: undefined;
  User: undefined;
};

const Tab = createBottomTabNavigator<MainTabParamList>();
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

function FloatingTabButton({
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
            toValue: 0.92,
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

const tabScreenOptions = ({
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
  tabBarActiveBackgroundColor: '#42444B',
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

export function MainTabs() {
  const { ensureAuthentication, ready } = useAppState();
  const { bottom, left, right } = useFloatingTabBarLayout();

  return (
    <Tab.Navigator
      safeAreaInsets={{ bottom: 0, left: 0, right: 0 }}
      screenOptions={props => ({
        ...tabScreenOptions(props),
        tabBarStyle: [
          styles.tabBar,
          { bottom, marginLeft: left, marginRight: right },
        ],
      })}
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
    position: 'absolute',
    height: FLOATING_TAB_BAR_HEIGHT,
    backgroundColor: 'rgba(45, 47, 54, 0.97)',
    borderRadius: 29,
    borderWidth: 1,
    borderTopWidth: 1,
    borderColor: '#494B52',
    paddingTop: 4,
    paddingBottom: 4,
    paddingHorizontal: 6,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 12,
  },
  tabItem: {
    borderRadius: 24,
    overflow: 'hidden',
  },
  buttonContainer: {
    flex: 1,
    // Android ripple은 자기 뷰의 borderRadius로 잘리지 않으므로 부모에서 둥글게 클리핑
    borderRadius: 24,
    overflow: 'hidden',
  },
  tabButton: {
    borderRadius: 24,
    overflow: 'hidden',
  },
  tabLabel: {
    fontSize: 9,
    fontWeight: '600',
    marginBottom: 1,
  },
});
