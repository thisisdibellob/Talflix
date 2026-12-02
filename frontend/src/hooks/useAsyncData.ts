import { useEffect, useRef, useState, type DependencyList } from 'react';

type AsyncData<T> = { data: T | null; loading: boolean; failed: boolean };

type Options<T> = {
  /** 응답을 화면에 반영하기 직전에 호출된다. 화면을 벗어난 뒤 도착한 응답에는 호출되지 않는다. */
  onSuccess?: (data: T) => void;
};

/**
 * 화면 진입 시 한 번 불러오는 데이터의 로딩/실패 상태를 관리한다.
 * `deps`가 바뀌면 이전 결과를 버리고 다시 불러오며, `load`가 null이면 요청하지 않는다.
 */
export function useAsyncData<T>(
  load: (() => Promise<T>) | null,
  deps: DependencyList,
  options: Options<T> = {},
): AsyncData<T> {
  const [state, setState] = useState<AsyncData<T>>({
    data: null,
    loading: load !== null,
    failed: false,
  });
  const latest = useRef({ load, onSuccess: options.onSuccess });

  useEffect(() => {
    latest.current = { load, onSuccess: options.onSuccess };
  });

  useEffect(() => {
    const { load: currentLoad } = latest.current;
    if (!currentLoad) {
      setState({ data: null, loading: false, failed: false });
      return;
    }

    let cancelled = false;
    setState({ data: null, loading: true, failed: false });
    currentLoad()
      .then(data => {
        if (!cancelled) {
          latest.current.onSuccess?.(data);
          setState({ data, loading: false, failed: false });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setState({ data: null, loading: false, failed: true });
        }
      });

    return () => {
      cancelled = true;
    };
    // 호출부가 넘긴 deps가 재요청 시점을 결정한다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return state;
}
