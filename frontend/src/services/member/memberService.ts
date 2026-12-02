import { apiRequest } from '../api/apiClient';

/** 서버가 정해진 순서(비밀번호 → Google → Apple)로 내려준다. */
export type LoginMethod = 'PASSWORD' | 'GOOGLE' | 'APPLE';

export type Member = {
  id: string;
  email: string;
  name: string;
  grade: 'BASIC' | 'PREMIUM' | 'ULTRA';
  /** 이전 서버 응답에는 없을 수 있다. */
  loginMethods?: LoginMethod[];
};

export type AuthResult = {
  accessToken: string;
  accessTokenExpiresAt: string;
  refreshToken: string;
  refreshTokenExpiresAt: string;
  member: Member;
};

export type SignupResult = {
  email: string;
  verificationRequired: boolean;
  verificationExpiresAt: string;
};

export function signup(
  email: string,
  password: string,
  passwordConfirm: string,
  name: string,
) {
  return apiRequest<SignupResult>('/api/members/signup', {
    method: 'POST',
    body: JSON.stringify({ email, password, passwordConfirm, name }),
  });
}

export function resendSignupVerification(email: string) {
  return apiRequest<SignupResult>('/api/members/signup/verification/resend', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
}

export function confirmSignup(token: string) {
  return apiRequest<void>('/api/members/signup/confirm', {
    method: 'POST',
    body: JSON.stringify({ token }),
  });
}

export function login(email: string, password: string) {
  return apiRequest<AuthResult>('/api/members/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

export type OAuthProvider = 'google' | 'apple';

export type OAuthLoginDetails = {
  nonce?: string;
  name?: string;
};

export function loginWithOAuth(
  provider: OAuthProvider,
  idToken: string,
  details: OAuthLoginDetails = {},
) {
  return apiRequest<AuthResult>(`/api/members/oauth/${provider}/login`, {
    method: 'POST',
    body: JSON.stringify({ idToken, ...details }),
  });
}

export function linkOAuthAccount(
  provider: OAuthProvider,
  idToken: string,
  details: OAuthLoginDetails = {},
) {
  return apiRequest<void>(
    `/api/members/oauth/${provider}/link`,
    {
      method: 'POST',
      body: JSON.stringify({ idToken, ...details }),
    },
    { authenticated: true },
  );
}

export function requestPasswordReset(email: string) {
  return apiRequest<void>('/api/members/password/reset/request', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
}

export function confirmPasswordReset(token: string, newPassword: string) {
  return apiRequest<void>('/api/members/password/reset/confirm', {
    method: 'POST',
    body: JSON.stringify({ token, newPassword }),
  });
}

export function getMe() {
  return apiRequest<Member>('/api/members/me', {}, { authenticated: true });
}

export function logout(refreshToken: string) {
  return apiRequest<void>('/api/members/logout', {
    method: 'POST',
    body: JSON.stringify({ refreshToken }),
  });
}

export function withdraw() {
  return apiRequest<void>(
    '/api/members/me',
    { method: 'DELETE' },
    { authenticated: true },
  );
}
