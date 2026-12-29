import type { ReactNode } from 'react';
import { focusMain } from '@/shared/utils/focusMain';
import { ConnectionProblem } from './ConnectionProblem';
import { Loading } from './Loading';
import { useWorkspace } from './useWorkspace';

/** Shows its pages once the server and database answer, and explains the problem if they don't. */
export function WorkspaceGate({ children }: { children: ReactNode }) {
  const { data, error, errorUpdateCount, refetch } = useWorkspace();

  if (data !== undefined) return children;

  // `error` is cleared while a retry runs. The problem stays on screen, so the button keeps focus.
  const hasFailed = errorUpdateCount > 0;
  if (!hasFailed) return <Loading />;

  const retry = async () => {
    const { isSuccess } = await refetch();
    // The button is about to disappear and would take the keyboard focus with it.
    if (isSuccess) focusMain();
  };
  return <ConnectionProblem error={error} onRetry={() => void retry()} />;
}
