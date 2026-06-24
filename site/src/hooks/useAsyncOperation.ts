import { useState, useCallback } from 'react';

interface AsyncOperationResult<T> {
  execute: (...args: unknown[]) => Promise<T | undefined>;
  loading: boolean;
  error: string;
  setError: (error: string) => void;
  reset: () => void;
}

export function useAsyncOperation<T>(
  operation: (...args: unknown[]) => Promise<T>,
  options?: {
    onSuccess?: (result: T) => void;
    onError?: (error: string) => void;
    errorMessage?: string;
  }
): AsyncOperationResult<T> {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const execute = useCallback(
    async (...args: unknown[]): Promise<T | undefined> => {
      setLoading(true);
      setError('');
      try {
        const result = await operation(...args);
        options?.onSuccess?.(result);
        return result;
      } catch (err: unknown) {
        const message = err instanceof Error
          ? err.message
          : options?.errorMessage || 'Произошла ошибка';
        setError(message);
        options?.onError?.(message);
        return undefined;
      } finally {
        setLoading(false);
      }
    },
    [operation, options]
  );

  const reset = useCallback(() => {
    setError('');
    setLoading(false);
  }, []);

  return { execute, loading, error, setError, reset };
}
