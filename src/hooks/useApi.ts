import { useCallback, useEffect, useRef, useState } from 'react';

export interface UseApiState<T> {
  data: T | null;
  loading: boolean;
  error: Error | null;
  refetch: () => void;
}

/**
 * Minimal data-fetching hook. Fires `fetcher` on mount and when `refetch` is
 * called. Cancels in-flight requests on unmount / re-fetch.
 *
 * @example
 * const { data, loading, error } = useApi(() => casesApi.listCases());
 */
export function useApi<T>(fetcher: () => Promise<T>): UseApiState<T> {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const abortedRef = useRef(false);

  const run = useCallback(() => {
    abortedRef.current = false;
    setLoading(true);
    setError(null);

    fetcher()
      .then((result) => {
        if (!abortedRef.current) {
          setData(result);
        }
      })
      .catch((err: unknown) => {
        if (!abortedRef.current) {
          setError(err instanceof Error ? err : new Error(String(err)));
        }
      })
      .finally(() => {
        if (!abortedRef.current) {
          setLoading(false);
        }
      });
  }, [fetcher]);

  useEffect(() => {
    run();
    return () => {
      abortedRef.current = true;
    };
  }, [run]);

  return { data, loading, error, refetch: run };
}
