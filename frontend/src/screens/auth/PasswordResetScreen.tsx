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
import { colors } from '../../constants/theme';
import { clearStoredTokens } from '../../services/member/authStorage';
import { confirmPasswordReset } from '../../services/member/memberService';
import type { RootStackParamList } from '../../types/content';

type Props = NativeStackScreenProps<RootStackParamList, 'PasswordReset'>;

export function PasswordResetScreen({ navigation, route }: Props) {
  const token = route.params?.token?.trim() ?? '';
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [completed, setCompleted] = useState(false);

  const openLogin = () => {
    navigation.reset({
      index: 1,
      routes: [{ name: 'Main' }, { name: 'Auth' }],
    });
  };

  const submit = async () => {
    setError('');
    if (!token) {
      setError('비밀번호 재설정 링크가 올바르지 않습니다.');
      return;
    }
    if (password.length < 8 || password.length > 72) {
      setError('비밀번호는 8자 이상 72자 이하로 입력해 주세요.');
      return;
    }
    if (password !== passwordConfirm) {
      setError('비밀번호가 일치하지 않습니다.');
      return;
    }

    setLoading(true);
    try {
      await confirmPasswordReset(token, password);
      await clearStoredTokens();
      setPassword('');
      setPasswordConfirm('');
      setCompleted(true);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : '요청에 실패했습니다.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.body}>
        <Text style={styles.title}>
          {completed ? '변경 완료' : '새 비밀번호 설정'}
        </Text>
        {completed ? (
          <>
            <Text style={styles.subtitle}>
              비밀번호가 변경되었습니다. 기존 로그인은 모두 해제되었으니 새
              비밀번호로 다시 로그인해 주세요.
            </Text>
            <Pressable style={styles.primaryButton} onPress={openLogin}>
              <Text style={styles.primaryText}>로그인하기</Text>
            </Pressable>
          </>
        ) : (
          <>
            <Text style={styles.subtitle}>
              앞으로 사용할 새 비밀번호를 입력해 주세요.
            </Text>
            <TextInput
              value={password}
              onChangeText={setPassword}
              placeholder="새 비밀번호 (8자 이상)"
              placeholderTextColor={colors.muted}
              style={styles.input}
              secureTextEntry
              autoCapitalize="none"
              autoComplete="new-password"
              maxLength={72}
            />
            <TextInput
              value={passwordConfirm}
              onChangeText={setPasswordConfirm}
              placeholder="새 비밀번호 확인"
              placeholderTextColor={colors.muted}
              style={styles.input}
              secureTextEntry
              autoCapitalize="none"
              autoComplete="new-password"
              maxLength={72}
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
                <Text style={styles.primaryText}>비밀번호 변경</Text>
              )}
            </Pressable>
          </>
        )}
      </View>
    </KeyboardAvoidingView>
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
