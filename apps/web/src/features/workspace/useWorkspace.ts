import { workspaceSchema } from '@pathly/shared';
import { useQuery } from '@tanstack/react-query';
import { getJson } from '@/shared/api/client';

/** The current workspace. It never changes while the app is open, so it is fetched once. */
export function useWorkspace() {
  return useQuery({
    queryKey: ['workspace'],
    queryFn: ({ signal }) => getJson('/api/workspace', workspaceSchema, signal),
    staleTime: Infinity,
    // Otherwise a retry could start by itself and take away the button the user is on.
    refetchOnWindowFocus: false,
  });
}
