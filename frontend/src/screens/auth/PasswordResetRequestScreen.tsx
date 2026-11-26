import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, Text, View } from 'react-native';
import type { RootStackScreenProps } from '../../app/navigation/types';
import { ScreenHeader } from '../../components/ScreenHeader';
import { requestPasswordReset } from '../../services/member/memberService';
import {
  AuthError,
  AuthInput,
  AuthPrimaryButton,
  authStyles,
} from './components/AuthForm';
import { errorMessage } from '../../utils/errorMessage';

type Props = RootStackScreenProps<'PasswordResetRequest'>;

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
      setError(errorMessage(reason));
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={authStyles.screen}>
      <ScreenHeader title="" onBack={navigation.goBack} />
      <KeyboardAvoidingView
        style={authStyles.body}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Text style={authStyles.title}>비밀번호 찾기</Text>
        {sent ? (
          <>
            <Text style={authStyles.subtitle}>
              가입된 이메일이라면 비밀번호 재설정 링크를 보냈습니다. 메일함과
              스팸함을 확인해 주세요.
            </Text>
            <AuthPrimaryButton
              label="로그인으로 돌아가기"
              onPress={navigation.goBack}
            />
          </>
        ) : (
          <>
            <Text style={authStyles.subtitle}>
              가입할 때 사용한 이메일을 입력하면 15분 동안 사용할 수 있는 재설정
              링크를 보내드립니다.
            </Text>
            <AuthInput
              value={email}
              onChangeText={setEmail}
              placeholder="이메일"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              onSubmitEditing={submit}
            />
            <AuthError message={error} />
            <AuthPrimaryButton
              label="재설정 링크 받기"
              onPress={submit}
              loading={loading}
            />
          </>
        )}
      </KeyboardAvoidingView>
    </View>
  );
}
