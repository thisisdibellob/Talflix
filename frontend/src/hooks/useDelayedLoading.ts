import { useCallback, useRef, useState } from 'react';

type Options = {
  /** 작업이 이 시간 안에 끝나면 로딩 표시를 띄우지 않는다. */
  delayMs?: number;
  /** 로딩 표시가 한 번 뜨면 최소 이 시간만큼 유지해 깜빡임을 막는다. */
  minVisibleMs?: number;
};

const wait = (ms: number) =>
  new Promise<void>(resolve => {
    setTimeout(resolve, ms);
  });

/**
 * 오래 걸리는 작업에만 로딩 표시를 띄운다.
 * 작업이 진행 중일 때 다시 호출하면 무시하고 false를 돌려준다(연타 방지).
 */
export function useDelayedLoading({
  delayMs = 500,
  minVisibleMs = 400,
}: Options = {}) {
  const [visible, setVisible] = useState(false);
  const runningRef = useRef(false);

  const run = useCallback(
    async (task: () => Promise<void>) => {
      if (runningRef.current) {
        return false;
      }
      runningRef.current = true;

      let shownAt: number | null = null;
      const timer = setTimeout(() => {
        shownAt = Date.now();
        setVisible(true);
      }, delayMs);

      try {
        await task();
      } finally {
        clearTimeout(timer);
        if (shownAt !== null) {
          const remaining = minVisibleMs - (Date.now() - shownAt);
          if (remaining > 0) {
            await wait(remaining);
          }
          setVisible(false);
        }
        runningRef.current = false;
      }
      return true;
    },
    [delayMs, minVisibleMs],
  );

  return { visible, run };
}
