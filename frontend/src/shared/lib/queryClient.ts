import { QueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: (attempt, error) => attempt < 1 && isAxiosError(error)
        && (!error.response || error.response.status >= 500),
    },
  },
});
