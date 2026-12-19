import React, { useCallback, useEffect, useState } from 'react';
import { AccessibilityInfo, Alert, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  FLOATING_TAB_BAR_HEIGHT,
  useFloatingTabBarLayout,
} from '../../app/navigation/floatingTabBar';
import { hasMapFolderAccess } from '../../services/download/localMapService';
import {
  mapDownloads,
  type MapDownloadEvent,
} from '../../services/download/mapDownloadStore';
import { Toast } from '../Toast';

async function toastText(
  event: Exclude<MapDownloadEvent, { type: 'rejected' }>,
): Promise<string> {
  if (event.type === 'failed') {
    return `'${event.title}' 다운로드에 실패했어요`;
  }
  return (await hasMapFolderAccess().catch(() => true))
    ? `'${event.title}' 다운로드 완료! 바로 플레이할 수 있어요`
    : `'${event.title}' 다운로드 완료! 저장 폴더를 연결해 주세요`;
}

/** 어느 화면에 있든 맵 다운로드 결과를 알린다. 앱에 하나만 둔다. */
export function DownloadNotifier() {
  const insets = useSafeAreaInsets();
  const { bottom: tabBarBottom } = useFloatingTabBarLayout();
  const [toast, setToast] = useState<{ text: string } | null>(null);

  useEffect(() => {
    const unsubscribe = mapDownloads.onEvent(async event => {
      if (event.type === 'rejected') {
        Alert.alert(
          event.error.status === 429
            ? '오늘 다운로드 횟수 소진'
            : '다운로드 실패',
          event.error.status === 429
            ? `오늘 다운로드 가능 횟수를 모두 사용해 '${event.title}' 맵을 받을 수 없습니다.`
            : `'${event.title}' 맵을 받을 수 없습니다.\n${event.error.message}`,
        );
        return;
      }
      const text = await toastText(event);
      setToast({ text });
      // Android는 토스트의 live region이 읽어 준다.
      if (Platform.OS === 'ios') {
        AccessibilityInfo.announceForAccessibility(text);
      }
    });
    mapDownloads.restore();
    return unsubscribe;
  }, []);

  return (
    // 메인 화면의 떠 있는 탭 바를 가리지 않도록 그 위에 띄운다.
    <Toast
      message={toast}
      onHide={useCallback(() => setToast(null), [])}
      // Toast가 안전 영역을 다시 더하므로 빼고 넘겨, 탭 바와 12 간격을 유지한다
      bottomOffset={
        tabBarBottom + FLOATING_TAB_BAR_HEIGHT + 12 - insets.bottom
      }
    />
  );
}
