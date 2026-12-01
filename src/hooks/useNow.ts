import { useEffect, useState } from 'react';

export const useNow = (tickMs: number): number => {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), tickMs);

    return () => clearInterval(timer);
  }, [tickMs]);

  return now;
};
