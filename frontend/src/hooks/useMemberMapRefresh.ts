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
  { refreshOnDownload = false }: { refreshOnDownload?: boolean } = {},
) {
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [needsFolderAccess, setNeedsFolderAccess] = useState(false);
  const pending = useRef(false);
  const queued = useRef(false);
  const focused = useRef(false);
  const refresh = useCallback(async () => {
    if (!enabled) return;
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
    }
  }, [enabled, load]);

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
    await refresh();
  }, [refresh]);

  useFocusEffect(
    useCallback(() => {
      focused.current = true;
      refresh();
      let previous = AppState.currentState;
      const subscription = AppState.addEventListener('change', next => {
        if (next === 'active' && previous !== 'active') refresh();
        previous = next;
      });
      const unsubscribe = refreshOnDownload
        ? mapDownloads.onEvent(event => {
            if (event.type === 'completed') refresh();
          })
        : undefined;
      return () => {
        focused.current = false;
        subscription.remove();
        unsubscribe?.();
      };
    }, [refresh, refreshOnDownload]),
  );

  return { refreshing, error, refresh, needsFolderAccess, requestFolderAccess };
}
