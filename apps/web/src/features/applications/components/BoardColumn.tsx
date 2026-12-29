import { dropTargetForElements } from '@atlaskit/pragmatic-drag-and-drop/element/adapter';
import type { ApplicationStage } from '@pathly/shared';
import { useEffect, useEffectEvent, useId, useRef, useState, type ReactNode } from 'react';
import { classNames } from '@/shared/utils/classNames';
import { STAGE_LABELS } from '@/shared/utils/statusLabels';
import { canDropIn, readDragData } from '../dragData';

interface BoardColumnProps {
  stage: ApplicationStage;
  count: number;
  /** Called with the id of a card from another column that was dropped here. */
  onDropCard: (id: string) => void;
  /** The cards. */
  children: ReactNode;
}

/** One stage of the board, which takes cards dragged from the others. */
export function BoardColumn({ stage, count, onDropCard, children }: BoardColumnProps) {
  const headingId = useId();
  const columnRef = useRef<HTMLElement>(null);
  const [isOver, setIsOver] = useState(false);
  // Keeps the column registered while the board renders again in the middle of a drag.
  const dropCard = useEffectEvent(onDropCard);

  useEffect(() => {
    if (columnRef.current === null) return;
    return dropTargetForElements({
      element: columnRef.current,
      canDrop: ({ source }) => canDropIn(stage, source.data),
      onDragEnter: () => setIsOver(true),
      onDragLeave: () => setIsOver(false),
      onDrop: ({ source }) => {
        setIsOver(false);
        const card = readDragData(source.data);
        if (card) dropCard(card.id);
      },
    });
  }, [stage]);

  return (
    <section
      ref={columnRef}
      aria-labelledby={headingId}
      className={classNames(
        'rounded-xl border p-2 md:min-h-64',
        isOver ? 'border-accent bg-accent-soft' : 'border-line bg-line/30',
      )}
    >
      <h2 id={headingId} className="px-1 py-1 text-sm font-semibold">
        {STAGE_LABELS[stage]} <span className="font-normal text-ink-muted">({count})</span>
      </h2>
      {count > 0 && <ul className="mt-1 grid gap-2">{children}</ul>}
    </section>
  );
}
