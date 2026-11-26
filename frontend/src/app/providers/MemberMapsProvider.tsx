import React, {
  createContext,
  useContext,
  useMemo,
  useState,
  useSyncExternalStore,
} from 'react';
import { Alert } from 'react-native';
import type { SimpleMapInfo } from '../../types/content';
import { MemberMapsStore, type ReactionType } from './memberMapsStore';

const MemberMapsContext = createContext<MemberMapsStore | null>(null);

function alertReactionError(type: ReactionType) {
  Alert.alert(
    '변경 실패',
    `${type === 'like' ? '좋아요' : '찜'} 상태를 변경하지 못했습니다.`,
  );
}

export function MemberMapsProvider({ children }: React.PropsWithChildren) {
  const [store] = useState(
    () => new MemberMapsStore({ onReactionError: alertReactionError }),
  );
  return (
    <MemberMapsContext.Provider value={store}>
      {children}
    </MemberMapsContext.Provider>
  );
}

/** 스토어 자체가 필요할 때(세션 시작/종료 처리) 사용한다. 리렌더를 일으키지 않는다. */
export function useMemberMapsStore() {
  const store = useContext(MemberMapsContext);
  if (!store) {
    throw new Error('useMemberMaps must be used inside MemberMapsProvider');
  }
  return store;
}

/** 찜/좋아요/다운로드 목록과 변경 함수. */
export function useMemberMaps() {
  const store = useMemberMapsStore();
  const state = useSyncExternalStore(store.subscribe, store.getSnapshot);
  return useMemo(
    () => ({
      ...state,
      setFavorite: (map: SimpleMapInfo, active: boolean) =>
        store.setReaction('favorite', map, active),
      setLike: (map: SimpleMapInfo, active: boolean) =>
        store.setReaction('like', map, active),
      syncMapReactionState: store.syncConfirmed,
      refreshMemberMaps: store.refresh,
    }),
    [state, store],
  );
}
