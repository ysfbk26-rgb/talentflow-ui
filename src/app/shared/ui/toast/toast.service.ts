import { isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, inject, signal } from '@angular/core';

export type ToastTone = 'success' | 'info' | 'warning' | 'danger';

/** A single inline action on a toast, such as Undo. The toast closes after it runs. */
export interface ToastAction {
  readonly label: string;
  readonly run: () => void;
}

export interface Toast {
  readonly id: number;
  readonly tone: ToastTone;
  readonly title: string;
  readonly message?: string;
  readonly action?: ToastAction;
}

export interface ToastOptions {
  readonly title: string;
  readonly message?: string;
  readonly tone?: ToastTone;
  readonly action?: ToastAction;
  /** 0 keeps the toast until dismissed. Default 5000 ms (8000 ms for errors). */
  readonly durationMs?: number;
}

const MAX_VISIBLE = 5;

/** App-wide toast queue. Render <app-toast-container /> once (in App). */
@Injectable({ providedIn: 'root' })
export class ToastService {
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly queue = signal<readonly Toast[]>([]);
  private nextId = 1;

  readonly toasts = this.queue.asReadonly();

  show(options: ToastOptions): number {
    const tone = options.tone ?? 'info';
    const duplicate = this.queue().find(
      (t) => t.title === options.title && t.message === options.message,
    );
    if (duplicate) return duplicate.id;
    const toast: Toast = {
      id: this.nextId++,
      tone,
      title: options.title,
      message: options.message,
      action: options.action,
    };
    this.queue.update((list) => [...list, toast].slice(-MAX_VISIBLE));
    const duration = options.durationMs ?? (tone === 'danger' ? 8000 : 5000);
    if (this.isBrowser && duration > 0) {
      setTimeout(() => this.dismiss(toast.id), duration);
    }
    return toast.id;
  }

  success(title: string, message?: string): number {
    return this.show({ title, message, tone: 'success' });
  }

  info(title: string, message?: string): number {
    return this.show({ title, message, tone: 'info' });
  }

  warning(title: string, message?: string): number {
    return this.show({ title, message, tone: 'warning' });
  }

  error(title: string, message?: string): number {
    return this.show({ title, message, tone: 'danger' });
  }

  /** Runs a toast's action once, then closes the toast. */
  runAction(id: number): void {
    const toast = this.queue().find((t) => t.id === id);
    this.dismiss(id);
    toast?.action?.run();
  }

  dismiss(id: number): void {
    this.queue.update((list) => list.filter((t) => t.id !== id));
  }

  clear(): void {
    this.queue.set([]);
  }
}
