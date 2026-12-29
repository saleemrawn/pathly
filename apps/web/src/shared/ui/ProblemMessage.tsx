import { describeProblem } from '@/shared/api/describeProblem';
import { classNames } from '@/shared/utils/classNames';

interface ProblemMessageProps {
  /** Why the last attempt failed, or null when there is nothing to report. */
  error: Error | null;
  className?: string;
}

/** Explains a failed action beside its button. The region is always there, so it is announced. */
export function ProblemMessage({ error, className }: ProblemMessageProps) {
  const problem = error && describeProblem(error);
  return (
    <div role="alert">
      {problem && (
        <p className={classNames('text-danger', className)}>
          <span className="font-semibold">{problem.title}.</span> {problem.advice}
        </p>
      )}
    </div>
  );
}
