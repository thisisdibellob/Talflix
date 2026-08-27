import {
  clearStoredTokens,
  loadStoredTokens,
  saveStoredTokens,
  type StoredTokens,
} from '../member/authStorage';
import { API_BASE_URL } from '../../config/api';

type ApiRequestOptions = {
  authenticated?: boolean;
};

type RefreshResult = StoredTokens & {
  member: unknown;
};

export class ApiError extends Error {
  constructor(message: string, public readonly status: number) {
    super(message);
    this.name = 'ApiError';
  }
}

let refreshPromise: Promise<RefreshResult> | null = null;

async function errorFromResponse(response: Response) {
  let message = '요청을 처리하지 못했습니다.';
  try {
    const error = await response.json();
    message =
      error.detail || error.message || error.title || error.error || message;
  } catch {}
  return new ApiError(message, response.status);
}

async function refreshAccessToken() {
  if (refreshPromise) {
    return refreshPromise;
  }

  refreshPromise = (async () => {
    const tokens = await loadStoredTokens();
    if (!tokens) {
      throw new ApiError('로그인이 필요합니다.', 401);
    }

    const response = await fetch(
      `${API_BASE_URL}/api/members/session/refresh`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken: tokens.refreshToken }),
      },
    );

    if (!response.ok) {
      if (response.status === 401) {
        await clearStoredTokens();
      }
      throw await errorFromResponse(response);
    }

    const result: RefreshResult = await response.json();
    await saveStoredTokens(result);
    return result;
  })().finally(() => {
    refreshPromise = null;
  });

  return refreshPromise;
}

export async function refreshAuthentication() {
  await refreshAccessToken();
}

async function execute(path: string, init: RequestInit, accessToken?: string) {
  return fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...init.headers,
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
    },
  });
}

export async function apiRequest<T>(
  path: string,
  init: RequestInit = {},
  options: ApiRequestOptions = {},
): Promise<T> {
  const tokens = options.authenticated ? await loadStoredTokens() : null;
  if (options.authenticated && !tokens) {
    throw new ApiError('로그인이 필요합니다.', 401);
  }

  let response = await execute(path, init, tokens?.accessToken);

  if (options.authenticated && response.status === 401) {
    const refreshedTokens = await refreshAccessToken();
    response = await execute(path, init, refreshedTokens.accessToken);
    if (response.status === 401) {
      await clearStoredTokens();
    }
  }

  if (!response.ok) {
    throw await errorFromResponse(response);
  }

  return response.status === 204 ? (undefined as T) : response.json();
}
