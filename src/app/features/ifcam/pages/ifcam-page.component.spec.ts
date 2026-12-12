import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import type { SyncRunDto } from '../models/ifcam.models';
import { IfcamPageComponent } from './ifcam-page.component';

const PAGE = { content: [], page: 0, size: 50, totalElements: 0, totalPages: 0 };

const RUN: SyncRunDto = {
  id: 'run1',
  referenceDate: '2026-12-01',
  status: 'COMPLETED',
  baselineSnapshotId: 's1',
  baselineLabel: 'baseline',
  outputSnapshotId: 's2',
  actorEmail: 'ada@example.invalid',
  startedAt: '2026-12-01T00:00:00Z',
  finishedAt: '2026-12-01T00:05:00Z',
  totalRows: 100,
  addedCount: 1,
  removedCount: 0,
  modifiedCount: 2,
  modifiedRecords: 2,
  unchangedCount: 97,
  exceptionCount: 0,
  message: null,
};

async function settle(fixture: { detectChanges: () => void }): Promise<void> {
  for (let i = 0; i < 4; i++) {
    fixture.detectChanges();
    await new Promise((r) => setTimeout(r));
  }
}

function call(cmp: unknown, method: string, ...args: unknown[]): unknown {
  return (cmp as Record<string, (...a: unknown[]) => unknown>)[method](...args);
}

const isGetSyncRunList = (r: { method: string; url: string }) =>
  r.method === 'GET' && /\/ifcam\/sync-runs(\?|$)/.test(r.url);

const isGetChangesList = (r: { method: string; url: string }) =>
  r.method === 'GET' && r.url.includes('/changes');

describe('IfcamPageComponent', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.setItem('talentflow.locale', 'en');
    HTMLDialogElement.prototype.showModal = vi.fn();
    HTMLDialogElement.prototype.close = vi.fn();
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
  });

  async function flushWithRun(fixture: { detectChanges: () => void }): Promise<void> {
    http
      .expectOne((r) => isGetSyncRunList(r))
      .flush({ ...PAGE, content: [RUN] });
    await settle(fixture);
    for (const req of http.match((r) => r.url.endsWith('/movements'))) {
      req.flush([]);
    }
    http
      .expectOne((r) => r.url.includes('/ifcam/sync-runs/run1') && !r.url.includes('/changes'))
      .flush({
        run: RUN,
        changesByField: { email: 1 },
        exceptionsByCode: { X: 1 },
        exceptions: [],
        headers: [],
      });
    http.expectOne((r) => isGetChangesList(r)).flush({
      content: [],
      page: 0,
      size: 20,
      totalElements: 0,
      totalPages: 0,
    });
  }

  it('loads sync runs, movements, and change lines', async () => {
    const fixture = TestBed.createComponent(IfcamPageComponent);
    const cmp = fixture.componentInstance;
    fixture.detectChanges();
    await flushWithRun(fixture);
    await settle(fixture);
    expect(call(cmp, 'tone', 'ADDED')).toBe('success');
    expect(call(cmp, 'short', null)).toBe('—');
    expect(call(cmp, 'pretty', '{"a":1}')).toContain('a');
    http.verify();
  }, 15_000);

  it('runs sync, applies movements, and downloads csv', async () => {
    const fixture = TestBed.createComponent(IfcamPageComponent);
    const cmp = fixture.componentInstance;
    fixture.detectChanges();
    await flushWithRun(fixture);
    await settle(fixture);

    call(cmp, 'onActionFilter', { target: { value: 'ADDED' } } as unknown as Event);
    await settle(fixture);
    const req1 = http.expectOne((r) => isGetChangesList(r));
    expect(req1.request.method).toBe('GET');
    req1.flush({
      content: [],
      page: 0,
      size: 20,
      totalElements: 0,
      totalPages: 0,
    });

    call(cmp, 'runSync');
    const req2 = http.expectOne((r) => r.method === 'POST' && r.url.endsWith('/ifcam/sync-runs'));
    expect(req2.request.method).toBe('POST');
    req2.flush(RUN);
    await settle(fixture);
    await flushWithRun(fixture);

    call(cmp, 'applyMovements');
    const req3 = http.expectOne((r) => r.method === 'POST' && r.url.endsWith('/movements/apply'));
    expect(req3.request.method).toBe('POST');
    req3.flush({ applied: 2, alreadyApplied: 0, notDue: 0, failed: 0 });
    await settle(fixture);
    const req4 = http.expectOne((r) => r.url.endsWith('/movements'));
    expect(req4.request.method).toBe('GET');
    req4.flush([]);
    await flushWithRun(fixture);

    for (const req of http.match(
      (r) => r.url.includes('/ifcam/sync-runs/run1') && !r.url.includes('/changes') && !r.url.includes('.csv'),
    )) {
      if (!req.cancelled) {
        req.flush({
          run: RUN,
          changesByField: { email: 1 },
          exceptionsByCode: { X: 1 },
          exceptions: [],
          headers: [],
        });
      }
    }
    await settle(fixture);
    call(cmp, 'download', 'directory');
    const req5 = http.expectOne((r) => r.url.includes('/ifcam/sync-runs/run1/directory.csv'));
    expect(req5.request.method).toBe('GET');
    req5.flush(new Blob(['csv'], { type: 'text/csv' }));

    call(cmp, 'setTab', 'movements');
    await settle(fixture);
    call(cmp, 'applyMovements');
    const req6 = http.expectOne((r) => r.method === 'POST' && r.url.endsWith('/movements/apply'));
    expect(req6.request.method).toBe('POST');
    req6.flush({ applied: 0, alreadyApplied: 1, notDue: 2, failed: 1 });
    await settle(fixture);
    await flushWithRun(fixture);

    call(cmp, 'runSync');
    const req7 = http.expectOne((r) => r.method === 'POST' && r.url.endsWith('/ifcam/sync-runs'));
    expect(req7.request.method).toBe('POST');
    req7.flush({ title: 'Busy', detail: 'Sync running', status: 400 }, { status: 400, statusText: 'Bad Request' });
    expect(() => http.verify()).not.toThrow();
  }, 15_000);
});