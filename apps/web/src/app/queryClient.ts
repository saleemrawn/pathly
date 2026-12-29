import { QueryClient } from '@tanstack/react-query';
import { isNotFound } from '@/shared/api/client';

const MAX_RETRIES = 1;

/** Tries once more, unless the server already said that there is no such thing. */
export function shouldRetry(failureCount: number, error: Error): boolean {
  return failureCount < MAX_RETRIES && !isNotFound(error);
}

export const queryClient = new QueryClient({
  defaultOptions: {
    // The server is on this computer, so requests work without an internet connection.
    queries: { networkMode: 'always', retry: shouldRetry },
    mutations: { networkMode: 'always' },
  },
});
