"use client";

import { useState, useEffect, useCallback } from "react";

interface UseDataResult<T> {
  data: T | null;
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
}

/**
 * Generic data-fetching hook. Currently wraps JSON imports
 * but designed to be swapped to API calls.
 *
 * Usage:
 *   // Current (JSON):
 *   const { data } = useData(() => import("@/data/dashboard.json").then(m => m.default));
 *
 *   // Future (API):
 *   const { data } = useData(() => api.getDashboardStats());
 */
export default function useData<T>(
  fetcher: () => Promise<T>
): UseDataResult<T> {
  const [data, setData] = useState<T | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const result = await fetcher();
      setData(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch data");
    } finally {
      setIsLoading(false);
    }
  }, [fetcher]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return { data, isLoading, error, refetch: fetchData };
}
