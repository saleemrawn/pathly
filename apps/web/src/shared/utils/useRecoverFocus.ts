import { useEffect, useRef, type RefObject } from 'react';

/**
 * Moves the keyboard focus to `target` when a change of `value` took away the control that had it,
 * such as a "Close" button that disappears once it has done its work.
 */
export function useRecoverFocus(target: RefObject<HTMLElement | null>, value: unknown): void {
  const previous = useRef(value);

  useEffect(() => {
    if (Object.is(previous.current, value)) return;
    previous.current = value;
    // The browser gives the focus to the body when the element that had it is removed.
    if (document.activeElement === document.body) target.current?.focus();
  }, [target, value]);
}
