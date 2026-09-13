import AsyncStorage from '@react-native-async-storage/async-storage';

export const storageKeys = {
  userLikes: 'userlike_key',
  profileImage: 'profile_img',
  profileName: 'profile_name',
  authToken: 'auth_token',
  accessTokenExpiresAt: 'access_token_expires_at',
  refreshToken: 'refresh_token',
  refreshTokenExpiresAt: 'refresh_token_expires_at',
} as const;

const legacyReactionStorageKeys = ['zzimList_key', 'likeList_key'];

export async function removeLegacyReactionData() {
  await Promise.all(
    legacyReactionStorageKeys.map(key => AsyncStorage.removeItem(key)),
  );
}

export async function loadNumberList(key: string): Promise<number[]> {
  const value = await AsyncStorage.getItem(key);
  if (!value) {
    return [];
  }
  try {
    const parsed: unknown = JSON.parse(value);
    return Array.isArray(parsed)
      ? parsed.filter((item): item is number => typeof item === 'number')
      : [];
  } catch {
    return [];
  }
}

export async function saveNumberList(key: string, value: number[]) {
  await AsyncStorage.setItem(key, JSON.stringify(value));
}
