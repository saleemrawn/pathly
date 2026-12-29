import { APPLICATION_STAGES, type ApplicationStage } from '@pathly/shared';
import { Check, ChevronDown } from 'lucide-react';
import { useId, useRef, type FocusEvent, type KeyboardEventHandler } from 'react';
import { classNames } from '@/shared/utils/classNames';
import { STAGE_LABELS } from '@/shared/utils/statusLabels';

const ITEM =
  'flex min-h-10 w-full cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm hover:bg-line/50';

interface MoveMenuProps {
  /** The id of its button, by which the board finds it again after a move. */
  buttonId: string;
  /** Names the application. */
  name: string;
  current: ApplicationStage;
  onMove: (stage: ApplicationStage) => void;
  onClose: () => void;
  onKeyDown: KeyboardEventHandler;
}

/**
 * A button that opens the list of stages. The list is a native popover, so the browser closes it
 * on Escape or a click elsewhere, and keeps it above everything else.
 */
export function MoveMenu({ buttonId, name, current, onMove, onClose, onKeyDown }: MoveMenuProps) {
  const listId = useId();
  const listRef = useRef<HTMLDivElement>(null);

  /** Hides the list first, which returns the focus to the button. */
  const choose = (action: () => void) => {
    listRef.current?.hidePopover();
    action();
  };

  /** Hides the list when the Tab key leaves it, or it would cover what has the focus next. */
  const hideWhenLeft = ({ currentTarget: list, relatedTarget }: FocusEvent<HTMLDivElement>) => {
    if (relatedTarget === null || list.contains(relatedTarget)) return;
    if (relatedTarget.id !== buttonId) list.hidePopover();
  };

  return (
    <>
      <button
        id={buttonId}
        type="button"
        popoverTarget={listId}
        aria-label={`Move ${name}`}
        onKeyDown={onKeyDown}
        className="relative inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-lg border border-control bg-surface px-2 text-sm font-medium hover:bg-line/50"
      >
        Move
        <ChevronDown className="size-4 shrink-0" aria-hidden="true" />
      </button>
      <div
        ref={listRef}
        id={listId}
        popover="auto"
        role="group"
        onBlur={hideWhenLeft}
        aria-label={`Move ${name} to`}
        className={classNames(
          'm-auto w-56 rounded-xl border border-line bg-surface p-2 text-ink shadow-lg',
          // Beside its button, or in the middle of the screen in a browser that cannot do that.
          'supports-[position-area:bottom]:inset-auto supports-[position-area:bottom]:m-1',
          '[position-area:bottom_span-right] [position-try-fallbacks:flip-block,flip-inline,flip-block_flip-inline]',
        )}
      >
        <ul>
          {APPLICATION_STAGES.map((stage) => (
            <li key={stage}>
              <button
                type="button"
                aria-current={stage === current ? 'true' : undefined}
                onClick={() => choose(() => onMove(stage))}
                className={classNames(ITEM, stage === current && 'font-semibold text-accent')}
              >
                {STAGE_LABELS[stage]}
                {stage === current && <Check className="size-4 shrink-0" aria-hidden="true" />}
              </button>
            </li>
          ))}
        </ul>
        <div className="mt-2 border-t border-line pt-2">
          <button type="button" onClick={() => choose(onClose)} className={ITEM}>
            Close application…
          </button>
        </div>
      </div>
    </>
  );
}
