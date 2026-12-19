import { Platform } from 'react-native';
import {
  clearStoredTokens,
  loadStoredTokens,
  saveStoredTokens,
} from '../src/services/member/authStorage';
import { ApiError, apiRequest } from '../src/services/api/apiClient';

jest.mock('../src/services/member/authStorage', () => ({
  clearStoredTokens: jest.fn(),
  loadStoredTokens: jest.fn(),
  saveStoredTokens: jest.fn(),
}));

const mockedLoadStoredTokens = jest.mocked(loadStoredTokens);
const mockedSaveStoredTokens = jest.mocked(saveStoredTokens);
const mockedClearStoredTokens = jest.mocked(clearStoredTokens);

const oldTokens = {
  accessToken: 'old-access',
  accessTokenExpiresAt: '2026-08-27T01:00:00',
  refreshToken: 'old-refresh',
  refreshTokenExpiresAt: '2026-09-27T01:00:00',
};

const refreshedTokens = {
  accessToken: 'new-access',
  accessTokenExpiresAt: '2026-08-27T01:30:00',
  refreshToken: 'new-refresh',
  refreshTokenExpiresAt: '2026-09-27T01:00:00',
  member: { id: 'member-id' },
};

function response(status: number, body: unknown = {}) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: jest.fn().mockResolvedValue(body),
    text: jest
      .fn()
      .mockResolvedValue(
        typeof body === 'string' ? body : JSON.stringify(body),
      ),
  } as unknown as Response;
}

describe('apiRequest authentication retry', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockedLoadStoredTokens.mockResolvedValue(oldTokens);
    mockedSaveStoredTokens.mockResolvedValue();
    mockedClearStoredTokens.mockResolvedValue();
  });

  it('refreshes after 401 and retries the original request once', async () => {
    const fetchMock = jest
      .fn()
      .mockResolvedValueOnce(response(401))
      .mockResolvedValueOnce(response(200, refreshedTokens))
      .mockResolvedValueOnce(response(200, { id: 'member-id' }));
    globalThis.fetch = fetchMock;

    const result = await apiRequest<{ id: string }>(
      '/api/members/me',
      {},
      { authenticated: true },
    );

    expect(result).toEqual({ id: 'member-id' });
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBe(
      'Bearer old-access',
    );
    expect(fetchMock.mock.calls[2][1].headers.Authorization).toBe(
      'Bearer new-access',
    );
    expect(mockedSaveStoredTokens).toHaveBeenCalledWith(refreshedTokens);
  });

  it('shares one refresh request across simultaneous 401 responses', async () => {
    const fetchMock = jest.fn(async (url: string, init?: RequestInit) => {
      if (url.endsWith('/api/members/session/refresh')) {
        return response(200, refreshedTokens);
      }
      const authorization = (init?.headers as Record<string, string>)
        ?.Authorization;
      return authorization === 'Bearer old-access'
        ? response(401)
        : response(200, { id: 'member-id' });
    });
    globalThis.fetch = fetchMock as typeof fetch;

    const [first, second] = await Promise.all([
      apiRequest('/api/members/me', {}, { authenticated: true }),
      apiRequest('/api/members/me', {}, { authenticated: true }),
    ]);

    expect(first).toEqual({ id: 'member-id' });
    expect(second).toEqual({ id: 'member-id' });
    expect(
      fetchMock.mock.calls.filter(([url]) =>
        url.endsWith('/api/members/session/refresh'),
      ),
    ).toHaveLength(1);
  });

  it('uses a detailed message returned by the server', async () => {
    globalThis.fetch = jest
      .fn()
      .mockResolvedValue(
        response(409, { detail: '이미 가입된 이메일입니다.' }),
      );

    await expect(apiRequest('/api/members/signup')).rejects.toMatchObject({
      status: 409,
      message: '이미 가입된 이메일입니다.',
    });
  });

  it('maps an empty HTTP error to a Korean status message', async () => {
    globalThis.fetch = jest.fn().mockResolvedValue(response(400, ''));

    await expect(apiRequest('/api/members/signup')).rejects.toMatchObject({
      status: 400,
      message: '입력값이 올바르지 않습니다. 입력 내용을 확인해 주세요.',
    });
  });

  it('distinguishes a network failure from an HTTP error', async () => {
    globalThis.fetch = jest.fn().mockRejectedValue(new TypeError('Network'));

    await expect(apiRequest('/api/members/signup')).rejects.toEqual(
      new ApiError(
        '서버에 연결할 수 없습니다. 네트워크와 서버 상태를 확인해 주세요.',
        0,
      ),
    );
  });

  it('sends the X-Client-Platform header with the current OS', async () => {
    const fetchMock = jest.fn().mockResolvedValue(response(200, { ok: true }));
    globalThis.fetch = fetchMock;

    await apiRequest('/api/escape-map/test-id', {}, { authenticated: true });

    expect(fetchMock.mock.calls[0][1].headers['X-Client-Platform']).toBe(
      Platform.OS,
    );
  });
});
