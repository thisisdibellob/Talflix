import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  AppleButton,
  appleAuth,
} from '@invertase/react-native-apple-authentication';
import { useAppState } from '../../app/AppState';
import { AppleSignInCancelledError } from '../../services/member/appleSignInService';
import { GoogleSignInCancelledError } from '../../services/member/googleSignInService';
import { ScreenHeader } from '../../components/ScreenHeader';
import { colors } from '../../constants/theme';
import type { RootStackParamList } from '../../types/content';
import { validateAuthInput } from './authValidation';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList>;
};

export function AuthScreen({ navigation }: Props) {
  const {
    login,
    googleLogin,
    appleLogin,
    signup,
    resendSignupVerification,
  } = useAppState();
  const { height: screenHeight } = useWindowDimensions();
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [signupEmail, setSignupEmail] = useState('');
  const [verificationExpiresAt, setVerificationExpiresAt] = useState('');
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const formOffset = signupEmail
    ? 0
    : screenHeight * (mode === 'login' ? 0.1 : 0.2);

  useEffect(() => {
    if (!verificationExpiresAt) {
      setRemainingSeconds(0);
      return;
    }

    const updateRemainingTime = () => {
      const expiresAt = Date.parse(verificationExpiresAt);
      const remaining = Number.isNaN(expiresAt)
        ? 0
        : Math.max(0, Math.ceil((expiresAt - Date.now()) / 1000));
      setRemainingSeconds(remaining);
    };

    updateRemainingTime();
    const timer = setInterval(updateRemainingTime, 1000);
    return () => clearInterval(timer);
  }, [verificationExpiresAt]);

  const submit = async () => {
    setError('');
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
    setLoading(true);
    try {
      if (mode === 'login') {
        await login(email, password);
        navigation.goBack();
      } else {
        const result = await signup(email, password, passwordConfirm, name);
        setSignupEmail(result.email);
        setVerificationExpiresAt(result.verificationExpiresAt);
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : '요청에 실패했습니다.');
    } finally {
      setLoading(false);
    }
  };

  const switchMode = () => {
    setMode(current => (current === 'login' ? 'signup' : 'login'));
    setError('');
    setSignupEmail('');
    setVerificationExpiresAt('');
    setPasswordConfirm('');
  };

  const resend = async () => {
    setError('');
    setLoading(true);
    try {
      const result = await resendSignupVerification(signupEmail);
      setVerificationExpiresAt(result.verificationExpiresAt);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : '요청에 실패했습니다.');
    } finally {
      setLoading(false);
    }
  };

  const submitGoogleLogin = async () => {
    setError('');
    setLoading(true);
    try {
      await googleLogin();
      navigation.goBack();
    } catch (reason) {
      if (!(reason instanceof GoogleSignInCancelledError)) {
        setError('Google 로그인에 실패했습니다. 잠시 후 다시 시도해주세요.');
      }
    } finally {
      setLoading(false);
    }
  };

  const submitAppleLogin = async () => {
    if (loading) {
      return;
    }
    setError('');
    setLoading(true);
    try {
      await appleLogin();
      navigation.goBack();
    } catch (reason) {
      if (!(reason instanceof AppleSignInCancelledError)) {
        setError('Apple 로그인에 실패했습니다. 잠시 후 다시 시도해주세요.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.screen}>
      <View style={styles.headerLayer}>
        <ScreenHeader title="" onBack={navigation.goBack} />
      </View>
      <KeyboardAvoidingView
        style={styles.body}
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
            <Text style={styles.title}>이메일을 확인해 주세요</Text>
            <Text style={styles.subtitle}>
              {signupEmail}로 회원가입 인증 링크를 보냈습니다. 링크는 5분 동안
              사용할 수 있습니다.
            </Text>
            <Text
              style={remainingSeconds > 0 ? styles.timer : styles.expiredTimer}
            >
              {remainingSeconds > 0
                ? `남은 시간 ${formatRemainingTime(remainingSeconds)}`
                : '인증 시간이 만료되었습니다.'}
            </Text>
            {!!error && <Text style={styles.error}>{error}</Text>}
            <Pressable
              style={styles.primaryButton}
              onPress={resend}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color={colors.text} />
              ) : (
                <Text style={styles.primaryText}>인증 메일 다시 보내기</Text>
              )}
            </Pressable>
            <Pressable onPress={switchMode}>
              <Text style={styles.switchText}>로그인 화면으로 돌아가기</Text>
            </Pressable>
          </>
        ) : (
          <>
        <Text style={[styles.title, styles.formTitle]}>
          {mode === 'login' ? '로그인' : '회원가입'}
        </Text>
        {mode === 'signup' && (
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="이름"
            placeholderTextColor={colors.muted}
            style={styles.input}
            maxLength={30}
          />
        )}
        <TextInput
          value={email}
          onChangeText={setEmail}
          placeholder="이메일"
          placeholderTextColor={colors.muted}
          style={styles.input}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          maxLength={320}
        />
        <TextInput
          value={password}
          onChangeText={setPassword}
          placeholder="비밀번호 (8자 이상)"
          placeholderTextColor={colors.muted}
          style={styles.input}
          secureTextEntry
          maxLength={72}
          onSubmitEditing={mode === 'login' ? submit : undefined}
        />
        {mode === 'signup' && (
          <TextInput
            value={passwordConfirm}
            onChangeText={setPasswordConfirm}
            placeholder="비밀번호 확인"
            placeholderTextColor={colors.muted}
            style={styles.input}
            secureTextEntry
            maxLength={72}
            onSubmitEditing={submit}
          />
        )}
        {!!error && <Text style={styles.error}>{error}</Text>}
        <Pressable style={styles.primaryButton} onPress={submit} disabled={loading}>
          {loading ? (
            <ActivityIndicator color={colors.text} />
          ) : (
            <Text style={styles.primaryText}>{mode === 'login' ? '로그인' : '가입하기'}</Text>
          )}
        </Pressable>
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
                source={require('../../../assets/images/google-logo.png')}
                style={styles.googleLogo}
                resizeMode="contain"
              />
              <Text style={styles.googleButtonText}>Google로 계속하기</Text>
            </Pressable>
            {Platform.OS === 'ios' && appleAuth.isSupported && (
              <AppleButton
                buttonStyle={AppleButton.Style.WHITE}
                buttonType={AppleButton.Type.CONTINUE}
                cornerRadius={7}
                style={[styles.appleButton, loading && styles.disabledButton]}
                onPress={submitAppleLogin}
              />
            )}
          </>
        )}
        {mode === 'login' && (
          <Pressable onPress={() => navigation.navigate('PasswordResetRequest')}>
            <Text style={styles.forgotPasswordText}>비밀번호를 잊으셨나요?</Text>
          </Pressable>
        )}
        <Pressable onPress={switchMode}>
          <Text style={styles.switchText}>
            {mode === 'login' ? '계정이 없나요? 회원가입' : '이미 계정이 있나요? 로그인'}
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
  screen: { flex: 1, backgroundColor: colors.background },
  headerLayer: {
    zIndex: 1,
    elevation: 1,
    backgroundColor: colors.background,
  },
  body: { flex: 1, justifyContent: 'center', paddingHorizontal: 28 },
  formContent: { width: '100%' },
  title: { color: colors.text, fontSize: 30, fontWeight: '700' },
  formTitle: { marginBottom: 32 },
  subtitle: { color: colors.muted, fontSize: 14, marginTop: 10, marginBottom: 32 },
  timer: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 20,
  },
  expiredTimer: {
    color: '#ff6b6b',
    fontSize: 15,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 20,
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
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 20,
  },
  dividerLine: { flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: colors.muted },
  dividerText: { color: colors.muted, marginHorizontal: 12, fontSize: 12 },
  googleButton: {
    height: 52,
    borderRadius: 7,
    backgroundColor: '#ffffff',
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
    color: '#ffffff',
    textAlign: 'center',
    marginTop: 20,
  },
  switchText: { color: colors.muted, textAlign: 'center', marginTop: 24 },
});

function formatRemainingTime(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}
