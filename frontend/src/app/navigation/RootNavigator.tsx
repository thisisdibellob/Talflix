import React from 'react';
import {
  NavigationContainer,
  type LinkingOptions,
} from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { ContentDetailScreen } from '../../screens/detail/ContentDetailScreen';
import { DownloadsScreen } from '../../screens/downloads/DownloadsScreen';
import { MyListScreen } from '../../screens/my-list/MyListScreen';
import { SettingsScreen } from '../../screens/settings/SettingsScreen';
import { SplashScreen } from '../../screens/splash/SplashScreen';
import { AuthScreen } from '../../screens/auth/AuthScreen';
import { PasswordResetRequestScreen } from '../../screens/auth/PasswordResetRequestScreen';
import { PasswordResetScreen } from '../../screens/auth/PasswordResetScreen';
import { EmailVerificationScreen } from '../../screens/auth/EmailVerificationScreen';
import type { RootStackParamList } from '../../types/content';
import { MainTabs } from './MainTabs';
import { CreatorSearchResultsScreen } from '../../screens/search/CreatorSearchResultsScreen';

const Stack = createNativeStackNavigator<RootStackParamList>();
const linking: LinkingOptions<RootStackParamList> = {
  prefixes: ['talflix://', 'https://talflix.com'],
  config: {
    screens: {
      Detail: 'post',
      PasswordReset: 'password-reset',
      EmailVerification: 'email-verification',
    },
  },
};

export function RootNavigator() {
  return (
    <NavigationContainer linking={linking}>
      <Stack.Navigator
        initialRouteName="Splash"
        screenOptions={{ headerShown: false, animation: 'slide_from_right' }}
      >
        <Stack.Screen name="Splash" component={SplashScreen} />
        <Stack.Screen name="Main" component={MainTabs} />
        <Stack.Screen name="Detail" component={ContentDetailScreen} />
        <Stack.Screen name="MyList" component={MyListScreen} />
        <Stack.Screen
          name="CreatorSearchResults"
          component={CreatorSearchResultsScreen}
        />
        <Stack.Screen name="Downloads" component={DownloadsScreen} />
        <Stack.Screen name="Settings" component={SettingsScreen} />
        <Stack.Screen name="Auth" component={AuthScreen} />
        <Stack.Screen
          name="PasswordResetRequest"
          component={PasswordResetRequestScreen}
        />
        <Stack.Screen name="PasswordReset" component={PasswordResetScreen} />
        <Stack.Screen
          name="EmailVerification"
          component={EmailVerificationScreen}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
