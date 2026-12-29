import type { Application, ApplicationStatus } from '@pathly/shared';
import { useRef, useState } from 'react';
import { Button, ProblemMessage, StageBadge } from '@/shared/ui';
import { CLOSE_REASON_LABELS, STAGE_LABELS } from '@/shared/utils/statusLabels';
import { useRecoverFocus } from '@/shared/utils/useRecoverFocus';
import type { StatusChange } from '../boardView';
import { useChangeStatus, useRemoveApplication } from '../queries';
import { CloseDialog } from './CloseDialog';
import { RemoveButton } from './RemoveButton';
import { StageSteps } from './StageSteps';

const describeStatus = ({ stage, closedAs }: ApplicationStatus) =>
  closedAs === null
    ? `Stage: ${STAGE_LABELS[stage]}`
    : `Closed: ${CLOSE_REASON_LABELS[closedAs]}. Stage: ${STAGE_LABELS[stage]}`;

/** Shows where an application stands, and lets the user move, close, reopen or remove it. */
export function StatusSection({ application }: { application: Application }) {
  const { stage, closedAs, canRemove } = application;
  const isOpen = closedAs === null;
  const [isClosing, setIsClosing] = useState(false);
  const { mutate, reset, isPending, isSuccess, error } = useChangeStatus(application.id);
  // Kept here, because its button disappears when another tab has moved the application on.
  const removal = useRemoveApplication(application.id);
  const isBusy = isPending || removal.isPending;
  const headingRef = useRef<HTMLHeadingElement>(null);
  // Closing and reopening each take away the button that was used, and so can a refused removal.
  useRecoverFocus(headingRef, `${isOpen} ${canRemove}`);

  // It is closed now, perhaps by another tab. Otherwise the dialog would return after reopening.
  if (isClosing && !isOpen) setIsClosing(false);

  /** An old problem has nothing to do with the next attempt. */
  const forgetProblems = () => {
    reset();
    removal.reset();
  };
  const change = (next: StatusChange) => {
    removal.reset();
    mutate(next);
  };
  const setAsking = (isNowClosing: boolean) => {
    forgetProblems();
    setIsClosing(isNowClosing);
  };

  return (
    <section className="mt-6 rounded-xl border border-line bg-surface p-6">
      <h2 ref={headingRef} tabIndex={-1} className="text-lg font-semibold">
        Stage
      </h2>
      {/* Always there and filled later, because screen readers announce only changes to it. */}
      <p role="status" className="sr-only">
        {isSuccess && describeStatus(application)}
      </p>

      {isOpen ? (
        <>
          <div className="mt-3">
            <StageSteps
              current={stage}
              isBusy={isBusy}
              onMove={(next) => change({ type: 'move', stage: next })}
            />
          </div>
          <div className="mt-5 flex flex-wrap gap-3">
            <Button variant="secondary" isBusy={isBusy} onClick={() => setAsking(true)}>
              Close application
            </Button>
            {canRemove && (
              <RemoveButton
                application={application}
                removal={removal}
                isBusy={isBusy}
                onStart={reset}
              />
            )}
          </div>
        </>
      ) : (
        <>
          <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
            <StageBadge status={application} />
            <span>It was closed in the stage {STAGE_LABELS[stage]}.</span>
          </p>
          <Button
            className="mt-5"
            variant="secondary"
            isBusy={isBusy}
            onClick={() => change({ type: 'reopen' })}
          >
            Reopen
          </Button>
        </>
      )}

      {!isClosing && <ProblemMessage error={error ?? removal.error} className="mt-4" />}
      {isClosing && (
        <CloseDialog
          isBusy={isPending}
          error={error}
          onCancel={() => setAsking(false)}
          onClose={(reason) => change({ type: 'close', reason })}
        />
      )}
    </section>
  );
}
