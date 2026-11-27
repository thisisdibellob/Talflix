import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { HomeScreen } from '../../screens/home/HomeScreen';
import { NewWorkScreen } from '../../screens/new-work/NewWorkScreen';
import { SearchScreen } from '../../screens/search/SearchScreen';
import { UserScreen } from '../../screens/user/UserScreen';
import { useAppVersionCheck } from '../../hooks/useAppVersionCheck';
import { useAuthGate } from '../../hooks/useAuthGate';
import { useDelayedLoading } from '../../hooks/useDelayedLoading';
import { LoadingOverlay } from '../../components/LoadingOverlay';
import { useAuth } from '../providers/AuthProvider';
import { useFloatingTabBarLayout } from './floatingTabBar';
import { tabBarStyles, tabScreenOptions } from './tabBar/tabScreenOptions';
import type { MainTabParamList } from './types';

const Tab = createBottomTabNavigator<MainTabParamList>();

export function MainTabs() {
  const { isAuthenticated, ready } = useAuth();
  const runAuthenticated = useAuthGate();
  useAppVersionCheck();
  const { bottom, left, right } = useFloatingTabBarLayout();
  const tabLoading = useDelayedLoading({ delayMs: 500 });

  return (
    <>
      <Tab.Navigator
        safeAreaInsets={{ bottom: 0, left: 0, right: 0 }}
        screenOptions={props => ({
          ...tabScreenOptions(props),
          tabBarStyle: [
            tabBarStyles.tabBar,
            { bottom, marginLeft: left, marginRight: right },
          ],
        })}
        screenListeners={({ route, navigation }) => ({
          tabPress: event => {
            if (route.name === 'Home') {
              return;
            }
            if (route.name === 'User') {
              // 마이페이지는 비로그인도 들어가고, 화면이 로그인 안내를 보여 준다.
              // 세션 확인 결과는 isAuthenticated에 반영되므로 콜백은 비워 둔다.
              if (ready)
                runAuthenticated(
                  () => {},
                  () => {},
                );
              return;
            }
            if (ready && isAuthenticated) {
              // 메모리상 로그인 상태면 기본 탭 이동을 그대로 진행하고,
              // 토큰 확인(Keychain 읽기·필요 시 갱신)은 이동과 별개로 뒤에서 수행
              runAuthenticated(
                () => {},
                () => navigation.getParent()?.navigate('Auth'),
              );
              return;
            }
            event.preventDefault();
            if (ready) {
              // 세션 확인(토큰 갱신 포함)이 끝날 때까지 이동을 미룬다.
              // 0.5초 넘게 걸리면 불러오기 팝업을 띄우고, 팝업이 닫힌 뒤 이동한다.
              const result: { next?: () => void } = {};
              tabLoading
                .run(() =>
                  runAuthenticated(
                    () => {
                      result.next = () => navigation.navigate(route.name);
                    },
                    () => {
                      result.next = () =>
                        navigation.getParent()?.navigate('Auth');
                    },
                  ),
                )
                .then(() => result.next?.());
            }
          },
        })}
      >
        <Tab.Screen name="Home" component={HomeScreen} />
        <Tab.Screen name="Search" component={SearchScreen} />
        <Tab.Screen name="NewWork" component={NewWorkScreen} />
        <Tab.Screen name="User" component={UserScreen} />
      </Tab.Navigator>
      <LoadingOverlay visible={tabLoading.visible} />
    </>
  );
}
