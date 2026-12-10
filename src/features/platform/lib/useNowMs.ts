import { useEffect, useState } from 'react';

/** The current time, re-read every second (the live countdowns, P:551-559). */
export function useNowMs() {
  const [nowMs, setNowMs] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);
  return nowMs;
}
