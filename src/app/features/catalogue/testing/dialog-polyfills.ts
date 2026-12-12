import { vi } from 'vitest';

/** jsdom does not implement `<dialog>.showModal()`. */
export function stubHtmlDialog(): void {
  HTMLDialogElement.prototype.showModal = vi.fn();
  HTMLDialogElement.prototype.close = vi.fn();
}