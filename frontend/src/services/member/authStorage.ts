import AsyncStorage from '@react-native-async-storage/async-storage';
import { storageKeys } from '../storage/preferences';

const authClearedListeners = new Set<() => void>();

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
    refreshToken,
    refreshTokenExpiresAt,
  ] = await Promise.all([
    AsyncStorage.getItem(storageKeys.authToken),
    AsyncStorage.getItem(storageKeys.accessTokenExpiresAt),
    AsyncStorage.getItem(storageKeys.refreshToken),
    AsyncStorage.getItem(storageKeys.refreshTokenExpiresAt),
  ]);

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
}

export async function clearStoredTokens() {
  await Promise.all([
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
