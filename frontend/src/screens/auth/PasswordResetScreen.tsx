import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, Text, View } from 'react-native';
import type { RootStackScreenProps } from '../../app/navigation/types';
import { clearStoredTokens } from '../../services/member/authStorage';
import { confirmPasswordReset } from '../../services/member/memberService';
import {
  AuthError,
  AuthInput,
  AuthPrimaryButton,
  authStyles,
} from './components/AuthForm';
import { errorMessage } from '../../utils/errorMessage';

type Props = RootStackScreenProps<'PasswordReset'>;

/** 비밀번호 재설정 메일의 링크(딥링크)로 열리는 화면. */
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
      // 서버가 기존 세션을 모두 끊으므로 기기의 토큰도 지운다.
      // AuthProvider가 이 삭제를 구독해 로그인 상태를 해제한다.
      await clearStoredTokens();
      setPassword('');
      setPasswordConfirm('');
      setCompleted(true);
    } catch (reason) {
      setError(errorMessage(reason));
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={authStyles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={authStyles.body}>
        <Text style={authStyles.title}>
          {completed ? '변경 완료' : '새 비밀번호 설정'}
        </Text>
        {completed ? (
          <>
            <Text style={authStyles.subtitle}>
              비밀번호가 변경되었습니다. 기존 로그인은 모두 해제되었으니 새
              비밀번호로 다시 로그인해 주세요.
            </Text>
            <AuthPrimaryButton label="로그인하기" onPress={openLogin} />
          </>
        ) : (
          <>
            <Text style={authStyles.subtitle}>
              앞으로 사용할 새 비밀번호를 입력해 주세요.
            </Text>
            <AuthInput
              value={password}
              onChangeText={setPassword}
              placeholder="새 비밀번호 (8자 이상)"
              secureTextEntry
              autoCapitalize="none"
              autoComplete="new-password"
              maxLength={72}
            />
            <AuthInput
              value={passwordConfirm}
              onChangeText={setPasswordConfirm}
              placeholder="새 비밀번호 확인"
              secureTextEntry
              autoCapitalize="none"
              autoComplete="new-password"
              maxLength={72}
              onSubmitEditing={submit}
            />
            <AuthError message={error} />
            <AuthPrimaryButton
              label="비밀번호 변경"
              onPress={submit}
              loading={loading}
            />
          </>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}
