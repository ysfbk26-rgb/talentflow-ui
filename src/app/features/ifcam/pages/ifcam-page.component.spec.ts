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

type Wide = Record<string, unknown>;

async function settle(fixture: { detectChanges: () => void }): Promise<void> {
  for (let i = 0; i < 3; i++) {
    fixture.detectChanges();
    await new Promise((r) => setTimeout(r, 0));
  }
}

describe('IfcamPageComponent', () => {
  beforeEach(() => {
    localStorage.setItem('talentflow.locale', 'en');
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
  });

  function flushWithRun(http: HttpTestingController): void {
    http
      .expectOne((r) => r.method === 'GET' && r.url.endsWith('/ifcam/sync-runs'))
      .flush({ ...PAGE, content: [RUN] });
    http.expectOne((r) => r.url.endsWith('/movements')).flush([]);
    http.expectOne((r) => r.url.endsWith('/ifcam/sync-runs/run1')).flush({
      run: RUN,
      changesByField: { email: 1 },
      exceptionsByCode: { X: 1 },
      exceptions: [],
      headers: [],
    });
    http.expectOne((r) => r.url.endsWith('/ifcam/sync-runs/run1/changes')).flush({
      content: [],
      page: 0,
      size: 20,
      totalElements: 0,
      totalPages: 0,
    });
  }

  it('loads sync runs, movements, and change lines', async () => {
    const fixture = TestBed.createComponent(IfcamPageComponent);
    const http = TestBed.inject(HttpTestingController);
    await settle(fixture);
    flushWithRun(http);
    await settle(fixture);
    const cmp = fixture.componentInstance as unknown as Wide;
    expect(cmp['tone']('ADDED')).toBe('success');
    expect(cmp['short'](null)).toBe('—');
    expect(cmp['pretty']('{"a":1}')).toContain('a');
    http.verify();
  });

  it('runs sync, applies movements, and downloads csv', async () => {
    const fixture = TestBed.createComponent(IfcamPageComponent);
    const http = TestBed.inject(HttpTestingController);
    const cmp = fixture.componentInstance as unknown as Wide;
    await settle(fixture);
    flushWithRun(http);
    await settle(fixture);

    cmp['onActionFilter']({ target: { value: 'ADDED' } } as Event);
    await settle(fixture);
    http.expectOne((r) => r.url.includes('/changes')).flush({
      content: [],
      page: 0,
      size: 20,
      totalElements: 0,
      totalPages: 0,
    });

    cmp['runSync']();
    http.expectOne((r) => r.method === 'POST' && r.url.endsWith('/ifcam/sync-runs')).flush(RUN);
    await settle(fixture);
    http.expectOne((r) => r.url.endsWith('/ifcam/sync-runs')).flush({ ...PAGE, content: [RUN] });
    http.expectOne((r) => r.url.endsWith('/movements')).flush([]);
    http.expectOne((r) => r.url.endsWith('/ifcam/sync-runs/run1')).flush({
      run: RUN,
      changesByField: {},
      exceptionsByCode: {},
      exceptions: [],
      headers: [],
    });
    http.expectOne((r) => r.url.includes('/changes')).flush({
      content: [],
      page: 0,
      size: 20,
      totalElements: 0,
      totalPages: 0,
    });

    cmp['applyMovements']();
    http
      .expectOne((r) => r.method === 'POST' && r.url.endsWith('/movements/apply'))
      .flush({ applied: 2, alreadyApplied: 0, notDue: 0, failed: 0 });
    await settle(fixture);
    http.expectOne((r) => r.url.endsWith('/movements')).flush([]);

    cmp['download']('directory');
    http
      .expectOne((r) => r.url.endsWith('/ifcam/sync-runs/run1/directory.csv'))
      .flush(new Blob(['csv'], { type: 'text/csv' }));

    cmp['setTab']('movements');
    await settle(fixture);
    cmp['applyMovements']();
    http
      .expectOne((r) => r.method === 'POST' && r.url.endsWith('/movements/apply'))
      .flush({ applied: 0, alreadyApplied: 1, notDue: 2, failed: 1 });
    await settle(fixture);

    cmp['runSync']();
    http
      .expectOne((r) => r.method === 'POST' && r.url.endsWith('/ifcam/sync-runs'))
      .flush({ title: 'Busy', detail: 'Sync running', status: 400 }, { status: 400, statusText: 'Bad Request' });
    http.verify();
  });
});