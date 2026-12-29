import { useEffect, useRef, type FocusEvent, type RefObject } from 'react';

/**
 * Keeps the keyboard focus on a card while it changes columns, which removes the card and makes it
 * anew. If the card is gone for good, the board itself gets the focus. Returns handlers for the
 * board. Only controls with an id are remembered.
 */
export function useKeepFocus(board: RefObject<HTMLElement | null>) {
  const last = useRef<Element | null>(null);

  // After every render, because any of them may have removed the card.
  useEffect(() => {
    if (last.current === null || last.current.isConnected) return;
    // The browser gives the focus to the body when the element that had it is removed.
    if (document.activeElement !== document.body) return;
    const { id } = last.current;
    last.current = null;
    (document.getElementById(id) ?? board.current)?.focus();
  });

  const onFocus = ({ target }: FocusEvent) => {
    if (target.id !== '') last.current = target;
  };

  /** Forgets the card once the user has left the board, so that it does not call them back. */
  const onBlur = () => {
    // Later, when it is known where the focus went, and whether the card was only removed.
    setTimeout(() => {
      const hasLeft = !board.current?.contains(document.activeElement);
      if (hasLeft && last.current?.isConnected) last.current = null;
    });
  };

  return { onFocus, onBlur };
}
