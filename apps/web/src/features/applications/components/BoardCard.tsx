import { draggable } from '@atlaskit/pragmatic-drag-and-drop/element/adapter';
import type { ApplicationStage, ApplicationSummary } from '@pathly/shared';
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Link } from 'react-router';
import { classNames } from '@/shared/utils/classNames';
import { formatDaysAgo, toLocalDate } from '@/shared/utils/dates';
import { nameApplication, nextStage } from '../boardView';
import { toDragData } from '../dragData';
import { MoveMenu } from './MoveMenu';

/** Which way each key moves a card, together with Shift. */
const STEPS: Readonly<Record<string, 1 | -1>> = Object.freeze({ ArrowRight: 1, ArrowLeft: -1 });

interface BoardCardProps {
  application: ApplicationSummary;
  onMove: (stage: ApplicationStage) => void;
  onClose: () => void;
}

/** An application on the board. It can be dragged, or moved with Shift and an arrow key. */
export function BoardCard({ application, onMove, onClose }: BoardCardProps) {
  const { id, job, stage, changedAt } = application;
  const cardRef = useRef<HTMLLIElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    if (cardRef.current === null) return;
    return draggable({
      element: cardRef.current,
      getInitialData: () => toDragData({ id, stage }),
      onDragStart: () => setIsDragging(true),
      onDrop: () => setIsDragging(false),
    });
  }, [id, stage]);

  const moveByKey = (event: KeyboardEvent) => {
    const step = STEPS[event.key];
    if (step === undefined || !event.shiftKey) return;
    if (event.ctrlKey || event.altKey || event.metaKey) return;
    event.preventDefault(); // Shift and an arrow would also select text.
    // Holding the keys down would run through every stage and record each one.
    if (event.repeat) return;
    const next = nextStage(stage, step);
    if (next !== null) onMove(next);
  };

  return (
    <li
      ref={cardRef}
      className={classNames(
        'relative rounded-lg border border-line bg-surface p-3 md:cursor-grab',
        isDragging && 'opacity-50',
      )}
    >
      <Link
        id={`open-${id}`}
        to={`/applications/${id}`}
        // Otherwise the browser would drag the link's address instead of the card.
        draggable={false}
        aria-keyshortcuts="Shift+ArrowRight Shift+ArrowLeft"
        onKeyDown={moveByKey}
        className="font-semibold wrap-anywhere after:absolute after:inset-0"
      >
        {job.title}
      </Link>
      <p className="mt-0.5 text-sm wrap-anywhere">{job.company}</p>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm text-ink-muted">
          {formatDaysAgo(toLocalDate(new Date(changedAt)))}
        </span>
        <MoveMenu
          buttonId={`move-${id}`}
          name={nameApplication(application)}
          current={stage}
          onMove={onMove}
          onClose={onClose}
          onKeyDown={moveByKey}
        />
      </div>
    </li>
  );
}
