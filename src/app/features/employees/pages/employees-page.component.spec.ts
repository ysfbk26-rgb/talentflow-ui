import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import type { EmployeeSummary } from '../models/employee.models';
import { stubHtmlDialog } from '../../catalogue/testing/dialog-polyfills';
import { EmployeesPageComponent } from './employees-page.component';

const PAGE = { content: [], page: 0, size: 20, totalElements: 0, totalPages: 0 };

const EMPLOYEE: EmployeeSummary = {
  id: 'e2',
  fullName: 'Report',
  email: null,
  employeeType: 'INTERNAL',
  internalKlxCode: null,
  externalKlxCode: null,
  businessUnit: { id: 'bu1', name: 'BU', ifcamStructureExternalId: null, supported: true },
  teamName: null,
  jobTitle: 'Dev',
  hrRole: null,
  manager: { id: 'm1', fullName: 'Manager', email: null },
  active: true,
};

const AUTH_MANAGER = {
  hasRole: (...roles: string[]) => roles.length === 0 || roles.includes('MANAGER'),
  user: () => ({ employee: { id: 'm1', fullName: 'Manager' }, email: 'm@b.c' }),
  isAuthenticated: () => true,
  activeRole: () => 'MANAGER',
};

async function settle(fixture: { detectChanges: () => void }): Promise<void> {
  for (let i = 0; i < 4; i++) {
    fixture.detectChanges();
    await new Promise((r) => setTimeout(r));
  }
}

describe('EmployeesPageComponent', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.setItem('talentflow.locale', 'en');
    stubHtmlDialog();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: AUTH_MANAGER },
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  it('loads employees and applies filters', async () => {
    const fixture = TestBed.createComponent(EmployeesPageComponent);
    await settle(fixture);
    for (const req of http.match(() => true)) {
      req.flush(req.request.url.includes('/business-units') ? [] : PAGE);
    }
    await settle(fixture);

    const cmp = fixture.componentInstance;
    const call = (method: string, ...args: unknown[]) =>
      (cmp as unknown as Record<string, (...a: unknown[]) => unknown>)[method](...args);

    call('onQueryChange', { pageIndex: 1, pageSize: 10, search: 'ada' });
    await settle(fixture);
    http.expectOne((r) => r.url.includes('/employees')).flush(PAGE);
    await settle(fixture);

    call('onStatusChange', { target: { value: 'ACTIVE' } } as unknown as Event);
    call('onUnitChange', { target: { value: 'bu1' } } as unknown as Event);
    await settle(fixture);
    http.expectOne((r) => r.url.includes('/employees')).flush(PAGE);
    await settle(fixture);

    expect(call('canRemind', EMPLOYEE)).toBe(true);
    expect(call('canRemind', { ...EMPLOYEE, id: 'm1', manager: { id: 'x', fullName: 'X', email: null } })).toBe(
      false,
    );
    expect(call('initials', 'Ada Lovelace')).toBeTruthy();

    const router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    call('openEmployee', EMPLOYEE);
    expect(router.navigate).toHaveBeenCalledWith(['/employees', 'e2']);

    (
      cmp as unknown as { remindTarget: { set: (v: { id: string; fullName: string } | null) => void } }
    ).remindTarget.set({ id: 'e2', fullName: 'Report' });
    await settle(fixture);
    http.verify();
  }, 20_000);
});