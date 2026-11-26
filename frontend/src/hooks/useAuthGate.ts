import { useCallback } from 'react';
import { Alert } from 'react-native';
import { useAuth } from '../app/providers/AuthProvider';

/**
 * 로그인이 필요한 동작 앞에서 세션을 확인한다.
 * 유효하면 `onAuthenticated`, 로그인이 필요하면 `onUnauthenticated`를 호출한다.
 */
export function useAuthGate() {
  const { ensureAuthentication } = useAuth();

  return useCallback(
    async (onAuthenticated: () => void, onUnauthenticated: () => void) => {
      try {
        if (await ensureAuthentication()) {
          onAuthenticated();
        } else {
          onUnauthenticated();
        }
      } catch {
        Alert.alert('오류', '인증 상태를 확인하지 못했습니다.');
      }
    },
    [ensureAuthentication],
  );
}
