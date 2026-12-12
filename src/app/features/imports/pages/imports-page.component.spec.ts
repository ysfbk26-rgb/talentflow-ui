import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { ImportsPageComponent } from './imports-page.component';

const PAGE = { content: [], page: 0, size: 20, totalElements: 0, totalPages: 0 };

type Wide = Record<string, unknown>;

async function settle(fixture: { detectChanges: () => void }): Promise<void> {
  for (let i = 0; i < 3; i++) {
    fixture.detectChanges();
    await new Promise((r) => setTimeout(r, 0));
  }
}

describe('ImportsPageComponent', () => {
  beforeEach(() => {
    localStorage.setItem('talentflow.locale', 'en');
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
  });

  it('loads batches and source types', async () => {
    const fixture = TestBed.createComponent(ImportsPageComponent);
    const http = TestBed.inject(HttpTestingController);
    await settle(fixture);
    http.expectOne((r) => r.url.endsWith('/imports/batches')).flush(PAGE);
    http.expectOne((r) => r.url.endsWith('/imports/source-types')).flush(['CATALOGUE']);
    await settle(fixture);
    http.verify();
  });

  it('uploads a file and navigates to a batch', async () => {
    const fixture = TestBed.createComponent(ImportsPageComponent);
    const http = TestBed.inject(HttpTestingController);
    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigate');
    const cmp = fixture.componentInstance as unknown as Wide;
    await settle(fixture);
    http.expectOne((r) => r.url.endsWith('/imports/batches')).flush(PAGE);
    http.expectOne((r) => r.url.endsWith('/imports/source-types')).flush(['CATALOGUE']);
    await settle(fixture);

    cmp['openUpload']();
    const file = new File(['a,b'], 'data.csv', { type: 'text/csv' });
    cmp['onFileSelected']({ target: { files: [file], value: '' } } as unknown as Event);
    cmp['uploadForm'].patchValue({ sourceType: 'CATALOGUE', periodLabel: 'Q1' });
    cmp['submitUpload']();
    http.expectOne((r) => r.method === 'POST' && r.url.includes('/imports/upload')).flush({
      id: 'b1',
      sourceType: 'CATALOGUE',
      fileName: 'data.csv',
      contentSha256: 'x',
      periodLabel: 'Q1',
      status: 'COMPLETED',
      rowCount: 1,
      importedCount: 1,
      diagnosticCount: 0,
      importedBy: null,
      startedAt: '2026-01-01T00:00:00Z',
      finishedAt: null,
    });
    await settle(fixture);
    http.expectOne((r) => r.url.endsWith('/imports/batches')).flush(PAGE);

    void cmp['openBatch']({ id: 'b1' } as never);
    expect(navigate).toHaveBeenCalledWith(['/imports', 'batches', 'b1']);

    cmp['onSourceFilter']({ target: { value: 'CATALOGUE' } } as Event);
    await settle(fixture);
    http.expectOne((r) => r.url.endsWith('/imports/batches')).flush(PAGE);
    http.verify();
  });
});