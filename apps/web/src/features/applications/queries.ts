import {
  applicationListSchema,
  applicationSchema,
  type Application,
  type ApplicationList,
  type CloseInput,
  type MoveInput,
} from '@pathly/shared';
import {
  useMutation,
  useMutationState,
  useQuery,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query';
import { ApiError, getJson, isNotFound, sendDelete, sendJson } from '@/shared/api/client';
import { APPLICATIONS_KEY, JOBS_KEY } from '@/shared/api/queryKeys';
import { focusMain } from '@/shared/utils/focusMain';
import type { PendingChange, StatusChange } from './boardView';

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

/** Shows the server's answer everywhere at once, then refreshes whatever else it affects. */
async function rememberChange(queryClient: QueryClient, application: Application): Promise<void> {
  const { id, stage, closedAs, changedAt } = application;
  const detailKey = applicationKey(id);
  // An answer still on its way was asked for before the change, and would undo it here.
  await Promise.all([
    queryClient.cancelQueries({ queryKey: detailKey }),
    queryClient.cancelQueries({ queryKey: LIST_KEY }),
  ]);
  queryClient.setQueryData(detailKey, application);
  queryClient.setQueryData<ApplicationList>(
    LIST_KEY,
    (list) =>
      list && {
        applications: list.applications.map((other) =>
          other.id === id ? { ...other, stage, closedAs, changedAt } : other,
        ),
      },
  );
  void queryClient.invalidateQueries({ queryKey: LIST_KEY, refetchType: 'all' });
  void queryClient.invalidateQueries({ queryKey: JOBS_KEY, refetchType: 'all' });
}

/** Changes are sent one after another, so one made later is never overtaken by an earlier one. */
const CHANGE_SCOPE = { id: 'applicationChanges' } as const;

/** Moves, closes or reopens an application. */
export function useChangeStatus(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    scope: CHANGE_SCOPE,
    mutationFn: (change: StatusChange) => sendChange(id, change),
    onSuccess: (application) => rememberChange(queryClient, application),
    onError: (error) => refreshAfterRefusal(queryClient, id, error),
  });
}

/** A change made on the board, to any of its applications. */
export interface BoardChange {
  id: string;
  /** Says which application a message is about. */
  name: string;
  change: Exclude<StatusChange, { type: 'reopen' }>;
}

interface BoardChangeOptions {
  onSuccess: (change: BoardChange) => void;
  onError: (error: Error, change: BoardChange) => void;
}

const BOARD_CHANGE_KEY = [...APPLICATIONS_KEY, 'boardChange'] as const;

/**
 * Moves or closes any application on the board. One for the whole board, because a card is made
 * anew in each column.
 */
export function useChangeOnBoard({ onSuccess, onError }: BoardChangeOptions) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: BOARD_CHANGE_KEY,
    scope: CHANGE_SCOPE,
    mutationFn: ({ id, change }: BoardChange) => sendChange(id, change),
    onSuccess: async (application, change) => {
      await rememberChange(queryClient, application);
      onSuccess(change);
    },
    onError: (error, change) => {
      onError(error, change);
      // Another tab may have caused the refusal, so shows how things stand now.
      void queryClient.invalidateQueries({ queryKey: APPLICATIONS_KEY });
    },
  });
}

/** The board's changes that the server has not answered yet, the oldest first. */
export function usePendingBoardChanges(): PendingChange[] {
  return useMutationState({
    filters: { mutationKey: BOARD_CHANGE_KEY, status: 'pending' },
    select: ({ state }) => {
      const { id, change } = state.variables as BoardChange;
      return { id, change, submittedAt: state.submittedAt };
    },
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
