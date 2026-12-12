import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { stubHtmlDialog } from '../../catalogue/testing/dialog-polyfills';
import { RemindDialogComponent } from './remind-dialog.component';

async function settle(fixture: { detectChanges: () => void }): Promise<void> {
  for (let i = 0; i < 4; i++) {
    fixture.detectChanges();
    await new Promise((r) => setTimeout(r));
  }
}

describe('RemindDialogComponent', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.setItem('talentflow.locale', 'en');
    stubHtmlDialog();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
  });

  it('sends a reminder and closes', async () => {
    const fixture = TestBed.createComponent(RemindDialogComponent);
    fixture.componentRef.setInput('target', { id: 'e1', fullName: 'Ada' });
    await settle(fixture);

    const cmp = fixture.componentInstance;
    (cmp as unknown as { message: { set: (v: string) => void } }).message.set('Please complete GDPR');
    (cmp as unknown as Record<string, (...a: unknown[]) => unknown>)['send']();
    const req = http.expectOne(
      (r) => r.method === 'POST' && r.url.includes('/employees/e1/remind'),
    );
    expect(req.request.body).toEqual({ message: 'Please complete GDPR' });
    req.flush({ message: 'ok' });
    await settle(fixture);
    http.verify();
  });

  it('handles send errors and cancel', async () => {
    const fixture = TestBed.createComponent(RemindDialogComponent);
    fixture.componentRef.setInput('target', { id: 'e%2F1', fullName: 'Ada' });
    await settle(fixture);

    const cmp = fixture.componentInstance;
    (cmp as unknown as Record<string, (...a: unknown[]) => unknown>)['send']();
    http
      .expectOne((r) => r.url.includes('/employees/e%252F1/remind'))
      .flush('err', { status: 500, statusText: 'Server Error' });
    await settle(fixture);
    expect((cmp as unknown as { sending: () => boolean }).sending()).toBe(false);

    (cmp as unknown as Record<string, (...a: unknown[]) => unknown>)['close']();
    http.verify();
  });
});