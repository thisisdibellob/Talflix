import { apiRequest, ApiError } from '../api/apiClient';

export { ApiError };

export type Member = {
  id: string;
  email: string;
  name: string;
  grade: 'BASIC' | 'PREMIUM' | 'ULTRA';
};

export type AuthResult = {
  accessToken: string;
  accessTokenExpiresAt: string;
  refreshToken: string;
  refreshTokenExpiresAt: string;
  member: Member;
};

export function signup(email: string, password: string, name: string) {
  return apiRequest<AuthResult>('/api/members/signup', {
    method: 'POST',
    body: JSON.stringify({ email, password, name }),
  });
}

export function login(email: string, password: string) {
  return apiRequest<AuthResult>('/api/members/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

export function getMe() {
  return apiRequest<Member>('/api/members/me', {}, { authenticated: true });
}

export function refreshSession(refreshToken: string) {
  return apiRequest<AuthResult>('/api/members/session/refresh', {
    method: 'POST',
    body: JSON.stringify({ refreshToken }),
  });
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
