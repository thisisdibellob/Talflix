import { useCallback, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { mapDownloads } from '../services/download/mapDownloadStore';
import {
  hasMapFolderAccess,
  requestMapFolderAccess,
} from '../services/download/localMapService';

export function useMemberMapRefresh(
  enabled: boolean,
  load: () => Promise<void>,
  /** 화면이 열려 있는 동안 맵 다운로드가 끝나면 다시 불러온다. */
  {
    refreshOnDownload = false,
    silentAutoRefresh = false,
  }: {
    refreshOnDownload?: boolean;
    /** true면 포커스·앱 복귀·다운로드 완료 같은 자동 갱신은 스피너 없이 조용히 진행한다. */
    silentAutoRefresh?: boolean;
  } = {},
) {
  const [refreshing, setRefreshing] = useState(false);
  // 사용자가 직접 요청한 갱신(당겨서 새로고침, 다시 시도)이 진행 중인지 여부
  const [manualRefreshing, setManualRefreshing] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [needsFolderAccess, setNeedsFolderAccess] = useState(false);
  const pending = useRef(false);
  const queued = useRef(false);
  const focused = useRef(false);
  const runRefresh = useCallback(async (manual: boolean) => {
    if (!enabled) return;
    if (manual) setManualRefreshing(true);
    if (pending.current) {
      // Re-run once the in-flight refresh ends (e.g. access granted meanwhile).
      queued.current = true;
      return;
    }
    pending.current = true;
    setRefreshing(true);
    setError(null);
    try {
      do {
        queued.current = false;
        // Only check access here; the picker opens from the explicit button.
        const access = await hasMapFolderAccess();
        if (focused.current) setNeedsFolderAccess(!access);
        if (focused.current) await load();
      } while (queued.current && focused.current);
    } catch (cause) {
      if (focused.current) {
        setError(
          cause instanceof Error
            ? cause
            : new Error('다운로드 목록을 불러오지 못했습니다.'),
        );
      }
    } finally {
      pending.current = false;
      queued.current = false;
      setRefreshing(false);
      setManualRefreshing(false);
    }
  }, [enabled, load]);

  // 외부에서 호출하는 갱신은 사용자 요청으로 취급한다.
  const refresh = useCallback(() => runRefresh(true), [runRefresh]);
  const autoRefresh = useCallback(() => runRefresh(false), [runRefresh]);

  const requestFolderAccess = useCallback(async () => {
    try {
      await requestMapFolderAccess();
    } catch (cause) {
      if (
        (cause as { code?: string } | null)?.code === 'FOLDER_ACCESS_CANCELLED'
      ) {
        return;
      }
      setError(
        cause instanceof Error
          ? cause
          : new Error('저장공간을 설정하지 못했습니다.'),
      );
      return;
    }
    await autoRefresh();
  }, [autoRefresh]);

  useFocusEffect(
    useCallback(() => {
      focused.current = true;
      autoRefresh();
      let previous = AppState.currentState;
      const subscription = AppState.addEventListener('change', next => {
        if (next === 'active' && previous !== 'active') autoRefresh();
        previous = next;
      });
      const unsubscribe = refreshOnDownload
        ? mapDownloads.onEvent(event => {
            if (event.type === 'completed') autoRefresh();
          })
        : undefined;
      return () => {
        focused.current = false;
        subscription.remove();
        unsubscribe?.();
      };
    }, [autoRefresh, refreshOnDownload]),
  );

  return {
    // 스피너 표시용: 조용한 자동 갱신 모드면 사용자 요청 갱신일 때만 true
    refreshing: silentAutoRefresh ? manualRefreshing : refreshing,
    // 실제로 불러오는 중인지 여부(스피너 표시와 무관)
    loading: refreshing,
    error,
    refresh,
    needsFolderAccess,
    requestFolderAccess,
  };
}
