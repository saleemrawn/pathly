import { ProblemText } from './ProblemText';

interface ProblemMessageProps {
  /** Why the last attempt failed, or null when there is nothing to report. */
  error: Error | null;
  className?: string;
}

/** Explains a failed action beside its button. The region is always there, so it is announced. */
export function ProblemMessage({ error, className }: ProblemMessageProps) {
  return <div role="alert">{error && <ProblemText error={error} className={className} />}</div>;
}
