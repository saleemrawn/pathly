import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterAll, afterEach, beforeAll } from 'vitest';
import { server } from './server';

// jsdom has dialogs but cannot open them. The browser tests cover the real behaviour.
Object.assign(HTMLDialogElement.prototype, {
  showModal(this: HTMLDialogElement) {
    this.open = true;
  },
  close(this: HTMLDialogElement) {
    this.open = false;
  },
});

// jsdom hides popovers but cannot open them. The browser tests cover the real behaviour.
document.addEventListener('click', ({ target }) => {
  const button = target instanceof Element ? target.closest('[popovertarget]') : null;
  const popover = document.getElementById(button?.getAttribute('popovertarget') ?? '');
  if (popover) popover.style.display = 'block';
});
Object.assign(HTMLElement.prototype, {
  hidePopover(this: HTMLElement) {
    this.style.display = '';
    if (!this.contains(document.activeElement)) return;
    document.querySelector<HTMLElement>(`[popovertarget="${this.id}"]`)?.focus();
  },
});

beforeAll(() => {
  server.listen({ onUnhandledFrame: 'error' });
});

afterEach(() => {
  cleanup();
  server.resetHandlers();
});

afterAll(() => {
  server.close();
});
