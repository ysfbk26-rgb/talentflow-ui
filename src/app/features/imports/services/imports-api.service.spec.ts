import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import type { ImportBatchSummary } from '../models/import.models';
import { ImportsApiService } from './imports-api.service';

const PAGE = { content: [], page: 0, size: 20, totalElements: 0, totalPages: 0 };

const BATCH: ImportBatchSummary = {
  id: 'b1',
  sourceType: 'CATALOGUE',
  fileName: 'courses.csv',
  contentSha256: 'abc',
  periodLabel: null,
  status: 'COMPLETED',
  rowCount: 10,
  importedCount: 10,
  diagnosticCount: 0,
  importedBy: 'ada@example.invalid',
  startedAt: '2026-01-01T00:00:00Z',
  finishedAt: '2026-01-01T00:01:00Z',
};

describe('ImportsApiService', () => {
  let service: ImportsApiService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ImportsApiService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('lists source types', () => {
    service.sourceTypes().subscribe((t) => expect(t).toEqual(['CATALOGUE']));
    http.expectOne((r) => r.url.endsWith('/imports/source-types')).flush(['CATALOGUE']);
  });

  it('uploads a file', () => {
    const file = new File(['a,b'], 'data.csv', { type: 'text/csv' });
    service.upload('CATALOGUE', file, 'Q1').subscribe((b) => expect(b.fileName).toBe('courses.csv'));
    const req = http.expectOne((r) => r.method === 'POST' && r.url.includes('/imports/upload'));
    expect(req.request.params.get('sourceType')).toBe('CATALOGUE');
    expect(req.request.params.get('periodLabel')).toBe('Q1');
    req.flush(BATCH);
  });

  it('lists batches', () => {
    service.batches({ page: 0, size: 20 }).subscribe();
    const req = http.expectOne((r) => r.url.endsWith('/imports/batches'));
    expect(req.request.method).toBe('GET');
    req.flush(PAGE);
  });

  it('gets batch detail', () => {
    service.batch('b1').subscribe();
    const req = http.expectOne((r) => r.url.endsWith('/imports/batches/b1'));
    expect(req.request.method).toBe('GET');
    req.flush({
      batch: BATCH,
      dispositionCounts: {},
      diagnosticCodeCounts: {},
    });
  });

  it('lists diagnostics', () => {
    service.diagnostics('b1', { page: 0, size: 20 }).subscribe();
    const req = http.expectOne((r) => r.url.includes('/imports/batches/b1/diagnostics'));
    expect(req.request.method).toBe('GET');
    req.flush(PAGE);
  });
});