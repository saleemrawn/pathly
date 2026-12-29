import type { ApplicationStatus } from '@pathly/shared';
import { classNames } from '@/shared/utils/classNames';
import { CLOSE_REASON_LABELS, STAGE_LABELS } from '@/shared/utils/statusLabels';

/** Where an application stands: its stage, or how it ended. */
export function StageBadge({ status: { stage, closedAs } }: { status: ApplicationStatus }) {
  return (
    <span
      className={classNames(
        'inline-block rounded-full border px-2 py-0.5 text-xs font-medium sm:px-2.5 sm:text-sm whitespace-nowrap',
        closedAs === null
          ? 'border-transparent bg-accent-soft text-accent'
          : 'border-line bg-canvas text-ink-muted',
      )}
    >
      {closedAs === null ? STAGE_LABELS[stage] : CLOSE_REASON_LABELS[closedAs]}
    </span>
  );
}
