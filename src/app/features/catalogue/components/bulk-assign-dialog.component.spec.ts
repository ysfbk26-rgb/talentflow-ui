import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { stubHtmlDialog } from '../testing/dialog-polyfills';
import { BulkAssignDialogComponent } from './bulk-assign-dialog.component';

const PAGE = { content: [], page: 0, size: 20, totalElements: 0, totalPages: 0 };

async function settle(fixture: { detectChanges: () => void }): Promise<void> {
  for (let i = 0; i < 4; i++) {
    fixture.detectChanges();
    await new Promise((r) => setTimeout(r));
  }
}

describe('BulkAssignDialogComponent', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.resetTestingModule();
    localStorage.setItem('talentflow.locale', 'en');
    stubHtmlDialog();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
  });

  async function flushOpenLoads(): Promise<void> {
    http.expectOne((r) => r.url.includes('/catalogue/courses')).flush({
      content: [{ id: 'c1', courseCode: 'C001', title: 'Ethics' }],
      page: 0,
      size: 50,
      totalElements: 1,
      totalPages: 1,
    });
    http.expectOne((r) => r.url.includes('/business-units')).flush([{ id: 'bu1', name: 'BU' }]);
    http.expectOne((r) => r.url.includes('/employees')).flush({
      content: [{ id: 'e1', fullName: 'Ada', businessUnit: { name: 'BU' } }],
      page: 0,
      size: 200,
      totalElements: 1,
      totalPages: 1,
    });
  }

  it('bulk assigns selected employees', async () => {
    const fixture = TestBed.createComponent(BulkAssignDialogComponent);
    fixture.componentRef.setInput('open', true);
    fixture.componentRef.setInput('initialCourseId', 'c1');
    await settle(fixture);
    await flushOpenLoads();
    await settle(fixture);

    const cmp = fixture.componentInstance;
    const call = (method: string, ...args: unknown[]) =>
      (cmp as unknown as Record<string, (...a: unknown[]) => unknown>)[method](...args);

    (cmp as unknown as { dueDate: { set: (v: string) => void } }).dueDate.set('2026-12-31');
    call('toggle', 'e1', 'Ada');
    call('selectAllShown');
    expect(call('valid')).toBe(true);
    call('save');
    http
      .expectOne((r) => r.method === 'POST' && r.url.includes('/assignments/bulk'))
      .flush({
        courseId: 'c1',
        courseCode: 'C001',
        created: 1,
        skippedDuplicates: 0,
        requested: 1,
        skippedNotFound: 0,
        dueDate: '2026-12-31',
      });
    await settle(fixture);
    http.verify();
  }, 20_000);

  it('handles bulk assign errors', async () => {
    const fixture = TestBed.createComponent(BulkAssignDialogComponent);
    fixture.componentRef.setInput('open', true);
    await settle(fixture);
    await flushOpenLoads();
    await settle(fixture);

    const cmp = fixture.componentInstance;
    (cmp as unknown as { courseId: { set: (v: string) => void } }).courseId.set('c1');
    (cmp as unknown as { dueDate: { set: (v: string) => void } }).dueDate.set('2026-12-31');
    (cmp as unknown as Record<string, (...a: unknown[]) => unknown>)['toggle']('e1', 'Ada');
    (cmp as unknown as Record<string, (...a: unknown[]) => unknown>)['save']();
    http
      .expectOne((r) => r.method === 'POST' && r.url.includes('/assignments/bulk'))
      .flush('err', { status: 500, statusText: 'Server Error' });
    await settle(fixture);
    expect((cmp as unknown as { saving: () => boolean }).saving()).toBe(false);
    http.verify();
  });

  it('does not load data while closed', async () => {
    const fixture = TestBed.createComponent(BulkAssignDialogComponent);
    fixture.componentRef.setInput('open', false);
    await settle(fixture);
    expect(http.match((r) => r.url.includes('/catalogue/courses'))).toHaveLength(0);
    expect(() => http.verify()).not.toThrow();
  });
});