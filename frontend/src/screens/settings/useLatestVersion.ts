import { useCallback, useEffect, useState } from 'react';
import { Linking, Platform } from 'react-native';
import DeviceInfo from 'react-native-device-info';
import {
  getAppVersion,
  type AppVersionResponse,
} from '../../services/version/versionService';

export type VersionStatus =
  | { state: 'unknown' }
  | { state: 'latest' }
  | { state: 'outdated'; latestVersion: string };

/** 설정 화면에서 현재 빌드가 최신인지 확인하고, 스토어로 이동하는 함수를 준다. */
export function useLatestVersion() {
  const [info, setInfo] = useState<AppVersionResponse | null>(null);

  useEffect(() => {
    if (Platform.OS !== 'android' && Platform.OS !== 'ios') return;
    let mounted = true;
    getAppVersion(Platform.OS)
      .then(response => {
        if (mounted) setInfo(response);
      })
      .catch(() => {
        // 확인에 실패하면 버전만 보여준다.
      });
    return () => {
      mounted = false;
    };
  }, []);

  const currentBuild = Number(DeviceInfo.getBuildNumber());
  let status: VersionStatus = { state: 'unknown' };
  if (info && Number.isFinite(currentBuild)) {
    status =
      currentBuild < info.latestBuild && (info.storeUrl || info.webStoreUrl)
        ? { state: 'outdated', latestVersion: info.latestVersion }
        : { state: 'latest' };
  }

  const openStore = useCallback(async () => {
    if (!info) return;
    try {
      await Linking.openURL(info.storeUrl);
    } catch {
      await Linking.openURL(info.webStoreUrl);
    }
  }, [info]);

  return { status, openStore };
}
