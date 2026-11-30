import React from 'react';
import { StatusBar } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppProviders } from './src/app/providers/AppProviders';
import { RootNavigator } from './src/app/navigation/RootNavigator';
import { DownloadNotifier } from './src/components/downloads/DownloadNotifier';
import { colors } from './src/constants/theme';

function App() {
  return (
    <SafeAreaProvider>
      <StatusBar barStyle="light-content" backgroundColor={colors.background} />
      <AppProviders>
        <RootNavigator />
        <DownloadNotifier />
      </AppProviders>
    </SafeAreaProvider>
  );
}

export default App;
