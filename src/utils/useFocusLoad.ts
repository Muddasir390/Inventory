import { useCallback, useRef, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';

/** Loads data every time the screen gains focus; keeps old data visible while refreshing. */
export function useFocusLoad<T>(fn: () => Promise<T>, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const latest = useRef(0);

  const reload = useCallback(async () => {
    const req = ++latest.current;
    try {
      setError(null);
      const d = await fn();
      if (req === latest.current) setData(d); // a slower, older request must not overwrite newer data
    } catch (e: any) {
      if (req === latest.current) setError(e?.message ?? 'Error');
    } finally {
      if (req === latest.current) setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );
  return { data, loading, error, reload };
}
