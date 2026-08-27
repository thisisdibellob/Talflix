import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { ContentDetailScreen } from '../../screens/detail/ContentDetailScreen';
import { MyListScreen } from '../../screens/my-list/MyListScreen';
import { SettingsScreen } from '../../screens/settings/SettingsScreen';
import { SplashScreen } from '../../screens/splash/SplashScreen';
import { AuthScreen } from '../../screens/auth/AuthScreen';
import type { RootStackParamList } from '../../types/content';
import { MainTabs } from './MainTabs';

const Stack = createNativeStackNavigator<RootStackParamList>();

export function RootNavigator() {
  return (
    <NavigationContainer
      linking={{
        prefixes: ['talflix://'],
        config: { screens: { Detail: 'post' } },
      }}
    >
      <Stack.Navigator
        initialRouteName="Splash"
        screenOptions={{ headerShown: false, animation: 'slide_from_right' }}
      >
        <Stack.Screen name="Splash" component={SplashScreen} />
        <Stack.Screen name="Main" component={MainTabs} />
        <Stack.Screen name="Detail" component={ContentDetailScreen} />
        <Stack.Screen name="MyList" component={MyListScreen} />
        <Stack.Screen name="Settings" component={SettingsScreen} />
        <Stack.Screen name="Auth" component={AuthScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
