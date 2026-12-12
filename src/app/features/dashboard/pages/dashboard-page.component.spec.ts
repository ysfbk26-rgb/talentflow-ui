import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { KPI_OVERVIEW_FIXTURE } from '../../compliance/utils/kpi-overview.fixture';
import { stubHtmlDialog } from '../../catalogue/testing/dialog-polyfills';
import { DashboardPageComponent } from './dashboard-page.component';

const PAGE = { content: [], page: 0, size: 1, totalElements: 0, totalPages: 0 };

const AUTH_TRAINING = {
  hasRole: (...roles: string[]) => roles.length === 0 || roles.includes('TRAINING'),
  user: () => ({ employee: { id: 'e1', fullName: 'Ada Lovelace' }, email: 'a@b.c' }),
  isAuthenticated: () => true,
  activeRole: () => 'TRAINING',
  displayName: () => 'Ada Lovelace',
};

const AUTH_MANAGER = {
  hasRole: (...roles: string[]) => roles.length === 0 || roles.includes('MANAGER'),
  user: () => ({ employee: { id: 'm1', fullName: 'Manager' }, email: 'm@b.c' }),
  isAuthenticated: () => true,
  activeRole: () => 'MANAGER',
  displayName: () => 'Manager User',
};

async function settle(fixture: { detectChanges: () => void }): Promise<void> {
  for (let i = 0; i < 4; i++) {
    fixture.detectChanges();
    await new Promise((r) => setTimeout(r));
  }
}

describe('DashboardPageComponent', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.setItem('talentflow.locale', 'en');
    stubHtmlDialog();
  });

  function configure(auth: typeof AUTH_TRAINING) {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: auth },
      ],
    });
    http = TestBed.inject(HttpTestingController);
  }

  it('loads org-wide KPI data for TRAINING', async () => {
    configure(AUTH_TRAINING);
    const fixture = TestBed.createComponent(DashboardPageComponent);
    await settle(fixture);
    for (const req of http.match(() => true)) {
      const url = req.request.url;
      if (url.includes('/kpis/overview')) {
        req.flush(KPI_OVERVIEW_FIXTURE);
      } else if (url.includes('/by-business-unit')) {
        req.flush({ rows: [], total: null });
      } else if (url.includes('/learning-paths')) {
        req.flush([]);
      } else if (url.includes('/catalogue/courses')) {
        req.flush({ content: [], page: 0, size: 6, totalElements: 0, totalPages: 0 });
      } else {
        req.flush(PAGE);
      }
    }
    await settle(fixture);

    const cmp = fixture.componentInstance;
    expect(
      (cmp as unknown as { greeting: () => string; roleLabel: () => string }).greeting(),
    ).toContain('Ada');
    expect((cmp as unknown as { formatRate: (v: number) => string }).formatRate(50)).toBe('50.00');
    http.verify();
  }, 20_000);

  it('loads team obligations for MANAGER', async () => {
    configure(AUTH_MANAGER);
    const fixture = TestBed.createComponent(DashboardPageComponent);
    await settle(fixture);
    for (const req of http.match(() => true)) {
      const url = req.request.url;
      if (url.includes('/kpis/overview')) {
        req.flush(KPI_OVERVIEW_FIXTURE);
      } else if (url.includes('/learning-paths')) {
        req.flush([]);
      } else if (url.includes('/catalogue/courses')) {
        req.flush({ content: [], page: 0, size: 6, totalElements: 0, totalPages: 0 });
      } else if (url.includes('/compliance/obligations')) {
        req.flush({ content: [], page: 0, size: 8, totalElements: 0, totalPages: 0 });
      } else {
        req.flush(PAGE);
      }
    }
    await settle(fixture);

    const cmp = fixture.componentInstance;
    (
      cmp as unknown as { remindTarget: { set: (v: { id: string; fullName: string } | null) => void } }
    ).remindTarget.set({ id: 'e2', fullName: 'Report' });
    await settle(fixture);
    expect((cmp as unknown as { remindTarget: () => unknown }).remindTarget()).toEqual({
      id: 'e2',
      fullName: 'Report',
    });
    expect(() => http.verify()).not.toThrow();
  }, 20_000);
});