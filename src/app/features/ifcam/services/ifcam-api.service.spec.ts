import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import type { SyncRunDto } from '../models/ifcam.models';
import { IfcamApiService } from './ifcam-api.service';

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

describe('IfcamApiService', () => {
  let service: IfcamApiService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(IfcamApiService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('starts sync', () => {
    service.runSync().subscribe((r) => expect(r.id).toBe('run1'));
    http.expectOne((r) => r.method === 'POST' && r.url.endsWith('/ifcam/sync-runs')).flush(RUN);
  });

  it('lists runs', () => {
    service.listRuns(0, 50).subscribe();
    const req = http.expectOne((r) => r.url.endsWith('/ifcam/sync-runs') && r.method === 'GET');
    expect(req.request.method).toBe('GET');
    req.flush(PAGE);
  });

  it('gets run detail', () => {
    service.run('run1').subscribe();
    const req = http.expectOne((r) => r.url.endsWith('/ifcam/sync-runs/run1'));
    expect(req.request.method).toBe('GET');
    req.flush({
      run: RUN,
      changesByField: {},
      exceptionsByCode: {},
      exceptions: [],
      headers: [],
    });
  });

  it('lists changes', () => {
    service.changes('run1', { page: 0, size: 20 }).subscribe();
    const req = http.expectOne((r) => r.url.endsWith('/ifcam/sync-runs/run1/changes'));
    expect(req.request.method).toBe('GET');
    req.flush(PAGE);
  });

  it('downloads csv', () => {
    service.download('run1', 'directory').subscribe((blob) => expect(blob.size).toBe(3));
    http
      .expectOne((r) => r.url.endsWith('/ifcam/sync-runs/run1/directory.csv'))
      .flush(new Blob(['csv'], { type: 'text/csv' }));
  });

  it('lists movements', () => {
    service.movements().subscribe((m) => expect(m).toEqual([]));
    http.expectOne((r) => r.url.endsWith('/movements')).flush([]);
  });

  it('applies movements', () => {
    service
      .applyMovements()
      .subscribe((r) => expect(r.applied).toBe(1));
    http.expectOne((r) => r.method === 'POST' && r.url.endsWith('/movements/apply')).flush({
      applied: 1,
      alreadyApplied: 0,
      notDue: 0,
      failed: 0,
    });
  });
});