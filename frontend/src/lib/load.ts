import { useCallback, useEffect, useState } from "react";
import { ApiError } from "../api";

export function useLoad<T>(loader: () => Promise<T>, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [unreachable, setUnreachable] = useState(false);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const next = await loader();
      setData(next);
      setError(null);
      setUnreachable(false);
    } catch (caught) {
      if (caught instanceof ApiError && caught.unreachable) {
        setUnreachable(true);
        setError(caught.message);
      } else if (caught instanceof Error) {
        setError(caught.message);
      } else {
        setError("Something went wrong.");
      }
    } finally {
      setLoading(false);
    }
  }, deps);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { data, error, unreachable, loading, reload, setData };
}
