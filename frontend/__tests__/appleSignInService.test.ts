import { appleAuth } from '@invertase/react-native-apple-authentication';
import { loginWithOAuth } from '../src/services/member/memberService';
import {
  AppleSignInCancelledError,
  signInWithApple,
} from '../src/services/member/appleSignInService';

jest.mock('@invertase/react-native-apple-authentication', () => ({
  appleAuth: {
    isSupported: true,
    Error: { CANCELED: '1001' },
    Operation: { LOGIN: 1 },
    Scope: { FULL_NAME: 0, EMAIL: 1 },
    performRequest: jest.fn(),
  },
}));

jest.mock('../src/services/member/memberService', () => ({
  loginWithOAuth: jest.fn(),
}));

const mockedPerformRequest = jest.mocked(appleAuth.performRequest);
const mockedLoginWithOAuth = jest.mocked(loginWithOAuth);

describe('signInWithApple', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('sends the identity token, raw nonce, and first-login name to the backend', async () => {
    mockedPerformRequest.mockResolvedValue({
      identityToken: 'apple-id-token',
      nonce: 'raw-nonce',
      fullName: {
        namePrefix: null,
        givenName: '길동',
        middleName: null,
        familyName: '홍',
        nameSuffix: null,
        nickname: null,
      },
    } as Awaited<ReturnType<typeof appleAuth.performRequest>>);
    mockedLoginWithOAuth.mockResolvedValue({} as never);

    await signInWithApple();

    expect(mockedLoginWithOAuth).toHaveBeenCalledWith(
      'apple',
      'apple-id-token',
      { nonce: 'raw-nonce', name: '길동 홍' },
    );
  });

  it('allows a returning Apple user whose name is no longer returned', async () => {
    mockedPerformRequest.mockResolvedValue({
      identityToken: 'apple-id-token',
      nonce: 'raw-nonce',
      fullName: null,
    } as Awaited<ReturnType<typeof appleAuth.performRequest>>);
    mockedLoginWithOAuth.mockResolvedValue({} as never);

    await signInWithApple();

    expect(mockedLoginWithOAuth).toHaveBeenCalledWith(
      'apple',
      'apple-id-token',
      { nonce: 'raw-nonce', name: undefined },
    );
  });

  it('maps an Apple cancellation to a dedicated cancellation error', async () => {
    mockedPerformRequest.mockRejectedValue({ code: '1001' });

    await expect(signInWithApple()).rejects.toBeInstanceOf(
      AppleSignInCancelledError,
    );
    expect(mockedLoginWithOAuth).not.toHaveBeenCalled();
  });
});
