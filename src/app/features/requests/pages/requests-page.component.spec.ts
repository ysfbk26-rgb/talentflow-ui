import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import type { RequestDto } from '../models/requests.models';
import { RequestsPageComponent } from './requests-page.component';

const PAGE = { content: [], page: 0, size: 20, totalElements: 0, totalPages: 0 };

const ROW: RequestDto = {
  id: 'r1',
  requestCode: 'REQ-001',
  employee: {
    id: 'e1',
    fullName: 'Ada Lovelace',
    email: 'ada@example.invalid',
    businessUnitId: null,
    businessUnitName: null,
  },
  subjectType: 'COURSE',
  courseId: 'c1',
  courseCode: 'C001',
  title: 'GDPR',
  certificationId: null,
  requestDate: '2026-01-01',
  costEur: 100,
  currency: 'EUR',
  durationHours: 8,
  costCentre: null,
  justification: 'Need it',
  paid: false,
  state: 'PENDING',
  currentStage: 'MANAGER',
  requiredStages: ['MANAGER', 'TRAINING'],
  approvedStages: 0,
  canDecide: true,
  provenance: null,
  createdAt: '2026-01-01T00:00:00Z',
  decisions: [{ id: 'd1', approvalCode: 'A1', sequenceNo: 1, role: 'MANAGER', decision: 'APPROVED', decisionDate: '2026-01-02', decidedAt: null, approverEmail: null, approverName: null, comment: null, seeded: false }],
};

type Wide = Record<string, unknown>;

async function settle(fixture: { detectChanges: () => void }): Promise<void> {
  for (let i = 0; i < 3; i++) {
    fixture.detectChanges();
    await new Promise((r) => setTimeout(r, 0));
  }
}

function authStub(): Partial<AuthService> {
  return {
    hasRole: (...roles: readonly string[]) => roles.length === 0 || roles.includes('TRAINING'),
    user: () => ({ employee: { id: 'e1', fullName: 'Ada Lovelace' }, email: 'ada@example.invalid' }) as never,
    isAuthenticated: () => true,
    activeRole: () => 'TRAINING',
  };
}

function flushInitial(http: HttpTestingController): void {
  http.expectOne((r) => r.method === 'GET' && r.url.endsWith('/requests')).flush(PAGE);
  http.expectOne((r) => r.method === 'GET' && r.url.endsWith('/approvers')).flush([]);
}

