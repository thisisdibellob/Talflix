const API_BASE_URL = 'https://api.talflix.com';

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

export class ApiError extends Error {
  constructor(message: string, public readonly status: number) {
    super(message);
    this.name = 'ApiError';
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...init?.headers,
    },
  });
  if (!response.ok) {
    let message = '요청을 처리하지 못했습니다.';
    try {
      const error = await response.json();
      message = error.detail || error.message || message;
    } catch {}
    throw new ApiError(message, response.status);
  }
  return response.status === 204 ? (undefined as T) : response.json();
}

export function signup(email: string, password: string, name: string) {
  return request<AuthResult>('/api/members/signup', {
    method: 'POST',
    body: JSON.stringify({ email, password, name }),
  });
}

export function login(email: string, password: string) {
  return request<AuthResult>('/api/members/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

export function getMe(token: string) {
  return request<Member>('/api/members/me', {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export function refreshSession(refreshToken: string) {
  return request<AuthResult>('/api/members/session/refresh', {
    method: 'POST',
    body: JSON.stringify({ refreshToken }),
  });
}

export function logout(refreshToken: string) {
  return request<void>('/api/members/logout', {
    method: 'POST',
    body: JSON.stringify({ refreshToken }),
  });
}

export function withdraw(token: string) {
  return request<void>('/api/members/me', {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
}
