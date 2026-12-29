import { Link } from 'react-router';
import { classNames } from '@/shared/utils/classNames';

interface Choice {
  to: string;
  label: string;
  isCurrent: boolean;
}

interface ChoiceLinksProps {
  /** Names the group for screen readers. */
  label: string;
  choices: readonly Choice[];
  className?: string;
}

/** Links that each show the same page in another way. */
export function ChoiceLinks({ label, choices, className }: ChoiceLinksProps) {
  return (
    <nav aria-label={label} className={className}>
      <ul className="flex flex-wrap gap-2">
        {choices.map(({ to, label: choiceLabel, isCurrent }) => (
          <li key={to}>
            <Link
              to={to}
              // Back should leave the page, not step through the choices that were tried.
              replace
              aria-current={isCurrent ? 'true' : undefined}
              className={classNames(
                'inline-block rounded-lg border px-3 py-1.5 text-sm',
                isCurrent
                  ? 'border-accent bg-accent-soft font-semibold text-accent'
                  : 'border-control bg-surface font-medium hover:bg-line/50',
              )}
            >
              {choiceLabel}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
