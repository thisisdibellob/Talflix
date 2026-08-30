import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { ScreenHeader } from '../../components/ScreenHeader';
import { colors } from '../../constants/theme';
import { requestPasswordReset } from '../../services/member/memberService';
import type { RootStackParamList } from '../../types/content';

type Props = NativeStackScreenProps<
  RootStackParamList,
  'PasswordResetRequest'
>;

export function PasswordResetRequestScreen({ navigation }: Props) {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const submit = async () => {
    const normalizedEmail = email.trim();
    setError('');
    if (!normalizedEmail) {
      setError('이메일을 입력해 주세요.');
      return;
    }

    setLoading(true);
    try {
      await requestPasswordReset(normalizedEmail);
      setSent(true);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : '요청에 실패했습니다.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.screen}>
      <ScreenHeader title="" onBack={navigation.goBack} />
      <KeyboardAvoidingView
        style={styles.body}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Text style={styles.title}>비밀번호 찾기</Text>
        {sent ? (
          <>
            <Text style={styles.subtitle}>
              가입된 이메일이라면 비밀번호 재설정 링크를 보냈습니다. 메일함과
              스팸함을 확인해 주세요.
            </Text>
            <Pressable style={styles.primaryButton} onPress={navigation.goBack}>
              <Text style={styles.primaryText}>로그인으로 돌아가기</Text>
            </Pressable>
          </>
        ) : (
          <>
            <Text style={styles.subtitle}>
              가입할 때 사용한 이메일을 입력하면 15분 동안 사용할 수 있는
              재설정 링크를 보내드립니다.
            </Text>
            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder="이메일"
              placeholderTextColor={colors.muted}
              style={styles.input}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              onSubmitEditing={submit}
            />
            {!!error && <Text style={styles.error}>{error}</Text>}
            <Pressable
              style={styles.primaryButton}
              onPress={submit}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color={colors.text} />
              ) : (
                <Text style={styles.primaryText}>재설정 링크 받기</Text>
              )}
            </Pressable>
          </>
        )}
      </KeyboardAvoidingView>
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
  input: {
    height: 52,
    backgroundColor: colors.surface,
    color: colors.text,
    borderRadius: 7,
    paddingHorizontal: 16,
    marginBottom: 12,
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
