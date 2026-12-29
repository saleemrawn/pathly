export const MAIN_ID = 'main';

/** Moves the keyboard focus to the top of the page's content. */
export function focusMain(): void {
  document.getElementById(MAIN_ID)?.focus();
}
