import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { MaterialIcons } from '@react-native-vector-icons/material-icons';
import { useAuth } from '../../../app/providers/AuthProvider';
import { colors } from '../../../constants/theme';
import { getImageAsset } from '../../../data/images.generated';
import {
  AppleSignInCancelledError,
  isAppleSignInAvailable,
} from '../../../services/member/appleSignInService';
import { GoogleSignInCancelledError } from '../../../services/member/googleSignInService';
import type {
  LoginMethod,
  OAuthProvider,
} from '../../../services/member/memberService';
import { errorMessage } from '../../../utils/errorMessage';
import { SettingsGroup } from './SettingsGroup';

const providerNames: Record<OAuthProvider, string> = {
  google: 'Google',
  apple: 'Apple',
};

const methodNames: Record<LoginMethod, string> = {
  PASSWORD: '이메일',
  GOOGLE: 'Google',
  APPLE: 'Apple',
};

/** 설정 화면 행에 보여줄 요약. 예: "이메일 · Google" */
export function summarizeLoginMethods(methods: LoginMethod[]) {
  return methods.map(method => methodNames[method]).join(' · ');
}

/** 회원에게 연결된 로그인 수단을 보여주고, 빠진 소셜 계정을 연결한다. */
export function LinkedAccountsGroup({
  loginMethods,
}: {
  loginMethods: LoginMethod[];
}) {
  const { linkAccount } = useAuth();
  const [linking, setLinking] = useState<OAuthProvider | null>(null);
  const has = (method: LoginMethod) => loginMethods.includes(method);
  const googleLinked = has('GOOGLE');
  const appleLinked = has('APPLE');

  const link = async (provider: OAuthProvider) => {
    setLinking(provider);
    try {
      await linkAccount(provider);
      Alert.alert(
        '계정 연결',
        `${providerNames[provider]} 계정이 연결되었습니다.`,
      );
    } catch (reason) {
      if (
        reason instanceof GoogleSignInCancelledError ||
        reason instanceof AppleSignInCancelledError
      ) {
        return;
      }
      Alert.alert(
        '계정 연결 실패',
        errorMessage(reason, '계정을 연결하지 못했습니다.'),
      );
    } finally {
      setLinking(null);
    }
  };

  const status = (linked: boolean, provider?: OAuthProvider) => {
    if (linked) {
      return (
        <View style={styles.linked}>
          <MaterialIcons name="check-circle" size={16} color={colors.point} />
          <Text style={styles.linkedText}>연결됨</Text>
        </View>
      );
    }
    if (!provider) {
      return null;
    }
    if (linking === provider) {
      return <ActivityIndicator size="small" color={colors.point} />;
    }
    return <Text style={styles.linkText}>연결하기</Text>;
  };

  const row = (
    key: string,
    title: string,
    icon: React.ReactNode,
    linked: boolean,
    provider?: OAuthProvider,
  ) => {
    const canLink = !linked && provider && linking === null;
    return (
      <Pressable
        key={key}
        disabled={!canLink}
        onPress={canLink ? () => link(provider) : undefined}
        accessibilityRole={canLink ? 'button' : undefined}
        accessibilityLabel={
          linked ? `${title} 연결됨` : `${title} 계정 연결하기`
        }
        style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      >
        {icon}
        <Text style={styles.title}>{title}</Text>
        {status(linked, provider)}
      </Pressable>
    );
  };

  return (
    <SettingsGroup>
      {has('PASSWORD') &&
        row(
          'password',
          '이메일',
          <View style={[styles.icon, styles.mailIcon]}>
            <MaterialIcons name="mail-outline" size={16} color={colors.white} />
          </View>,
          true,
        )}
      {row(
        'google',
        'Google',
        <View style={[styles.icon, styles.googleIcon]}>
          <Image
            source={getImageAsset('google-logo')}
            style={styles.googleLogo}
          />
        </View>,
        googleLinked,
        'google',
      )}
      {/* Apple 연결은 iOS에서만 가능하다. 다른 기기에서는 이미 연결된 경우만 보여준다. */}
      {(appleLinked || isAppleSignInAvailable()) &&
        row(
          'apple',
          'Apple',
          <View style={[styles.icon, styles.appleIcon]}>
            <MaterialIcons name="apple" size={18} color={colors.white} />
          </View>,
          appleLinked,
          'apple',
        )}
    </SettingsGroup>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 52,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  pressed: { backgroundColor: colors.surface },
  icon: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mailIcon: { backgroundColor: '#64748B' },
  googleIcon: { backgroundColor: colors.white },
  googleLogo: { width: 16, height: 16 },
  appleIcon: { backgroundColor: colors.black },
  title: { flex: 1, color: colors.text, fontSize: 15 },
  linked: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  linkedText: { color: colors.muted, fontSize: 14 },
  linkText: { color: colors.point, fontSize: 14, fontWeight: '600' },
});
