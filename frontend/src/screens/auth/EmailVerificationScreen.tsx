import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { colors } from '../../constants/theme';
import { confirmSignup } from '../../services/member/memberService';
import type { RootStackParamList } from '../../types/content';

type Props = NativeStackScreenProps<RootStackParamList, 'EmailVerification'>;

export function EmailVerificationScreen({ navigation, route }: Props) {
  const token = route.params?.token?.trim() ?? '';
  const [loading, setLoading] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [error, setError] = useState('');

  const openLogin = () => {
    navigation.reset({
      index: 1,
      routes: [{ name: 'Main' }, { name: 'Auth' }],
    });
  };

  const submit = async () => {
    setError('');
    if (!token) {
      setError('회원가입 인증 링크가 올바르지 않습니다.');
      return;
    }

    setLoading(true);
    try {
      await confirmSignup(token);
      setCompleted(true);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : '요청에 실패했습니다.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.screen}>
      <View style={styles.body}>
        <Text style={styles.title}>
          {completed ? '가입 완료' : '이메일 인증'}
        </Text>
        <Text style={styles.subtitle}>
          {completed
            ? '이메일 인증과 회원가입이 완료되었습니다. 이제 로그인해 주세요.'
            : '아래 버튼을 누르면 이메일 인증과 회원가입이 완료됩니다.'}
        </Text>
        {!!error && <Text style={styles.error}>{error}</Text>}
        <Pressable
          style={styles.primaryButton}
          onPress={completed ? openLogin : submit}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color={colors.text} />
          ) : (
            <Text style={styles.primaryText}>
              {completed ? '로그인하기' : '가입 완료하기'}
            </Text>
          )}
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  body: { flex: 1, justifyContent: 'center', paddingHorizontal: 28 },
  title: { color: colors.text, fontSize: 30, fontWeight: '700' },
  subtitle: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 21,
    marginTop: 10,
    marginBottom: 32,
  },
  error: { color: '#ff6b6b', fontSize: 13, marginBottom: 12 },
  primaryButton: {
    height: 52,
    borderRadius: 7,
    backgroundColor: '#e50914',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  primaryText: { color: colors.text, fontSize: 16, fontWeight: '700' },
});
