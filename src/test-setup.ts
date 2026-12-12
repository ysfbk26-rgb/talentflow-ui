import { afterEach, vi } from 'vitest';

afterEach(() => {
  vi.useRealTimers();
});

/** jsdom does not implement HTMLDialogElement.showModal, which modal components call while rendering. */
const dialog = HTMLDialogElement.prototype as unknown as {
  showModal(this: HTMLDialogElement): void;
  close(this: HTMLDialogElement): void;
};
dialog.showModal = function showModal(this: HTMLDialogElement) {
  this.open = true;
};
dialog.close = function close(this: HTMLDialogElement) {
  this.open = false;
};
