import { ApiError } from '@/shared/api/client';
import { Button, Page } from '@/shared/ui';

interface Problem {
  title: string;
  advice: string;
}

const RETRYING: Problem = { title: 'Connecting…', advice: 'Trying to reach Pathly again.' };

function describeProblem(error: Error): Problem {
  const code = error instanceof ApiError ? error.code : 'UNEXPECTED';
  switch (code) {
    case 'UNREACHABLE':
      return {
        title: 'Pathly can’t reach its server',
        advice: 'Check that Pathly is still running on this computer, then try again.',
      };
    case 'DATABASE_UNAVAILABLE':
      return {
        title: 'Pathly can’t reach its database',
        advice: 'It may still be starting. Wait a few seconds, then try again.',
      };
    default:
      return {
        title: 'Something went wrong',
        advice: 'Try again. If it keeps happening, restart Pathly.',
      };
  }
}

interface ConnectionProblemProps {
  /** Null while a retry is running. */
  error: Error | null;
  onRetry: () => void;
}

export function ConnectionProblem({ error, onRetry }: ConnectionProblemProps) {
  const isRetrying = error === null;
  const { title, advice } = isRetrying ? RETRYING : describeProblem(error);

  return (
    <>
      <div role="alert">
        <Page title={title}>
          <p className="mt-2 text-ink-muted">{advice}</p>
        </Page>
      </div>
      <Button className="mt-6" isBusy={isRetrying} onClick={onRetry}>
        Try again
      </Button>
    </>
  );
}
