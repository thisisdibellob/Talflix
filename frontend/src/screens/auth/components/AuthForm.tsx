import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  type TextInputProps,
} from 'react-native';
import { colors } from '../../../constants/theme';

/** 인증 계열 화면(로그인, 비밀번호 재설정, 이메일 인증)이 함께 쓰는 스타일. */
export const authStyles = StyleSheet.create({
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
});

export function AuthInput(props: TextInputProps) {
  return (
    <TextInput
      placeholderTextColor={colors.muted}
      {...props}
      style={[styles.input, props.style]}
    />
  );
}

/** 값이 비어 있으면 아무것도 그리지 않는다. */
export function AuthError({ message }: { message: string }) {
  return message ? <Text style={styles.error}>{message}</Text> : null;
}

/** 요청 중에는 라벨 대신 스피너를 보여 주고 눌리지 않는다. */
export function AuthPrimaryButton({
  label,
  onPress,
  loading = false,
}: {
  label: string;
  onPress: () => void;
  loading?: boolean;
}) {
  return (
    <Pressable
      style={styles.primaryButton}
      onPress={onPress}
      disabled={loading}
    >
      {loading ? (
        <ActivityIndicator color={colors.text} />
      ) : (
        <Text style={styles.primaryText}>{label}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  input: {
    height: 52,
    backgroundColor: colors.surface,
    color: colors.text,
    borderRadius: 7,
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  error: { color: colors.errorText, fontSize: 13, marginBottom: 12 },
  primaryButton: {
    height: 52,
    borderRadius: 7,
    backgroundColor: colors.authPrimary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  primaryText: { color: colors.text, fontSize: 16, fontWeight: '700' },
});
