import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { ToastService } from './toast.service';

describe('ToastService', () => {
  let service: ToastService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(ToastService);
    service.clear();
  });

  it('queues toasts and caps visible items at five', () => {
    for (let i = 1; i <= 6; i++) {
      service.show({ title: 'T' + i, durationMs: 0 });
    }
    const titles = service.toasts().map((t) => t.title);
    expect(titles).toEqual(['T2', 'T3', 'T4', 'T5', 'T6']);
  });

  it('returns the same id for duplicate title and message', () => {
    const a = service.show({ title: 'Saved', message: 'ok', durationMs: 0 });
    const b = service.show({ title: 'Saved', message: 'ok', durationMs: 0 });
    expect(a).toBe(b);
    expect(service.toasts()).toHaveLength(1);
  });

  it('exposes success, info, warning and error helpers', () => {
    service.success('Done');
    service.info('Note');
    service.warning('Careful');
    service.error('Oops');
    const tones = service.toasts().map((t) => t.tone);
    expect(tones).toEqual(['success', 'info', 'warning', 'danger']);
  });

  it('dismisses and clears toasts', () => {
    const id = service.show({ title: 'One', durationMs: 0 });
    service.dismiss(id);
    expect(service.toasts()).toHaveLength(0);
    service.show({ title: 'Two', durationMs: 0 });
    service.clear();
    expect(service.toasts()).toHaveLength(0);
  });

  it('runs an action then removes the toast', () => {
    const run = vi.fn();
    const id = service.show({ title: 'Undo', durationMs: 0, action: { label: 'Undo', run } });
    service.runAction(id);
    expect(run).toHaveBeenCalledOnce();
    expect(service.toasts()).toHaveLength(0);
  });

  it('auto-dismisses after durationMs when using fake timers', () => {
    vi.useFakeTimers();
    try {
      service.show({ title: 'Brief', durationMs: 1000 });
      expect(service.toasts()).toHaveLength(1);
      vi.advanceTimersByTime(1000);
      expect(service.toasts()).toHaveLength(0);
    } finally {
      vi.useRealTimers();
    }
  });
});