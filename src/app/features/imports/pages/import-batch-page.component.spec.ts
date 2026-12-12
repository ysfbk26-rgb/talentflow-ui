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

type Wide = Record<string, unknown>;

async function settle(fixture: { detectChanges: () => void }): Promise<void> {
  for (let i = 0; i < 3; i++) {
    fixture.detectChanges();
    await new Promise((r) => setTimeout(r, 0));
  }
}

describe('ImportBatchPageComponent', () => {
  beforeEach(() => {
    localStorage.setItem('talentflow.locale', 'en');
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
  });

  it('loads batch detail and diagnostics', async () => {
    const fixture = TestBed.createComponent(ImportBatchPageComponent);
    fixture.componentRef.setInput('id', 'b1');
    const http = TestBed.inject(HttpTestingController);
    await settle(fixture);
    http.expectOne((r) => r.url.endsWith('/imports/batches/b1')).flush({
      batch: BATCH,
      dispositionCounts: { IMPORTED: 8 },
      diagnosticCodeCounts: { DUPLICATE_SKIPPED: 2 },
    });
    http.expectOne((r) => r.url.includes('/imports/batches/b1/diagnostics')).flush(PAGE);
    await settle(fixture);
    http.verify();
  });

  it('paginates and filters diagnostics', async () => {
    const fixture = TestBed.createComponent(ImportBatchPageComponent);
    fixture.componentRef.setInput('id', 'b1');
    const http = TestBed.inject(HttpTestingController);
    const cmp = fixture.componentInstance as unknown as Wide;
    await settle(fixture);
    http.expectOne((r) => r.url.endsWith('/imports/batches/b1')).flush({
      batch: BATCH,
      dispositionCounts: {},
      diagnosticCodeCounts: {},
    });
    http.expectOne((r) => r.url.includes('/diagnostics')).flush(PAGE);
    await settle(fixture);

    cmp['onDiagQueryChange']({ pageIndex: 1, pageSize: 10 });
    await settle(fixture);
    http.expectOne((r) => r.url.includes('/diagnostics')).flush(PAGE);

    cmp['onSeverityChange']({ target: { value: 'ERROR' } } as Event);
    await settle(fixture);
    http.expectOne((r) => r.url.includes('/diagnostics')).flush(PAGE);

    fixture.componentRef.setInput('id', 'b2');
    await settle(fixture);
    http.expectOne((r) => r.url.endsWith('/imports/batches/b2')).flush({
      batch: { ...BATCH, id: 'b2' },
      dispositionCounts: {},
      diagnosticCodeCounts: {},
    });
    http.expectOne((r) => r.url.includes('/diagnostics')).flush(PAGE);
    http.verify();
  });
});