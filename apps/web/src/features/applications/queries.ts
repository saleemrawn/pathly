import {
  applicationListSchema,
  applicationSchema,
  type ApplicationList,
  type ApplicationStage,
  type CloseInput,
  type CloseReason,
  type MoveInput,
} from '@pathly/shared';
import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { ApiError, getJson, isNotFound, sendDelete, sendJson } from '@/shared/api/client';
import { APPLICATIONS_KEY, JOBS_KEY } from '@/shared/api/queryKeys';
import { focusMain } from '@/shared/utils/focusMain';

const APPLICATIONS_PATH = '/api/applications';
const applicationPath = (id: string) => `${APPLICATIONS_PATH}/${encodeURIComponent(id)}`;

const LIST_KEY = [...APPLICATIONS_KEY, 'list'] as const;
export const applicationKey = (id: string) => [...APPLICATIONS_KEY, 'detail', id] as const;

export function useApplications() {
  return useQuery({
    queryKey: LIST_KEY,
    queryFn: ({ signal }) => getJson(APPLICATIONS_PATH, applicationListSchema, signal),
  });
}

export function useApplication(id: string) {
  return useQuery({
    queryKey: applicationKey(id),
    queryFn: ({ signal }) => getJson(applicationPath(id), applicationSchema, signal),
  });
}

/** If another tab got there first, fetches the application again to show what it did. */
function refreshAfterRefusal(queryClient: QueryClient, id: string, error: Error): void {
  const isGone = isNotFound(error);
  if (!isGone && !(error instanceof ApiError && error.code === 'CONFLICT')) return;
  // The whole page is about to be replaced, together with the button that has the focus.
  if (isGone) focusMain();
  void queryClient.invalidateQueries({ queryKey: applicationKey(id) });
}

export type StatusChange =
  | { type: 'move'; stage: ApplicationStage }
  | { type: 'close'; reason: CloseReason }
  | { type: 'reopen' };

function sendChange(id: string, change: StatusChange) {
  const path = applicationPath(id);
  switch (change.type) {
    case 'move': {
      const input: MoveInput = { stage: change.stage };
      return sendJson('PUT', `${path}/stage`, input, applicationSchema);
    }
    case 'close': {
      const input: CloseInput = { reason: change.reason };
      return sendJson('POST', `${path}/close`, input, applicationSchema);
    }
    case 'reopen':
      return sendJson('POST', `${path}/reopen`, undefined, applicationSchema);
  }
}

/** Moves, closes or reopens an application. */
export function useChangeStatus(id: string) {
  const queryClient = useQueryClient();
  const detailKey = applicationKey(id);
  return useMutation({
    mutationFn: (change: StatusChange) => sendChange(id, change),
    onSuccess: async (application) => {
      // An answer still on its way was asked for before the change, and would undo it here.
      await queryClient.cancelQueries({ queryKey: detailKey });
      queryClient.setQueryData(detailKey, application);
      void queryClient.invalidateQueries({ queryKey: LIST_KEY, refetchType: 'all' });
      void queryClient.invalidateQueries({ queryKey: JOBS_KEY, refetchType: 'all' });
    },
    onError: (error) => refreshAfterRefusal(queryClient, id, error),
  });
}

/** Undoes saving a job. */
export function useRemoveApplication(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      await sendDelete(applicationPath(id)).catch((error: unknown) => {
        // Already removed, perhaps in another tab, which is what the user wanted.
        if (!isNotFound(error)) throw error;
      });
    },
    onSuccess: async () => {
      queryClient.setQueryData<ApplicationList>(
        LIST_KEY,
        (list) => list && { applications: list.applications.filter((other) => other.id !== id) },
      );
      // Waits for it, because the job's page is opened next and must offer to save it again.
      await queryClient.invalidateQueries({ queryKey: JOBS_KEY, refetchType: 'all' });
    },
    onError: (error) => refreshAfterRefusal(queryClient, id, error),
  });
}
