import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { AppModalComponent } from './modal.component';

describe('AppModalComponent', () => {
  beforeEach(() => {
    HTMLDialogElement.prototype.showModal = vi.fn();
    HTMLDialogElement.prototype.close = vi.fn();
    TestBed.configureTestingModule({});
  });

  function create(open = false) {
    const fixture = TestBed.createComponent(AppModalComponent);
    fixture.componentRef.setInput('title', 'Confirm');
    fixture.componentRef.setInput('open', open);
    fixture.detectChanges();
    return fixture;
  }

  it('emits closed when dismissible and requestClose runs', () => {
    const fixture = create(true);
    const closed = vi.fn();
    fixture.componentInstance.closed.subscribe(closed);
    (fixture.componentInstance as unknown as { requestClose(): void }).requestClose();
    expect(closed).toHaveBeenCalledOnce();
  });

  it('prevents cancel and requests close', () => {
    const fixture = create(true);
    const closed = vi.fn();
    fixture.componentInstance.closed.subscribe(closed);
    const event = new Event('cancel', { cancelable: true });
    (fixture.componentInstance as unknown as { onCancel(e: Event): void }).onCancel(event);
    expect(event.defaultPrevented).toBe(true);
    expect(closed).toHaveBeenCalledOnce();
  });

  it('closes on backdrop click when enabled', () => {
    const fixture = create(true);
    const closed = vi.fn();
    fixture.componentInstance.closed.subscribe(closed);
    const dialog = fixture.nativeElement.querySelector('dialog');
    const event = { target: dialog } as unknown as MouseEvent;
    (fixture.componentInstance as unknown as { onDialogClick(e: MouseEvent): void }).onDialogClick(
      event,
    );
    expect(closed).toHaveBeenCalledOnce();
  });

  it('does not close on backdrop click when closeOnBackdrop is false', () => {
    const fixture = create(true);
    fixture.componentRef.setInput('closeOnBackdrop', false);
    fixture.detectChanges();
    const closed = vi.fn();
    fixture.componentInstance.closed.subscribe(closed);
    const dialog = fixture.nativeElement.querySelector('dialog');
    (fixture.componentInstance as unknown as { onDialogClick(e: MouseEvent): void }).onDialogClick({
      target: dialog,
    } as MouseEvent);
    expect(closed).not.toHaveBeenCalled();
  });
});