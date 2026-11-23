import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  Easing,
  I18nManager,
  StyleSheet,
  View,
} from 'react-native';
import {
  createBottomTabNavigator,
  type BottomTabBarButtonProps,
} from '@react-navigation/bottom-tabs';
import { PlatformPressable } from '@react-navigation/elements';
import { useNavigationState } from '@react-navigation/native';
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
const tabBarPadding = { horizontal: 6, vertical: 4 };
const tabRadius = 24;
const tabPressScale = 0.92;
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

function TabHighlight() {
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
            transform: [{ translateX }, { scale: tabPressScale }],
          },
        ]}
      />
    </View>
  );
}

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
            toValue: tabPressScale,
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

export function MainTabs() {
  const { ensureAuthentication, isAuthenticated, ready } = useAppState();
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
          if (ready && isAuthenticated) {
            // 메모리상 로그인 상태면 기본 탭 이동을 그대로 진행하고,
            // 토큰 확인(Keychain 읽기·필요 시 갱신)은 이동과 별개로 뒤에서 수행
            ensureAuthentication()
              .then(authenticated => {
                if (!authenticated) {
                  navigation.getParent()?.navigate('Auth');
                }
              })
              .catch(() =>
                Alert.alert('오류', '인증 상태를 확인하지 못했습니다.'),
              );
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
    paddingTop: tabBarPadding.vertical,
    paddingBottom: tabBarPadding.vertical,
    paddingHorizontal: tabBarPadding.horizontal,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 12,
  },
  highlightTrack: {
    position: 'absolute',
    top: tabBarPadding.vertical,
    bottom: tabBarPadding.vertical,
    left: tabBarPadding.horizontal,
    right: tabBarPadding.horizontal,
  },
  highlight: {
    position: 'absolute',
    start: 0,
    top: 0,
    bottom: 0,
    backgroundColor: '#42444B',
    borderRadius: tabRadius,
    borderCurve: 'continuous',
  },
  tabItem: {
    borderRadius: tabRadius,
    overflow: 'hidden',
  },
  buttonContainer: {
    flex: 1,
    // Android ripple은 자기 뷰의 borderRadius로 잘리지 않으므로 부모에서 둥글게 클리핑
    borderRadius: tabRadius,
    overflow: 'hidden',
  },
  tabButton: {
    borderRadius: tabRadius,
    overflow: 'hidden',
  },
  tabLabel: {
    fontSize: 9,
    fontWeight: '600',
    marginBottom: 1,
  },
});
