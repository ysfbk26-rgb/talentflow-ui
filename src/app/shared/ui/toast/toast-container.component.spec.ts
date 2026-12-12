import { TestBed } from '@angular/core/testing';
import { AppToastContainerComponent } from './toast-container.component';
import { ToastService } from './toast.service';

describe('AppToastContainerComponent', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({});
    TestBed.inject(ToastService).clear();
  });

  it('binds the notifications region label from i18n', () => {
    const fixture = TestBed.createComponent(AppToastContainerComponent);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.getAttribute('aria-label')).toBeTruthy();
    expect(host.getAttribute('role')).toBe('region');
  });
});