import { describeProblem } from '@/shared/api/describeProblem';
import { classNames } from '@/shared/utils/classNames';

interface ProblemTextProps {
  error: Error;
  /** What failed, where the text's place on the page does not make that clear. */
  summary?: string;
  className?: string;
}

/** Explains why something failed, and what to do about it. */
export function ProblemText({ error, summary, className }: ProblemTextProps) {
  const { title, advice } = describeProblem(error);
  return (
    <p className={classNames('text-danger', className)}>
      {summary} <span className="font-semibold">{title}.</span> {advice}
    </p>
  );
}
