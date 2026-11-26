import { useEffect, useState } from 'react';

/** 만료 시각(ISO 문자열)까지 남은 초를 1초마다 갱신한다. 비어 있거나 잘못된 값이면 0. */
export function useRemainingSeconds(expiresAt: string) {
  const [remainingSeconds, setRemainingSeconds] = useState(0);

  useEffect(() => {
    if (!expiresAt) {
      setRemainingSeconds(0);
      return;
    }

    const update = () => {
      const expiresAtMillis = Date.parse(expiresAt);
      setRemainingSeconds(
        Number.isNaN(expiresAtMillis)
          ? 0
          : Math.max(0, Math.ceil((expiresAtMillis - Date.now()) / 1000)),
      );
    };

    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, [expiresAt]);

  return remainingSeconds;
}
