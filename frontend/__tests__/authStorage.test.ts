import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Keychain from 'react-native-keychain';
import {
  clearStoredTokens,
  loadStoredTokens,
  saveStoredTokens,
} from '../src/services/member/authStorage';
import { storageKeys } from '../src/services/storage/preferences';

jest.mock('@react-native-async-storage/async-storage', () => {
  const values = new Map<string, string>();
  return {
    __esModule: true,
    default: {
      clear: jest.fn(async () => values.clear()),
      getItem: jest.fn(async (key: string) => values.get(key) ?? null),
      removeItem: jest.fn(async (key: string) => values.delete(key)),
      setItem: jest.fn(async (key: string, value: string) => {
        values.set(key, value);
      }),
    },
  };
});
jest.mock('react-native-keychain', () => ({
  ACCESSIBLE: {
    WHEN_UNLOCKED_THIS_DEVICE_ONLY: 'AccessibleWhenUnlockedThisDeviceOnly',
  },
  STORAGE_TYPE: {
    AES_GCM_NO_AUTH: 'KeystoreAESGCM_NoAuth',
  },
  getGenericPassword: jest.fn(),
  setGenericPassword: jest.fn(),
  resetGenericPassword: jest.fn(),
}));

const mockedGetGenericPassword = jest.mocked(Keychain.getGenericPassword);
const mockedSetGenericPassword = jest.mocked(Keychain.setGenericPassword);
const mockedResetGenericPassword = jest.mocked(Keychain.resetGenericPassword);

const tokens = {
  accessToken: 'access-token',
  accessTokenExpiresAt: '2026-08-27T01:30:00',
  refreshToken: 'refresh-token',
  refreshTokenExpiresAt: '2026-09-27T01:00:00',
};

describe('authStorage', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    await AsyncStorage.clear();
    mockedGetGenericPassword.mockResolvedValue(false);
    mockedSetGenericPassword.mockResolvedValue({
      service: 'com.talflix.auth.refresh-token',
      storage: Keychain.STORAGE_TYPE.AES_GCM_NO_AUTH,
    });
    mockedResetGenericPassword.mockResolvedValue(true);
  });

  it('stores the refresh token in Keychain instead of AsyncStorage', async () => {
    await saveStoredTokens(tokens);

    expect(mockedSetGenericPassword).toHaveBeenCalledWith(
      'refresh-token',
      tokens.refreshToken,
      expect.objectContaining({
        service: 'com.talflix.auth.refresh-token',
      }),
    );
    expect(await AsyncStorage.getItem(storageKeys.refreshToken)).toBeNull();
    expect(await AsyncStorage.getItem(storageKeys.authToken)).toBe(
      tokens.accessToken,
    );
  });

  it('migrates a legacy AsyncStorage refresh token to Keychain', async () => {
    await Promise.all([
      AsyncStorage.setItem(storageKeys.authToken, tokens.accessToken),
      AsyncStorage.setItem(
        storageKeys.accessTokenExpiresAt,
        tokens.accessTokenExpiresAt,
      ),
      AsyncStorage.setItem(storageKeys.refreshToken, tokens.refreshToken),
      AsyncStorage.setItem(
        storageKeys.refreshTokenExpiresAt,
        tokens.refreshTokenExpiresAt,
      ),
    ]);

    await expect(loadStoredTokens()).resolves.toEqual(tokens);
    expect(mockedSetGenericPassword).toHaveBeenCalledWith(
      'refresh-token',
      tokens.refreshToken,
      expect.any(Object),
    );
    expect(await AsyncStorage.getItem(storageKeys.refreshToken)).toBeNull();
  });

  it('clears tokens from both secure storage and AsyncStorage', async () => {
    await clearStoredTokens();

    expect(mockedResetGenericPassword).toHaveBeenCalledWith({
      service: 'com.talflix.auth.refresh-token',
    });
  });
});
