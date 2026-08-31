export type AuthMode = 'login' | 'signup';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateAuthInput(
  mode: AuthMode,
  email: string,
  password: string,
  name: string,
  passwordConfirm = '',
) {
  if (
    !email.trim() ||
    !password ||
    (mode === 'signup' && (!name.trim() || !passwordConfirm))
  ) {
    return '모든 항목을 입력해 주세요.';
  }
  if (email.trim().length > 320) {
    return '이메일은 320자 이하로 입력해 주세요.';
  }
  if (!EMAIL_PATTERN.test(email.trim())) {
    return '올바른 이메일 형식을 입력해 주세요.';
  }
  if (password.length < 8) {
    return '비밀번호는 8자 이상이어야 합니다.';
  }
  if (password.length > 72) {
    return '비밀번호는 72자 이하로 입력해 주세요.';
  }
  if (mode === 'signup' && password !== passwordConfirm) {
    return '비밀번호 확인이 일치하지 않습니다.';
  }
  if (mode === 'signup' && name.trim().length > 30) {
    return '이름은 30자 이하로 입력해 주세요.';
  }
  return null;
}
