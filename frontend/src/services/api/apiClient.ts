import { Platform } from 'react-native';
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

const genericServerMessages = new Set([
  'Bad Request',
  'Unauthorized',
  'Forbidden',
  'Not Found',
  'Conflict',
  'Too Many Requests',
  'Internal Server Error',
  'Bad Gateway',
  'Service Unavailable',
  'Gateway Timeout',
]);

function messageForStatus(status: number) {
  switch (status) {
    case 400:
      return '입력값이 올바르지 않습니다. 입력 내용을 확인해 주세요.';
    case 401:
      return '로그인이 필요하거나 인증 정보가 만료되었습니다.';
    case 403:
      return '이 요청을 실행할 권한이 없습니다.';
    case 404:
      return '요청한 정보를 찾을 수 없습니다.';
    case 409:
      return '이미 존재하는 정보이거나 요청이 충돌했습니다.';
    case 422:
      return '입력 내용을 처리할 수 없습니다.';
    case 429:
      return '요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.';
    case 500:
      return '서버 내부 오류가 발생했습니다.';
    case 502:
    case 503:
    case 504:
    case 522:
      return '서버에 일시적으로 연결할 수 없습니다.';
    default:
      return '요청을 처리하지 못했습니다.';
  }
}

function messageFromBody(body: unknown) {
  if (typeof body === 'string') {
    const message = body.trim();
    return message && !message.startsWith('<') ? message : null;
  }
  if (!body || typeof body !== 'object') {
    return null;
  }

  const error = body as Record<string, unknown>;
  const fields = [error.detail, error.message, error.title, error.error];
  return fields.find(value => typeof value === 'string' && value.trim()) as
    | string
    | undefined;
}

async function errorFromResponse(response: Response) {
  let serverMessage: string | null | undefined;
  try {
    const rawBody = await response.text();
    try {
      serverMessage = messageFromBody(JSON.parse(rawBody));
    } catch {
      serverMessage = messageFromBody(rawBody);
    }
  } catch {}

  const isGenericMessage =
    !serverMessage ||
    genericServerMessages.has(serverMessage) ||
    /^error code:\s*\d+$/i.test(serverMessage);
  const message =
    isGenericMessage || !serverMessage
      ? messageForStatus(response.status)
      : serverMessage;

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

    const response = await execute('/api/members/session/refresh', {
      method: 'POST',
      body: JSON.stringify({ refreshToken: tokens.refreshToken }),
    });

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
  try {
    return await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        'X-Client-Platform': Platform.OS,
        ...init.headers,
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      },
    });
  } catch {
    throw new ApiError(
      '서버에 연결할 수 없습니다. 네트워크와 서버 상태를 확인해 주세요.',
      0,
    );
  }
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
