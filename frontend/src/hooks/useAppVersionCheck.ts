import { useEffect, useRef } from 'react';
import { Alert, Linking, Platform } from 'react-native';
import DeviceInfo from 'react-native-device-info';
import { getAppVersion } from '../services/version/versionService';

/** 앱 진입 시 한 번 최신 버전을 확인하고, 필요하면 업데이트 안내를 띄운다. */
export function useAppVersionCheck() {
  const didCheck = useRef(false);

  useEffect(() => {
    if (
      (Platform.OS !== 'android' && Platform.OS !== 'ios') ||
      didCheck.current
    ) {
      return;
    }

    didCheck.current = true;

    getAppVersion(Platform.OS)
      .then(versionInfo => {
        const currentBuild = Number(DeviceInfo.getBuildNumber());
        if (
          !Number.isFinite(currentBuild) ||
          currentBuild >= versionInfo.latestBuild ||
          !versionInfo.storeUrl ||
          !versionInfo.webStoreUrl
        ) {
          return;
        }

        const forceUpdate = currentBuild < versionInfo.minimumBuild;
        const openStore = async () => {
          try {
            await Linking.openURL(versionInfo.storeUrl);
          } catch {
            await Linking.openURL(versionInfo.webStoreUrl);
          }
        };

        Alert.alert(
          forceUpdate ? '업데이트가 필요해요' : '새 버전이 출시됐어요',
          versionInfo.message ||
            `최신 버전 ${versionInfo.latestVersion}을 사용할 수 있습니다.`,
          [
            ...(!forceUpdate
              ? [{ text: '나중에', style: 'cancel' as const }]
              : []),
            {
              text: '업데이트',
              onPress: () => {
                openStore().catch(() => undefined);
              },
            },
          ],
          { cancelable: !forceUpdate },
        );
      })
      .catch(() => {
        // 버전 확인 실패로 앱 사용을 막지 않는다.
      });
  }, []);
}
