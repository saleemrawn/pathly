import { describeProblem, type Problem } from '@/shared/api/describeProblem';
import { Button } from './Button';
import { Page } from './Page';

const RETRYING: Problem = { title: 'Connecting…', advice: 'Trying to reach Pathly again.' };

interface ConnectionProblemProps {
  /** Null while a retry is running. */
  error: Error | null;
  onRetry: () => void;
}

/** Shown in place of a page whose data could not be fetched. */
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
