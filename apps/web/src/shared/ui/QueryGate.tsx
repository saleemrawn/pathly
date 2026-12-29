import type { UseQueryResult } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { isNotFound } from '@/shared/api/client';
import { focusMain } from '@/shared/utils/focusMain';
import { ConnectionProblem } from './ConnectionProblem';
import { Loading } from './Loading';

interface QueryGateProps<Data> {
  query: UseQueryResult<Data>;
  /** Shown when the server says there is no such thing. */
  notFound?: ReactNode;
  children: (data: Data) => ReactNode;
}

/** Shows its contents once the data has arrived, and explains the problem if it doesn't. */
export function QueryGate<Data>({ query, notFound, children }: QueryGateProps<Data>) {
  const { data, error, errorUpdateCount, refetch } = query;

  // Checked before the data: a job deleted in another tab is still remembered in this one.
  if (isNotFound(error) && notFound !== undefined) return notFound;
  if (data !== undefined) return children(data);

  // `error` is cleared while a retry runs. The problem stays on screen, so the button keeps focus.
  const hasFailed = errorUpdateCount > 0;
  if (!hasFailed) return <Loading />;

  const retry = async () => {
    const { isSuccess, error: newError } = await refetch();
    // The button is about to disappear and would take the keyboard focus with it.
    if (isSuccess || isNotFound(newError)) focusMain();
  };
  return <ConnectionProblem error={error} onRetry={() => void retry()} />;
}
