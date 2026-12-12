import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ImportBatchPageComponent } from './import-batch-page.component';

const PAGE = { content: [], page: 0, size: 20, totalElements: 0, totalPages: 0 };

const BATCH = {
  id: 'b1',
  sourceType: 'CATALOGUE',
  fileName: 'courses.csv',
  contentSha256: 'abc',
  periodLabel: null,
  status: 'COMPLETED',
  rowCount: 10,
  importedCount: 10,
  diagnosticCount: 2,
  importedBy: 'ada@example.invalid',
  startedAt: '2026-01-01T00:00:00Z',
  finishedAt: '2026-01-01T00:01:00Z',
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

function flushDiagnostics(http: HttpTestingController): void {
  for (const req of http.match((r) => r.url.includes('/diagnostics'))) {
    if (!req.cancelled) {
      req.flush(PAGE);
    }
  }
}

describe('ImportBatchPageComponent', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.setItem('talentflow.locale', 'en');
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
  });

  it('loads batch detail and diagnostics', async () => {
    const fixture = TestBed.createComponent(ImportBatchPageComponent);
    fixture.componentRef.setInput('id', 'b1');
    await settle(fixture);
    const req1 = http.expectOne((r) => r.url.endsWith('/imports/batches/b1'));
    expect(req1.request.method).toBe('GET');
    req1.flush({
      batch: BATCH,
      dispositionCounts: { IMPORTED: 8 },
      diagnosticCodeCounts: { DUPLICATE_SKIPPED: 2 },
    });
    flushDiagnostics(http);
    await settle(fixture);
    expect(() => http.verify()).not.toThrow();
  });

  it('paginates and filters diagnostics', async () => {
    const fixture = TestBed.createComponent(ImportBatchPageComponent);
    fixture.componentRef.setInput('id', 'b1');
    const cmp = fixture.componentInstance;
    await settle(fixture);
    const req1 = http.expectOne((r) => r.url.endsWith('/imports/batches/b1'));
    expect(req1.request.method).toBe('GET');
    req1.flush({
      batch: BATCH,
      dispositionCounts: {},
      diagnosticCodeCounts: {},
    });
    flushDiagnostics(http);
    await settle(fixture);

    call(cmp, 'onDiagQueryChange', { pageIndex: 1, pageSize: 10 });
    await settle(fixture);
    flushDiagnostics(http);

    call(cmp, 'onSeverityChange', { target: { value: 'ERROR' } } as unknown as Event);
    await settle(fixture);
    flushDiagnostics(http);

    fixture.componentRef.setInput('id', 'b2');
    await settle(fixture);
    const req2 = http.expectOne((r) => r.url.endsWith('/imports/batches/b2'));
    expect(req2.request.method).toBe('GET');
    req2.flush({
      batch: { ...BATCH, id: 'b2' },
      dispositionCounts: {},
      diagnosticCodeCounts: {},
    });
    flushDiagnostics(http);
    expect(() => http.verify()).not.toThrow();
  });
});