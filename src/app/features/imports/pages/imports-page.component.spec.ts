import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { ImportsPageComponent } from './imports-page.component';

const PAGE = { content: [], page: 0, size: 20, totalElements: 0, totalPages: 0 };

async function settle(fixture: { detectChanges: () => void }): Promise<void> {
  for (let i = 0; i < 4; i++) {
    fixture.detectChanges();
    await new Promise((r) => setTimeout(r));
  }
}

function call(cmp: unknown, method: string, ...args: unknown[]): unknown {
  return (cmp as Record<string, (...a: unknown[]) => unknown>)[method](...args);
}

function field(cmp: unknown, name: string): Record<string, unknown> {
  return (cmp as Record<string, unknown>)[name] as Record<string, unknown>;
}

const isGetBatchList = (r: { method: string; url: string }) =>
  r.method === 'GET' && /\/imports\/batches(\?|$)/.test(r.url);

describe('ImportsPageComponent', () => {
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

  async function createAndFlushInitial() {
    const fixture = TestBed.createComponent(ImportsPageComponent);
    await settle(fixture);
    http.expectOne((r) => isGetBatchList(r)).flush(PAGE);
    http.expectOne((r) => r.url.endsWith('/imports/source-types')).flush(['CATALOGUE']);
    await settle(fixture);
    return { fixture, cmp: fixture.componentInstance };
  }

  it('loads batches and source types', async () => {
    const { cmp } = await createAndFlushInitial();
    expect(cmp).toBeInstanceOf(ImportsPageComponent);
    expect(() => http.verify()).not.toThrow();
  });

  it('uploads a file and navigates to a batch', async () => {
    const { fixture, cmp } = await createAndFlushInitial();
    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigate');

    call(cmp, 'openUpload');
    const file = new File(['a,b'], 'data.csv', { type: 'text/csv' });
    call(cmp, 'onFileSelected', {
      target: {
        files: { length: 1, 0: file, item: (index: number) => (index === 0 ? file : null) },
        value: '',
      },
    } as unknown as Event);
    (field(cmp, 'uploadForm') as { patchValue: (v: unknown) => void }).patchValue({
      sourceType: 'CATALOGUE',
      periodLabel: 'Q1',
    });
    call(cmp, 'submitUpload');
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
    http.expectOne((r) => isGetBatchList(r)).flush(PAGE);

    call(cmp, 'openBatch', { id: 'b1' });
    expect(navigate).toHaveBeenCalledWith(['/imports', 'batches', 'b1']);

    call(cmp, 'onSourceFilter', { target: { value: 'CATALOGUE' } } as unknown as Event);
    await settle(fixture);
    http.expectOne((r) => isGetBatchList(r)).flush(PAGE);
    http.verify();
  });
});