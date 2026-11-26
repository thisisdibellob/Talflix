import React, { useEffect, useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import {
  AppleButton,
  appleAuth,
} from '@invertase/react-native-apple-authentication';
import type { RootStackScreenProps } from '../../app/navigation/types';
import { useAuth } from '../../app/providers/AuthProvider';
import { ScreenHeader } from '../../components/ScreenHeader';
import { colors } from '../../constants/theme';
import { getImageAsset } from '../../data/images.generated';
import { AppleSignInCancelledError } from '../../services/member/appleSignInService';
import { GoogleSignInCancelledError } from '../../services/member/googleSignInService';
import {
  resendSignupVerification,
  signup,
} from '../../services/member/memberService';
import { validateAuthInput, type AuthMode } from './authValidation';
import {
  AuthError,
  AuthInput,
  AuthPrimaryButton,
  authStyles,
} from './components/AuthForm';

type Props = RootStackScreenProps<'Auth'>;

const requestErrorMessage = (reason: unknown) =>
  reason instanceof Error ? reason.message : '요청에 실패했습니다.';

function formatRemainingTime(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(
    2,
    '0',
  )}`;
}

/** 만료 시각까지 남은 초를 1초마다 갱신한다. */
function useRemainingSeconds(expiresAt: string) {
  const [remainingSeconds, setRemainingSeconds] = useState(0);

  useEffect(() => {
    if (!expiresAt) {
      setRemainingSeconds(0);
      return;
    }

    const update = () => {
      const expiresAtMillis = Date.parse(expiresAt);
      setRemainingSeconds(
        Number.isNaN(expiresAtMillis)
          ? 0
          : Math.max(0, Math.ceil((expiresAtMillis - Date.now()) / 1000)),
      );
    };

    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, [expiresAt]);

  return remainingSeconds;
}

/** 로그인 / 회원가입 / 가입 인증 메일 안내를 한 화면에서 전환한다. */
export function AuthScreen({ navigation }: Props) {
  const { login, googleLogin, appleLogin } = useAuth();
  const { height: screenHeight } = useWindowDimensions();
  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  // 가입 요청 후 인증 메일을 보낸 주소. 값이 있으면 인증 안내를 보여 준다.
  const [signupEmail, setSignupEmail] = useState('');
  const [verificationExpiresAt, setVerificationExpiresAt] = useState('');
  const remainingSeconds = useRemainingSeconds(verificationExpiresAt);
  const formOffset = signupEmail
    ? 0
    : screenHeight * (mode === 'login' ? 0.1 : 0.2);

  /** 요청 중 표시와 오류 표시를 공통으로 처리한다. 메시지가 null이면 표시하지 않는다. */
  const run = async (
    action: () => Promise<void>,
    toMessage: (reason: unknown) => string | null = requestErrorMessage,
  ) => {
    setError('');
    setLoading(true);
    try {
      await action();
    } catch (reason) {
      const message = toMessage(reason);
      if (message) {
        setError(message);
      }
    } finally {
      setLoading(false);
    }
  };

  const submit = () => {
    const validationError = validateAuthInput(
      mode,
      email,
      password,
      name,
      passwordConfirm,
    );
    if (validationError) {
      setError(validationError);
      return;
    }
    run(async () => {
      if (mode === 'login') {
        await login(email, password);
        navigation.goBack();
      } else {
        const result = await signup(email, password, passwordConfirm, name);
        setSignupEmail(result.email);
        setVerificationExpiresAt(result.verificationExpiresAt);
      }
    });
  };

  const resend = () =>
    run(async () => {
      const result = await resendSignupVerification(signupEmail);
      setVerificationExpiresAt(result.verificationExpiresAt);
    });

  const submitGoogleLogin = () =>
    run(
      async () => {
        await googleLogin();
        navigation.goBack();
      },
      reason =>
        reason instanceof GoogleSignInCancelledError
          ? null
          : 'Google 로그인에 실패했습니다. 잠시 후 다시 시도해주세요.',
    );

  const submitAppleLogin = () => {
    // AppleButton은 disabled를 지원하지 않아 직접 막는다.
    if (loading) {
      return;
    }
    run(
      async () => {
        await appleLogin();
        navigation.goBack();
      },
      reason =>
        reason instanceof AppleSignInCancelledError
          ? null
          : 'Apple 로그인에 실패했습니다. 잠시 후 다시 시도해주세요.',
    );
  };

  const switchMode = () => {
    setMode(current => (current === 'login' ? 'signup' : 'login'));
    setError('');
    setSignupEmail('');
    setVerificationExpiresAt('');
    setPasswordConfirm('');
  };

  return (
    <View style={authStyles.screen}>
      <View style={styles.headerLayer}>
        <ScreenHeader title="" onBack={navigation.goBack} />
      </View>
      <KeyboardAvoidingView
        style={authStyles.body}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View
          style={[
            styles.formContent,
            { transform: [{ translateY: -formOffset }] },
          ]}
        >
          {signupEmail ? (
            <>
              <Text style={authStyles.title}>이메일을 확인해 주세요</Text>
              <Text style={styles.subtitle}>
                {signupEmail}로 회원가입 인증 링크를 보냈습니다. 링크는 5분 동안
                사용할 수 있습니다.
              </Text>
              <Text
                style={
                  remainingSeconds > 0 ? styles.timer : styles.expiredTimer
                }
              >
                {remainingSeconds > 0
                  ? `남은 시간 ${formatRemainingTime(remainingSeconds)}`
                  : '인증 시간이 만료되었습니다.'}
              </Text>
              <AuthError message={error} />
              <AuthPrimaryButton
                label="인증 메일 다시 보내기"
                onPress={resend}
                loading={loading}
              />
              <Pressable onPress={switchMode}>
                <Text style={styles.switchText}>로그인 화면으로 돌아가기</Text>
              </Pressable>
            </>
          ) : (
            <>
              <Text style={[authStyles.title, styles.formTitle]}>
                {mode === 'login' ? '로그인' : '회원가입'}
              </Text>
              {mode === 'signup' && (
                <AuthInput
                  value={name}
                  onChangeText={setName}
                  placeholder="이름"
                  maxLength={30}
                />
              )}
              <AuthInput
                value={email}
                onChangeText={setEmail}
                placeholder="이메일"
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                maxLength={320}
              />
              <AuthInput
                value={password}
                onChangeText={setPassword}
                placeholder="비밀번호 (8자 이상)"
                secureTextEntry
                maxLength={72}
                onSubmitEditing={mode === 'login' ? submit : undefined}
              />
              {mode === 'signup' && (
                <AuthInput
                  value={passwordConfirm}
                  onChangeText={setPasswordConfirm}
                  placeholder="비밀번호 확인"
                  secureTextEntry
                  maxLength={72}
                  onSubmitEditing={submit}
                />
              )}
              <AuthError message={error} />
              <AuthPrimaryButton
                label={mode === 'login' ? '로그인' : '가입하기'}
                onPress={submit}
                loading={loading}
              />
              {mode === 'login' && (
                <>
                  <View style={styles.dividerRow}>
                    <View style={styles.dividerLine} />
                    <Text style={styles.dividerText}>또는</Text>
                    <View style={styles.dividerLine} />
                  </View>
                  <Pressable
                    style={styles.googleButton}
                    onPress={submitGoogleLogin}
                    disabled={loading}
                  >
                    <Image
                      source={getImageAsset('google-logo')}
                      style={styles.googleLogo}
                      resizeMode="contain"
                    />
                    <Text style={styles.googleButtonText}>
                      Google로 계속하기
                    </Text>
                  </Pressable>
                  {Platform.OS === 'ios' && appleAuth.isSupported && (
                    <AppleButton
                      buttonStyle={AppleButton.Style.WHITE}
                      buttonType={AppleButton.Type.CONTINUE}
                      cornerRadius={7}
                      style={[
                        styles.appleButton,
                        loading && styles.disabledButton,
                      ]}
                      onPress={submitAppleLogin}
                    />
                  )}
                  <Pressable
                    onPress={() => navigation.navigate('PasswordResetRequest')}
                  >
                    <Text style={styles.forgotPasswordText}>
                      비밀번호를 잊으셨나요?
                    </Text>
                  </Pressable>
                </>
              )}
              <Pressable onPress={switchMode}>
                <Text style={styles.switchText}>
                  {mode === 'login'
                    ? '계정이 없나요? 회원가입'
                    : '이미 계정이 있나요? 로그인'}
                </Text>
              </Pressable>
            </>
          )}
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  headerLayer: {
    zIndex: 1,
    elevation: 1,
    backgroundColor: colors.background,
  },
  formContent: { width: '100%' },
  formTitle: { marginBottom: 32 },
  subtitle: {
    color: colors.muted,
    fontSize: 14,
    marginTop: 10,
    marginBottom: 32,
  },
  timer: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 20,
  },
  expiredTimer: {
    color: colors.errorText,
    fontSize: 15,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 20,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 20,
  },
  dividerLine: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.muted,
  },
  dividerText: { color: colors.muted, marginHorizontal: 12, fontSize: 12 },
  googleButton: {
    height: 52,
    borderRadius: 7,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    marginTop: 16,
  },
  googleLogo: { width: 20, height: 20, marginRight: 12 },
  googleButtonText: { color: '#202124', fontSize: 16, fontWeight: '600' },
  appleButton: { width: '100%', height: 52, marginTop: 12 },
  disabledButton: { opacity: 0.5 },
  forgotPasswordText: {
    color: colors.white,
    textAlign: 'center',
    marginTop: 20,
  },
  switchText: { color: colors.muted, textAlign: 'center', marginTop: 24 },
});
