import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import type { CourseDto } from '../models/catalogue.models';
import { stubHtmlDialog } from '../testing/dialog-polyfills';
import { AssignDialogComponent } from './assign-dialog.component';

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
  externalUrl: null,
  urlProvenance: null,
};

const AUTH_STUB = {
  hasRole: (...roles: string[]) => roles.length === 0 || roles.includes('MANAGER'),
  user: () => ({ employee: { id: 'm1', fullName: 'Manager' }, email: 'm@b.c' }),
  isAuthenticated: () => true,
  activeRole: () => 'MANAGER',
};

const PAGE = { content: [], page: 0, size: 20, totalElements: 0, totalPages: 0 };

async function settle(fixture: { detectChanges: () => void }): Promise<void> {
  for (let i = 0; i < 4; i++) {
    fixture.detectChanges();
    await new Promise((r) => setTimeout(r));
  }
}

describe('AssignDialogComponent', () => {
  let http: HttpTestingController;

  beforeEach(() => {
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

  it('assigns mandatory and recommended courses', async () => {
    const fixture = TestBed.createComponent(AssignDialogComponent);
    fixture.componentRef.setInput('course', COURSE);
    await settle(fixture);
    http.expectOne((r) => r.url.includes('/employees')).flush({
      content: [
        { id: 'm1', fullName: 'Manager' },
        { id: 'e2', fullName: 'Report', jobTitle: 'Dev' },
      ],
      page: 0,
      size: 200,
      totalElements: 2,
      totalPages: 1,
    });
    await settle(fixture);

    const cmp = fixture.componentInstance;
    const call = (method: string, ...args: unknown[]) =>
      (cmp as unknown as Record<string, (...a: unknown[]) => unknown>)[method](...args);

    (cmp as unknown as { employeeId: { set: (v: string) => void } }).employeeId.set('e2');
    expect(call('valid')).toBe(true);
    call('save');
    http
      .expectOne((r) => r.method === 'POST' && r.url.endsWith('/assignments'))
      .flush({
        id: 'a1',
        employee: { fullName: 'Report' },
      });
    await settle(fixture);

    (cmp as unknown as { type: { set: (v: string) => void } }).type.set('MANDATORY');
    (cmp as unknown as { dueDate: { set: (v: string) => void } }).dueDate.set('2026-12-31');
    call('save');
    http
      .expectOne((r) => r.method === 'POST' && r.url.endsWith('/assignments'))
      .flush({ id: 'a2', employee: { fullName: 'Report' } });
    await settle(fixture);
    http.verify();
  });

  it('clears saving flag on error', async () => {
    const fixture = TestBed.createComponent(AssignDialogComponent);
    fixture.componentRef.setInput('course', COURSE);
    await settle(fixture);
    http.expectOne((r) => r.url.includes('/employees')).flush(PAGE);
    await settle(fixture);

    const cmp = fixture.componentInstance;
    (cmp as unknown as { employeeId: { set: (v: string) => void } }).employeeId.set('e2');
    (cmp as unknown as Record<string, (...a: unknown[]) => unknown>)['save']();
    http
      .expectOne((r) => r.method === 'POST' && r.url.endsWith('/assignments'))
      .flush('err', { status: 500, statusText: 'Server Error' });
    await settle(fixture);
    expect((cmp as unknown as { saving: () => boolean }).saving()).toBe(false);
    http.verify();
  });
});