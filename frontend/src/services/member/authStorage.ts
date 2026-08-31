import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Keychain from 'react-native-keychain';
import { storageKeys } from '../storage/preferences';

const authClearedListeners = new Set<() => void>();
const REFRESH_TOKEN_SERVICE = 'com.talflix.auth.refresh-token';
const REFRESH_TOKEN_USERNAME = 'refresh-token';

const keychainOptions = {
  service: REFRESH_TOKEN_SERVICE,
};

async function saveRefreshToken(refreshToken: string) {
  const result = await Keychain.setGenericPassword(
    REFRESH_TOKEN_USERNAME,
    refreshToken,
    {
      ...keychainOptions,
      accessible: Keychain.ACCESSIBLE.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
    },
  );
  if (!result) {
    throw new Error('Refresh Token을 보안 저장소에 저장하지 못했습니다.');
  }
}

async function loadRefreshToken() {
  const credentials = await Keychain.getGenericPassword(keychainOptions);
  return credentials ? credentials.password : null;
}

export type StoredTokens = {
  accessToken: string;
  accessTokenExpiresAt: string;
  refreshToken: string;
  refreshTokenExpiresAt: string;
};

export async function loadStoredTokens(): Promise<StoredTokens | null> {
  const [
    accessToken,
    accessTokenExpiresAt,
    secureRefreshToken,
    legacyRefreshToken,
    refreshTokenExpiresAt,
  ] = await Promise.all([
    AsyncStorage.getItem(storageKeys.authToken),
    AsyncStorage.getItem(storageKeys.accessTokenExpiresAt),
    loadRefreshToken(),
    AsyncStorage.getItem(storageKeys.refreshToken),
    AsyncStorage.getItem(storageKeys.refreshTokenExpiresAt),
  ]);

  let refreshToken = secureRefreshToken;
  if (!refreshToken && legacyRefreshToken) {
    await saveRefreshToken(legacyRefreshToken);
    await AsyncStorage.removeItem(storageKeys.refreshToken);
    refreshToken = legacyRefreshToken;
  } else if (refreshToken && legacyRefreshToken) {
    await AsyncStorage.removeItem(storageKeys.refreshToken);
  }

  if (
    !accessToken ||
    !accessTokenExpiresAt ||
    !refreshToken ||
    !refreshTokenExpiresAt
  ) {
    return null;
  }

  return {
    accessToken,
    accessTokenExpiresAt,
    refreshToken,
    refreshTokenExpiresAt,
  };
}

export async function saveStoredTokens(tokens: StoredTokens) {
  await saveRefreshToken(tokens.refreshToken);
  await Promise.all([
    AsyncStorage.setItem(storageKeys.authToken, tokens.accessToken),
    AsyncStorage.setItem(
      storageKeys.accessTokenExpiresAt,
      tokens.accessTokenExpiresAt,
    ),
    AsyncStorage.setItem(
      storageKeys.refreshTokenExpiresAt,
      tokens.refreshTokenExpiresAt,
    ),
    AsyncStorage.removeItem(storageKeys.refreshToken),
  ]);
}

export async function clearStoredTokens() {
  await Promise.all([
    Keychain.resetGenericPassword(keychainOptions),
    AsyncStorage.removeItem(storageKeys.authToken),
    AsyncStorage.removeItem(storageKeys.accessTokenExpiresAt),
    AsyncStorage.removeItem(storageKeys.refreshToken),
    AsyncStorage.removeItem(storageKeys.refreshTokenExpiresAt),
  ]);
  authClearedListeners.forEach(listener => listener());
}

export function subscribeToAuthCleared(listener: () => void) {
  authClearedListeners.add(listener);
  return () => {
    authClearedListeners.delete(listener);
  };
}