describe('RequestsPageComponent', () => {
  beforeEach(() => {
    localStorage.setItem('talentflow.locale', 'en');
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: authStub() },
      ],
    });
  });

  it('loads requests and approvers on init', async () => {
    const fixture = TestBed.createComponent(RequestsPageComponent);
    const http = TestBed.inject(HttpTestingController);
    await settle(fixture);
    flushInitial(http);
    await settle(fixture);
    http.verify();
  });

  it('applies filters, opens detail, and decides', async () => {
    const fixture = TestBed.createComponent(RequestsPageComponent);
    const http = TestBed.inject(HttpTestingController);
    const cmp = fixture.componentInstance as unknown as Wide;
    await settle(fixture);
    flushInitial(http);
    await settle(fixture);

    cmp['onStateFilter']({ target: { value: 'PENDING' } } as Event);
    await settle(fixture);
    http.expectOne((r) => r.url.endsWith('/requests')).flush(PAGE);

    cmp['onPaidFilter']({ target: { value: 'true' } } as Event);
    await settle(fixture);
    http.expectOne((r) => r.url.endsWith('/requests')).flush(PAGE);

    cmp['togglePendingMine']();
    await settle(fixture);
    http.expectOne((r) => r.url.endsWith('/requests')).flush(PAGE);

    cmp['open'](ROW);
    await settle(fixture);
    http.expectOne((r) => r.url.endsWith('/requests/r1')).flush(ROW);

    cmp['comment'].set('Looks good');
    cmp['decide']('APPROVED');
    http.expectOne((r) => r.method === 'POST' && r.url.endsWith('/requests/r1/decisions')).flush({
      ...ROW,
      state: 'APPROVED',
    });
    await settle(fixture);
    http.expectOne((r) => r.url.endsWith('/requests')).flush(PAGE);
    http.expectOne((r) => r.url.endsWith('/approvers')).flush([]);

    cmp['decide']('REJECTED');
    http
      .expectOne((r) => r.method === 'POST' && r.url.endsWith('/requests/r1/decisions'))
      .flush({ title: 'Bad', detail: 'No', status: 400 }, { status: 400, statusText: 'Bad Request' });
    await settle(fixture);

    cmp['close']();
    http.verify();
  });

  it('submits a new request (success and error)', async () => {
    const fixture = TestBed.createComponent(RequestsPageComponent);
    const http = TestBed.inject(HttpTestingController);
    const cmp = fixture.componentInstance as unknown as Wide;
    await settle(fixture);
    flushInitial(http);
    await settle(fixture);

    cmp['openNew']();
    await settle(fixture);
    http.expectOne((r) => r.url.includes('/catalogue/courses')).flush({
      content: [{ id: 'c1', title: 'GDPR', costEur: 120, durationHours: 4 }],
      page: 0,
      size: 200,
      totalElements: 1,
      totalPages: 1,
    });
    await settle(fixture);

    cmp['patchForm']('courseId', { target: { value: 'c1' } } as Event);
    cmp['patchForm']('justification', { target: { value: 'Required training' } } as Event);
    cmp['submit']();
    http.expectOne((r) => r.method === 'POST' && r.url.endsWith('/requests')).flush(ROW);
    await settle(fixture);
    http.expectOne((r) => r.url.endsWith('/requests')).flush(PAGE);
    http.expectOne((r) => r.url.endsWith('/approvers')).flush([]);

    cmp['openNew']();
    await settle(fixture);
    http.expectOne((r) => r.url.includes('/catalogue/courses')).flush({
      content: [],
      page: 0,
      size: 200,
      totalElements: 0,
      totalPages: 0,
    });
    cmp['patchForm']('title', { target: { value: 'Custom' } } as Event);
    cmp['patchForm']('costEur', { target: { value: '50' } } as Event);
    cmp['patchForm']('justification', { target: { value: 'Need it' } } as Event);
    cmp['submit']();
    http
      .expectOne((r) => r.method === 'POST' && r.url.endsWith('/requests'))
      .flush({ title: 'Invalid', detail: 'Bad course', status: 400 }, { status: 400, statusText: 'Bad Request' });
    http.verify();
  });

  it('configures approvers on the approvers tab', async () => {
    const fixture = TestBed.createComponent(RequestsPageComponent);
    const http = TestBed.inject(HttpTestingController);
    const cmp = fixture.componentInstance as unknown as Wide;
    await settle(fixture);
    flushInitial(http);
    await settle(fixture);

    cmp['setTab']('approvers');
    await settle(fixture);
    cmp['pickRole']('TRAINING');
    await settle(fixture);
    http.expectOne((r) => r.url.includes('/approvers/candidates')).flush([
      { email: 't@example.invalid', fullName: 'Trainer' },
    ]);
    cmp['approverEmail'].set('t@example.invalid');
    cmp['saveApprover']();
    http.expectOne((r) => r.method === 'PUT' && r.url.endsWith('/approvers/TRAINING')).flush([]);
    await settle(fixture);
    http.expectOne((r) => r.url.endsWith('/approvers')).flush([]);
    http.expectOne((r) => r.url.endsWith('/requests')).flush(PAGE);

    cmp['pickRole']('FINANCE');
    await settle(fixture);
    http.expectOne((r) => r.url.includes('/approvers/candidates')).flush([]);
    cmp['approverEmail'].set('fin@example.invalid');
    cmp['saveApprover']();
    http
      .expectOne((r) => r.method === 'PUT' && r.url.endsWith('/approvers/FINANCE'))
      .flush({ title: 'Conflict', detail: 'Exists', status: 400 }, { status: 400, statusText: 'Bad Request' });
    http.verify();
  });
});