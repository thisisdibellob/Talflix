import { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import {
  getRecommendedMaps,
  type HomeCategory,
} from '../../services/home/homeService';

/** 홈 탭에 다시 들어왔을 때 추천을 새로 불러오는 최소 간격. */
const RELOAD_INTERVAL_MS = 60 * 1000;

/**
 * 로그인한 회원의 추천작. 로그인 상태가 아니거나 불러오지 못하면 null이다.
 * 홈 탭에 돌아오면 새로 불러오고, 그동안은 이전 추천을 그대로 보여준다.
 */
export function useRecommendedMaps(
  isAuthenticated: boolean,
): HomeCategory | null {
  const [recommended, setRecommended] = useState<HomeCategory | null>(null);
  const loadedAt = useRef(0);

  // 로그아웃하거나 다른 계정으로 로그인했을 때 이전 회원의 추천을 남기지 않는다.
  useEffect(() => {
    if (!isAuthenticated) {
      loadedAt.current = 0;
      setRecommended(null);
    }
  }, [isAuthenticated]);

  useFocusEffect(
    useCallback(() => {
      if (
        !isAuthenticated ||
        Date.now() - loadedAt.current < RELOAD_INTERVAL_MS
      ) {
        return undefined;
      }

      let cancelled = false;
      getRecommendedMaps()
        .then(category => {
          if (!cancelled) {
            loadedAt.current = Date.now();
            setRecommended(category);
          }
        })
        .catch(() => {
          // 추천은 부가 콘텐츠라, 실패하면 나머지 홈 화면만 보여준다.
        });

      return () => {
        cancelled = true;
      };
    }, [isAuthenticated]),
  );

  return recommended && recommended.maps.length > 0 ? recommended : null;
}
