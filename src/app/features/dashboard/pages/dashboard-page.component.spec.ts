import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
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
  });

  function configure(auth: typeof AUTH_TRAINING) {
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

    http.expectOne((r) => r.url.includes('/kpis/overview')).flush({});
    http.expectOne((r) => r.url.includes('/kpis/by-business-unit')).flush({ rows: [], total: null });
    http.expectOne((r) => r.url.includes('/employees')).flush(PAGE);
    http.expectOne((r) => r.url.includes('/catalogue/courses')).flush({
      content: [],
      page: 0,
      size: 6,
      totalElements: 0,
      totalPages: 0,
    });
    http.expectOne((r) => r.url.includes('/learning-paths')).flush([]);
    http.expectOne((r) => r.url.includes('/imports/batches')).flush(PAGE);
    await settle(fixture);

    const cmp = fixture.componentInstance;
    expect(
      (cmp as unknown as { greeting: () => string; roleLabel: () => string }).greeting(),
    ).toContain('Ada');
    expect((cmp as unknown as { formatRate: (v: number) => string }).formatRate(50)).toBe('50.00');
    http.verify();
  });

  it('loads team obligations for MANAGER', async () => {
    configure(AUTH_MANAGER);
    const fixture = TestBed.createComponent(DashboardPageComponent);
    await settle(fixture);

    http.expectOne((r) => r.url.includes('/kpis/overview')).flush({});
    http.expectOne((r) => r.url.includes('/compliance/obligations')).flush({
      content: [],
      page: 0,
      size: 8,
      totalElements: 0,
      totalPages: 0,
    });
    http.expectOne((r) => r.url.includes('/catalogue/courses')).flush({
      content: [],
      page: 0,
      size: 6,
      totalElements: 0,
      totalPages: 0,
    });
    http.expectOne((r) => r.url.includes('/learning-paths')).flush([]);
    await settle(fixture);

    const cmp = fixture.componentInstance;
    (
      cmp as unknown as { remindTarget: { set: (v: { id: string; fullName: string } | null) => void } }
    ).remindTarget.set({ id: 'e2', fullName: 'Report' });
    await settle(fixture);
    http.verify();
  });
});