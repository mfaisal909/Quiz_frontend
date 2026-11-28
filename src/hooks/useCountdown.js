import { useCallback, useEffect, useRef, useState } from 'react';
import { attemptApi } from '../api/index.js';

function getRemainingSeconds(endsAt) {
  if (!endsAt) return 0;
  return Math.max(0, Math.ceil((new Date(endsAt).getTime() - Date.now()) / 1000));
}

export function useCountdown(endsAt, onExpire) {
  const [seconds, setSeconds] = useState(() => getRemainingSeconds(endsAt));
  const onExpireRef = useRef(onExpire);
  const expiredRef = useRef(false);

  useEffect(() => {
    onExpireRef.current = onExpire;
  }, [onExpire]);

  useEffect(() => {
    if (!endsAt) return undefined;
    expiredRef.current = false;
    setSeconds(getRemainingSeconds(endsAt));

    const tick = () => {
      const next = getRemainingSeconds(endsAt);
      setSeconds(next);
      if (next <= 0 && !expiredRef.current) {
        expiredRef.current = true;
        onExpireRef.current?.();
      }
    };

    tick();
    const interval = window.setInterval(tick, 1000);
    return () => window.clearInterval(interval);
  }, [endsAt]);

  return seconds;
}
