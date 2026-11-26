import { useCallback, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { ensureMapFolderAccess } from '../services/download/localMapService';

export function useMemberMapRefresh(
  enabled: boolean,
  load: () => Promise<void>,
) {
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const pending = useRef(false);
  const focused = useRef(false);
  const refresh = useCallback(async () => {
    if (!enabled || pending.current) return;
    pending.current = true;
    setRefreshing(true);
    setError(null);
    try {
      await ensureMapFolderAccess();
      if (focused.current) await load();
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
      setRefreshing(false);
    }
  }, [enabled, load]);

  useFocusEffect(
    useCallback(() => {
      focused.current = true;
      refresh();
      let previous = AppState.currentState;
      const subscription = AppState.addEventListener('change', next => {
        if (next === 'active' && previous !== 'active') refresh();
        previous = next;
      });
      return () => {
        focused.current = false;
        subscription.remove();
      };
    }, [refresh]),
  );

  return { refreshing, error, refresh };
}
