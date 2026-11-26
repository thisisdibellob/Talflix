import React, { useState } from 'react';
import { Text, View } from 'react-native';
import type { RootStackScreenProps } from '../../app/navigation/types';
import { confirmSignup } from '../../services/member/memberService';
import {
  AuthError,
  AuthPrimaryButton,
  authStyles,
} from './components/AuthForm';
import { errorMessage } from '../../utils/errorMessage';

type Props = RootStackScreenProps<'EmailVerification'>;

/** 가입 인증 메일의 링크(딥링크)로 열리는 화면. */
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
      setError(errorMessage(reason));
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={authStyles.screen}>
      <View style={authStyles.body}>
        <Text style={authStyles.title}>
          {completed ? '가입 완료' : '이메일 인증'}
        </Text>
        <Text style={authStyles.subtitle}>
          {completed
            ? '이메일 인증과 회원가입이 완료되었습니다. 이제 로그인해 주세요.'
            : '아래 버튼을 누르면 이메일 인증과 회원가입이 완료됩니다.'}
        </Text>
        <AuthError message={error} />
        <AuthPrimaryButton
          label={completed ? '로그인하기' : '가입 완료하기'}
          onPress={completed ? openLogin : submit}
          loading={loading}
        />
      </View>
    </View>
  );
}
