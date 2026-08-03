import React, { useEffect } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import LottieView from 'lottie-react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../types/content';
import { colors } from '../../constants/theme';
import { getImageAsset } from '../../data/images.generated';

type Props = NativeStackScreenProps<RootStackParamList, 'Splash'>;

export function SplashScreen({ navigation }: Props) {
  useEffect(() => {
    const timer = setTimeout(() => navigation.replace('Main'), 1300);
    return () => clearTimeout(timer);
  }, [navigation]);

  return (
    <View style={styles.container}>
      <Image
        source={getImageAsset('splash_icon')}
        style={styles.logo}
        resizeMode="contain"
      />
      <LottieView
        source={require('../../../assets/animations/logo.json')}
        autoPlay
        loop
        style={styles.animation}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.splash,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logo: { width: 210, height: 120 },
  animation: { width: 130, height: 130 },
});
