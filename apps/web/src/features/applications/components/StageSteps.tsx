import { APPLICATION_STAGES, type ApplicationStage } from '@pathly/shared';
import { classNames } from '@/shared/utils/classNames';
import { STAGE_LABELS } from '@/shared/utils/statusLabels';

interface StageStepsProps {
  current: ApplicationStage;
  onMove: (stage: ApplicationStage) => void;
  isBusy: boolean;
}

/** Every stage in order, each a button that moves the application there. */
export function StageSteps({ current, onMove, isBusy }: StageStepsProps) {
  const move = (stage: ApplicationStage) => {
    if (!isBusy && stage !== current) onMove(stage);
  };

  return (
    <ol className="grid gap-2 sm:grid-cols-3 lg:grid-cols-6">
      {APPLICATION_STAGES.map((stage) => {
        const isCurrent = stage === current;
        return (
          <li key={stage}>
            <button
              type="button"
              aria-current={isCurrent ? 'step' : undefined}
              // Keeps the keyboard focus while busy, which `disabled` would drop.
              aria-disabled={isBusy}
              onClick={() => move(stage)}
              className={classNames(
                'min-h-11 w-full rounded-lg border px-2 py-2 text-sm',
                isCurrent
                  ? 'cursor-default border-accent bg-accent font-semibold text-on-accent'
                  : 'cursor-pointer border-control bg-surface font-medium hover:bg-line/50',
              )}
            >
              {STAGE_LABELS[stage]}
            </button>
          </li>
        );
      })}
    </ol>
  );
}
