import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import type { CourseDto } from '../models/catalogue.models';
import { stubHtmlDialog } from '../testing/dialog-polyfills';
import { CataloguePageComponent } from './catalogue-page.component';

const PAGE = { content: [], page: 0, size: 20, totalElements: 0, totalPages: 0 };

const COURSE: CourseDto = {
  id: 'c1',
  courseCode: 'C001',
  provider: 'IFCAM',
  providerName: 'IFCAM',
  providerContentId: null,
  title: 'Ethics',
  description: null,
  category: 'Core',
  durationHours: 2,
  costEur: null,
  paid: false,
  active: true,
  externalUrl: 'https://example.invalid/c',
  urlProvenance: null,
};

const AUTH_STUB = {
  hasRole: (...roles: string[]) => roles.length === 0 || roles.includes('TRAINING'),
  user: () => ({ employee: { id: 'e1', fullName: 'Ada' }, email: 'a@b.c' }),
  isAuthenticated: () => true,
  activeRole: () => 'TRAINING',
};

async function settle(fixture: { detectChanges: () => void }): Promise<void> {
  for (let i = 0; i < 4; i++) {
    fixture.detectChanges();
    await new Promise((r) => setTimeout(r));
  }
}

describe('CataloguePageComponent', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.resetTestingModule();
    localStorage.setItem('talentflow.locale', 'en');
    stubHtmlDialog();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: AUTH_STUB },
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  async function createAndFlush(): Promise<{
    fixture: ReturnType<typeof TestBed.createComponent<CataloguePageComponent>>;
    cmp: CataloguePageComponent;
  }> {
    const fixture = TestBed.createComponent(CataloguePageComponent);
    await settle(fixture);
    flushPending(http);
    await settle(fixture);
    return { fixture, cmp: fixture.componentInstance };
  }

  function flushPending(ctrl: HttpTestingController): void {
    for (const req of ctrl.match(() => true)) {
      if (req.cancelled) {
        continue;
      }
      const url = req.request.url;
      try {
        if (url.includes('/learning-paths')) {
          req.flush([]);
        } else {
          req.flush(PAGE);
        }
      } catch {
        // A newer rxResource tick may cancel an in-flight duplicate.
      }
    }
  }

  it('loads courses and learning paths', async () => {
    const { fixture } = await createAndFlush();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Catalogue');
    http.verify();
  }, 20_000);

  it('updates filters and dialog flows', async () => {
    const { fixture, cmp } = await createAndFlush();
    const call = (method: string, ...args: unknown[]) =>
      (cmp as unknown as Record<string, (...a: unknown[]) => unknown>)[method](...args);

    call('onQueryChange', { pageIndex: 1, pageSize: 10, search: 'eth' });
    await settle(fixture);
    http.expectOne((r) => r.url.includes('/catalogue/courses')).flush(PAGE);
    await settle(fixture);

    call('onProviderChange', { target: { value: 'IFCAM' } } as unknown as Event);
    call('onPaidChange', { target: { value: 'false' } } as unknown as Event);
    await settle(fixture);
    http.expectOne((r) => r.url.includes('/catalogue/courses')).flush(PAGE);
    await settle(fixture);

    call('openCreate');
    call('openEdit', COURSE);
    call('onSaved');
    await settle(fixture);
    http.expectOne((r) => r.url.includes('/catalogue/courses')).flush(PAGE);
    await settle(fixture);

    call('openBulk', COURSE);
    await settle(fixture);
    for (const req of http.match(() => true)) {
      const url = req.request.url;
      if (url.includes('/catalogue/courses')) {
        req.flush({ content: [COURSE], page: 0, size: 50, totalElements: 1, totalPages: 1 });
      } else if (url.includes('/business-units')) {
        req.flush([]);
      } else if (url.includes('/employees')) {
        req.flush(PAGE);
      } else if (url.includes('/learning-paths')) {
        req.flush([]);
      } else {
        req.flush(PAGE);
      }
    }
    await settle(fixture);
    call('onMenuAction', 'edit', COURSE);
    call('onMenuAction', 'assign', COURSE);
    call('onMenuAction', 'retire', COURSE);
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);
    call('onMenuAction', 'open', COURSE);
    expect(openSpy).toHaveBeenCalled();

    call('retire', COURSE);
    http
      .expectOne((r) => r.method === 'POST' && r.url.includes('/deactivate'))
      .flush({ ...COURSE, active: false });
    await settle(fixture);

    call('onMenuAction', 'reactivate', { ...COURSE, active: false });
    http
      .expectOne((r) => r.method === 'POST' && r.url.includes('/activate'))
      .flush({ ...COURSE, active: true });
    await settle(fixture);

    call('enrol', COURSE);
    for (const req of http.match((r) => r.url.includes('/enrol'))) {
      if (!req.cancelled) req.flush({});
    }
    await settle(fixture);

    call('enrol', { ...COURSE, id: 'c-err' });
    for (const req of http.match((r) => r.url.includes('/enrol'))) {
      if (!req.cancelled) req.flush('err', { status: 500, statusText: 'x' });
    }
    await settle(fixture);

    expect(call('isInactive', COURSE)).toBe(false);
    flushPending(http);
    http.verify();
  }, 30_000);
});