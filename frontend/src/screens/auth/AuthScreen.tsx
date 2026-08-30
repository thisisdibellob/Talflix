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
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useAppState } from '../../app/AppState';
import { ScreenHeader } from '../../components/ScreenHeader';
import { colors } from '../../constants/theme';
import type { RootStackParamList } from '../../types/content';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList>;
};

export function AuthScreen({ navigation }: Props) {
  const { login, signup } = useAppState();
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    setError('');
    if (!email.trim() || !password || (mode === 'signup' && !name.trim())) {
      setError('모든 항목을 입력해 주세요.');
      return;
    }
    if (mode === 'signup' && password.length < 8) {
      setError('비밀번호는 8자 이상이어야 합니다.');
      return;
    }
    setLoading(true);
    try {
      if (mode === 'login') {
        await login(email, password);
      } else {
        await signup(email, password, name);
      }
      navigation.goBack();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : '요청에 실패했습니다.');
    } finally {
      setLoading(false);
    }
  };

  const switchMode = () => {
    setMode(current => (current === 'login' ? 'signup' : 'login'));
    setError('');
  };

  return (
    <View style={styles.screen}>
      <ScreenHeader title="" onBack={navigation.goBack} />
      <KeyboardAvoidingView
        style={styles.body}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Text style={styles.title}>{mode === 'login' ? '로그인' : '회원가입'}</Text>
        <Text style={styles.subtitle}>Talflix 계정으로 나만의 콘텐츠를 관리하세요.</Text>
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
        />
        <TextInput
          value={password}
          onChangeText={setPassword}
          placeholder="비밀번호 (8자 이상)"
          placeholderTextColor={colors.muted}
          style={styles.input}
          secureTextEntry
          onSubmitEditing={submit}
        />
        {!!error && <Text style={styles.error}>{error}</Text>}
        <Pressable style={styles.primaryButton} onPress={submit} disabled={loading}>
          {loading ? (
            <ActivityIndicator color={colors.text} />
          ) : (
            <Text style={styles.primaryText}>{mode === 'login' ? '로그인' : '가입하기'}</Text>
          )}
        </Pressable>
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
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  body: { flex: 1, justifyContent: 'center', paddingHorizontal: 28 },
  title: { color: colors.text, fontSize: 30, fontWeight: '700' },
  subtitle: { color: colors.muted, fontSize: 14, marginTop: 10, marginBottom: 32 },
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
  forgotPasswordText: {
    color: '#ffffff',
    textAlign: 'center',
    marginTop: 20,
  },
  switchText: { color: colors.muted, textAlign: 'center', marginTop: 24 },
});
