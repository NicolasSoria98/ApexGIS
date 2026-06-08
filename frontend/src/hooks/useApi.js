import { useState, useCallback } from 'react';

/**
 * Wraps an async API function with loading / error / data state.
 *
 * Usage:
 *   const { data, loading, error, execute } = useApi(authService.login);
 *   await execute(email, password);
 */
const useApi = (apiFn) => {
  const [data,    setData]    = useState(null);
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState(null);

  const execute = useCallback(
    async (...args) => {
      setLoading(true);
      setError(null);
      try {
        const result = await apiFn(...args);
        setData(result);
        return result;
      } catch (err) {
        const message = err.response?.data?.message ?? err.message ?? 'Unexpected error';
        setError(message);
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [apiFn]
  );

  const reset = useCallback(() => {
    setData(null);
    setError(null);
    setLoading(false);
  }, []);

  return { data, loading, error, execute, reset };
};

export default useApi;
