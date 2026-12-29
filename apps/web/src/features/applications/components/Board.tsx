import type { ApplicationStage, ApplicationSummary, CloseReason } from '@pathly/shared';
import { useRef, useState } from 'react';
import { ProblemText } from '@/shared/ui';
import { CLOSE_REASON_LABELS, STAGE_LABELS } from '@/shared/utils/statusLabels';
import { applyChanges, groupByStage, nameApplication } from '../boardView';
import { useChangeOnBoard, usePendingBoardChanges, type BoardChange } from '../queries';
import { useKeepFocus } from '../useKeepFocus';
import { BoardCard } from './BoardCard';
import { BoardColumn } from './BoardColumn';
import { CloseDialog } from './CloseDialog';

interface Failure extends BoardChange {
  error: Error;
}

const describeSuccess = ({ name, change }: BoardChange) =>
  change.type === 'move'
    ? `${name} moved to ${STAGE_LABELS[change.stage]}.`
    : `${name} closed as ${CLOSE_REASON_LABELS[change.reason]}.`;

const describeFailure = ({ name, change }: BoardChange) =>
  `${name} was not ${change.type === 'move' ? 'moved' : 'closed'}.`;

/** The open applications as cards, in a column for each stage (SPEC.md section 6.1). */
export function Board({ applications }: { applications: readonly ApplicationSummary[] }) {
  const boardRef = useRef<HTMLElement>(null);
  const [closingId, setClosingId] = useState<string | null>(null);
  // The last failure of each application, because several changes can fail one after another.
  const [failures, setFailures] = useState<readonly Failure[]>([]);
  const [announcement, setAnnouncement] = useState('');
  const forgetFailure = (id: string) =>
    setFailures((all) => all.filter((failure) => failure.id !== id));
  const { mutate } = useChangeOnBoard({
    onSuccess: (done) => {
      setAnnouncement(describeSuccess(done));
      forgetFailure(done.id);
      if (done.change.type === 'close') setClosingId(null);
    },
    onError: (error, failed) =>
      setFailures((all) => [...all.filter(({ id }) => id !== failed.id), { ...failed, error }]),
  });
  const pending = usePendingBoardChanges();
  const columns = groupByStage(applyChanges(applications, pending));
  const cards = columns.flatMap((column) => column.applications);
  const focusHandlers = useKeepFocus(boardRef);

  const closing = cards.find(({ id }) => id === closingId);
  // Another tab took it away. Otherwise the dialog would return if it were reopened.
  if (closingId !== null && !closing) setClosingId(null);

  // This one belongs in the dialog, beside its buttons. Any other is shown on the board.
  const closeFailure = failures.find(
    ({ id, change: { type } }) => id === closing?.id && type === 'close',
  );

  const change = (application: ApplicationSummary, next: BoardChange['change']) => {
    // Its old problem has nothing to do with the next attempt, and one whose card is gone can
    // never be tried again.
    setFailures((all) =>
      all.filter(({ id }) => id !== application.id && cards.some((card) => card.id === id)),
    );
    mutate({ id: application.id, name: nameApplication(application), change: next });
  };
  const move = (id: string, stage: ApplicationStage) => {
    const application = cards.find((card) => card.id === id);
    if (application && application.stage !== stage) change(application, { type: 'move', stage });
  };
  const cancelClosing = () => {
    if (closeFailure) forgetFailure(closeFailure.id);
    setClosingId(null);
  };

  return (
    <section
      ref={boardRef}
      aria-label="Board"
      tabIndex={-1}
      {...focusHandlers}
      className="mt-6 rounded-xl"
    >
      {/* Always there and filled later, because screen readers announce only changes to it. */}
      <p role="status" className="sr-only">
        {announcement}
      </p>
      <div role="alert">
        {failures
          .filter((failure) => failure !== closeFailure)
          .map((failure) => (
            <ProblemText
              key={failure.id}
              error={failure.error}
              summary={describeFailure(failure)}
              className="mb-4 wrap-anywhere"
            />
          ))}
      </div>

      {cards.length === 0 ? (
        <p className="text-ink-muted">No open applications.</p>
      ) : (
        <>
          <p className="mb-4 hidden text-sm text-ink-muted md:block">
            Drag a card to another stage, or select it with the Tab key and press Shift with the
            left or right arrow.
          </p>
          {/* The padding keeps focus outlines from being cut off where the columns scroll. */}
          <div className="grid gap-3 md:-m-1 md:grid-cols-[repeat(6,minmax(9rem,1fr))] md:overflow-x-auto md:p-1">
            {columns.map(({ stage, applications: inStage }) => (
              <BoardColumn
                key={stage}
                stage={stage}
                count={inStage.length}
                onDropCard={(id) => move(id, stage)}
              >
                {inStage.map((application) => (
                  <BoardCard
                    key={application.id}
                    application={application}
                    onMove={(next) => move(application.id, next)}
                    onClose={() => setClosingId(application.id)}
                  />
                ))}
              </BoardColumn>
            ))}
          </div>
        </>
      )}

      {closing && (
        <CloseDialog
          isBusy={pending.some(({ id, change: { type } }) => id === closing.id && type === 'close')}
          error={closeFailure?.error ?? null}
          onCancel={cancelClosing}
          onClose={(reason: CloseReason) => change(closing, { type: 'close', reason })}
        />
      )}
    </section>
  );
}
