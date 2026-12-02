import { useCallback, useEffect, useMemo, useRef } from 'react';
import type {
  LayoutChangeEvent,
  NativeScrollEvent,
  NativeSyntheticEvent,
} from 'react-native';

/**
 * FlatList의 onEndReached를 보완한다. onEndReached는 스크롤 이벤트가 있어야 다시 검사하므로
 * - 빠른 스크롤로 마지막 행이 렌더되기 전에 바닥에 닿았거나
 * - 불러온 목록이 화면을 다 채우지 못한 경우
 * - 빠른 스크롤 끝의 마지막 위치가 스크롤 이벤트 throttle에 걸러진 경우
 * 다음 페이지를 불러오지 않는다. 스크롤·레이아웃·콘텐츠 크기가 바뀔 때와
 * 로딩이 끝날 때(loadMore가 바뀔 때) 바닥 근처인지 직접 다시 확인한다.
 *
 * 반환된 핸들러를 리스트에 연결한다. onLayout은 리스트를 감싼 View에 붙여도 된다.
 */
export function useNearEndLoader(loadMore: () => void, threshold: number) {
  const metrics = useRef({ offset: 0, visible: 0, content: 0 });
  const latestLoadMore = useRef(loadMore);

  useEffect(() => {
    latestLoadMore.current = loadMore;
  });

  const check = useCallback(() => {
    const { offset, visible, content } = metrics.current;
    if (visible === 0 || content === 0) {
      return;
    }
    if (content - visible - offset <= visible * threshold) {
      latestLoadMore.current();
    }
  }, [threshold]);

  useEffect(() => {
    check();
  }, [check, loadMore]);

  return useMemo(() => {
    // 스크롤 이벤트는 scrollEventThrottle로 솎아져, 빠르게 스크롤해 바닥에 멈추면
    // 마지막 위치가 onScroll로 오지 않을 수 있다. 스크롤이 끝날 때의 이벤트에도
    // 실제 위치가 담겨 있으므로 그 값으로 갱신한 뒤 검사한다.
    const updateAndCheck = ({
      nativeEvent,
    }: NativeSyntheticEvent<NativeScrollEvent>) => {
      metrics.current = {
        offset: nativeEvent.contentOffset.y,
        visible: nativeEvent.layoutMeasurement.height,
        content: nativeEvent.contentSize.height,
      };
      check();
    };

    return {
      onScroll: updateAndCheck,
      onLayout: ({ nativeEvent }: LayoutChangeEvent) => {
        metrics.current.visible = nativeEvent.layout.height;
        check();
      },
      onContentSizeChange: (_width: number, height: number) => {
        metrics.current.content = height;
        check();
      },
      onMomentumScrollEnd: updateAndCheck,
      onScrollEndDrag: updateAndCheck,
    };
  }, [check]);
}
