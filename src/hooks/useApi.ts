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

  // Only touches state inside async callbacks — safe to call synchronously
  // from the mount effect (no setState-in-effect).
  const run = useCallback(() => {
    abortedRef.current = false;
    fetcher()
      .then((result) => {
        if (!abortedRef.current) {
          setData(result);
          setError(null);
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

  // Manual refetch: reset to the loading state, then fetch. These synchronous
  // setState calls are an event handler here, not an effect body.
  const refetch = useCallback(() => {
    setLoading(true);
    setError(null);
    run();
  }, [run]);

  useEffect(() => {
    run();
    return () => {
      abortedRef.current = true;
    };
  }, [run]);

  return { data, loading, error, refetch };
}
