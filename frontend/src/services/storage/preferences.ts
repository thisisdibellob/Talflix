import AsyncStorage from '@react-native-async-storage/async-storage';

export const storageKeys = {
  profileImage: 'profile_img',
  profileName: 'profile_name',
  authToken: 'auth_token',
  accessTokenExpiresAt: 'access_token_expires_at',
  refreshToken: 'refresh_token',
  refreshTokenExpiresAt: 'refresh_token_expires_at',
  wifiOnlyDownload: 'wifi_only_download',
  androidDownloads: 'android_downloads',
} as const;

// 서버 동기화 이전 버전이 기기에 남겨 둔 데이터.
const legacyStorageKeys = ['zzimList_key', 'likeList_key', 'userlike_key'];

export async function removeLegacyData() {
  await Promise.all(legacyStorageKeys.map(key => AsyncStorage.removeItem(key)));
}
