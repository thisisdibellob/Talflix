import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import { storageKeys } from '../storage/preferences';

/** "Wi-Fi에서만 저장" 설정. 기본값은 꺼짐. */
export async function getWifiOnlyDownload(): Promise<boolean> {
  const saved = await AsyncStorage.getItem(storageKeys.wifiOnlyDownload);
  return saved === 'true';
}

export async function setWifiOnlyDownload(enabled: boolean): Promise<void> {
  await AsyncStorage.setItem(storageKeys.wifiOnlyDownload, String(enabled));
}

/**
 * 설정이 켜져 있고 Wi-Fi(또는 유선)가 아닌 네트워크에 연결돼 있으면 true.
 * 오프라인이면 확인 없이 다운로드가 원래 오류로 실패하도록 false를 돌려준다.
 */
export async function needsCellularConfirm(): Promise<boolean> {
  const wifiOnly = await getWifiOnlyDownload().catch(() => false);
  if (!wifiOnly) return false;
  const state = await NetInfo.fetch();
  if (!state.isConnected) return false;
  return state.type !== 'wifi' && state.type !== 'ethernet';
}
