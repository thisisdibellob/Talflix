import React from 'react';
import {
  NavigationContainer,
  type LinkingOptions,
} from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { ContentDetailScreen } from '../../screens/detail/ContentDetailScreen';
import { DownloadsScreen } from '../../screens/downloads/DownloadsScreen';
import { MapListScreen } from '../../screens/map-list/MapListScreen';
import { SettingsScreen } from '../../screens/settings/SettingsScreen';
import { ProfileEditScreen } from '../../screens/settings/ProfileEditScreen';
import { InquiryScreen } from '../../screens/settings/InquiryScreen';
import { LinkedAccountsScreen } from '../../screens/settings/LinkedAccountsScreen';
import { StorageScreen } from '../../screens/settings/StorageScreen';
import { OpenSourceLicensesScreen } from '../../screens/settings/OpenSourceLicensesScreen';
import { OpenSourceLicenseDetailScreen } from '../../screens/settings/OpenSourceLicenseDetailScreen';
import { SplashScreen } from '../../screens/splash/SplashScreen';
import { AuthScreen } from '../../screens/auth/AuthScreen';
import { PasswordResetRequestScreen } from '../../screens/auth/PasswordResetRequestScreen';
import { PasswordResetScreen } from '../../screens/auth/PasswordResetScreen';
import { EmailVerificationScreen } from '../../screens/auth/EmailVerificationScreen';
import { MainTabs } from './MainTabs';
import type { RootStackParamList } from './types';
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
        <Stack.Screen name="MapList" component={MapListScreen} />
        <Stack.Screen
          name="CreatorSearchResults"
          component={CreatorSearchResultsScreen}
        />
        <Stack.Screen name="Downloads" component={DownloadsScreen} />
        <Stack.Screen name="Settings" component={SettingsScreen} />
        <Stack.Screen name="ProfileEdit" component={ProfileEditScreen} />
        <Stack.Screen name="Inquiry" component={InquiryScreen} />
        <Stack.Screen name="LinkedAccounts" component={LinkedAccountsScreen} />
        <Stack.Screen name="Storage" component={StorageScreen} />
        <Stack.Screen
          name="OpenSourceLicenses"
          component={OpenSourceLicensesScreen}
        />
        <Stack.Screen
          name="OpenSourceLicenseDetail"
          component={OpenSourceLicenseDetailScreen}
        />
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
