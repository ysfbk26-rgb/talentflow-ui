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
  decisions: [
    {
      id: 'd1',
      approvalCode: 'A1',
      sequenceNo: 1,
      role: 'MANAGER',
      decision: 'APPROVED',
      decisionDate: '2026-01-02',
      decidedAt: null,
      approverEmail: null,
      approverName: null,
      comment: null,
      seeded: false,
    },
  ],
};

const AUTH_STUB = {
  hasRole: (...roles: string[]) => roles.length === 0 || roles.includes('TRAINING'),
  user: () => ({ employee: { id: 'e1', fullName: 'Ada Lovelace' }, email: 'ada@example.invalid' }),
  isAuthenticated: () => true,
  activeRole: () => 'TRAINING',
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

function sigSet(cmp: unknown, name: string, value: unknown): void {
  (cmp as Record<string, { set: (v: unknown) => void }>)[name].set(value);
}

const isGetRequestsList = (r: { method: string; url: string }) =>
  r.method === 'GET' && /\/requests(\?|$)/.test(r.url);

describe('RequestsPageComponent', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.setItem('talentflow.locale', 'en');
    HTMLDialogElement.prototype.showModal = vi.fn();
    HTMLDialogElement.prototype.close = vi.fn();
    TestBed.resetTestingModule();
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

  async function createAndFlushInitial() {
    const fixture = TestBed.createComponent(RequestsPageComponent);
    await settle(fixture);
    http.expectOne((r) => isGetRequestsList(r)).flush(PAGE);
    http.expectOne((r) => r.method === 'GET' && r.url.endsWith('/approvers')).flush([]);
    await settle(fixture);
    return { fixture, cmp: fixture.componentInstance };
  }

  it('loads requests and approvers on init', async () => {
    const { cmp } = await createAndFlushInitial();
    expect(cmp).toBeInstanceOf(RequestsPageComponent);
    expect(() => http.verify()).not.toThrow();
  });

  it('applies filters, opens detail, and decides', async () => {
    const { fixture, cmp } = await createAndFlushInitial();

    call(cmp, 'onStateFilter', { target: { value: 'PENDING' } } as unknown as Event);
    await settle(fixture);
    const req1 = http.expectOne((r) => isGetRequestsList(r));
    expect(req1.request.method).toBe('GET');
    req1.flush(PAGE);

    call(cmp, 'onPaidFilter', { target: { value: 'true' } } as unknown as Event);
    await settle(fixture);
    const req2 = http.expectOne((r) => isGetRequestsList(r));
    expect(req2.request.method).toBe('GET');
    req2.flush(PAGE);

    call(cmp, 'togglePendingMine');
    await settle(fixture);
    const req3 = http.expectOne((r) => isGetRequestsList(r));
    expect(req3.request.method).toBe('GET');
    req3.flush(PAGE);

    call(cmp, 'open', ROW);
    await settle(fixture);
    for (const req of http.match((r) => r.method === 'GET' && r.url.includes('/requests/r1'))) {
      if (!req.cancelled) req.flush(ROW);
    }
    await settle(fixture);

    sigSet(cmp, 'comment', 'Looks good');
    call(cmp, 'decide', 'APPROVED');
    const req4 = http.expectOne(
      (r) => r.method === 'POST' && r.url.endsWith('/requests/r1/decisions'),
    );
    expect(req4.request.method).toBe('POST');
    req4.flush({
      ...ROW,
      state: 'APPROVED',
    });
    await settle(fixture);
    const req5 = http.expectOne((r) => isGetRequestsList(r));
    expect(req5.request.method).toBe('GET');
    req5.flush(PAGE);
    const req6 = http.expectOne((r) => r.url.endsWith('/approvers'));
    expect(req6.request.method).toBe('GET');
    req6.flush([]);
    for (const req of http.match((r) => r.url.endsWith('/requests/r1'))) {
      if (!req.cancelled) {
        req.flush(ROW);
      }
    }
    call(cmp, 'close');
    for (const req of http.match(() => true)) {
      if (!req.cancelled) {
        req.flush(PAGE);
      }
    }
  }, 15_000);

  it('submits a new request (success and error)', async () => {
    const { fixture, cmp } = await createAndFlushInitial();

    call(cmp, 'openNew');
    await settle(fixture);
    const req1 = http.expectOne((r) => r.url.includes('/catalogue/courses'));
    expect(req1.request.method).toBe('GET');
    req1.flush({
      content: [{ id: 'c1', title: 'GDPR', costEur: 120, durationHours: 4 }],
      page: 0,
      size: 200,
      totalElements: 1,
      totalPages: 1,
    });
    await settle(fixture);

    call(cmp, 'patchForm', 'courseId', { target: { value: 'c1' } } as unknown as Event);
    call(cmp, 'patchForm', 'justification', { target: { value: 'Required training' } } as unknown as Event);
    call(cmp, 'submit');
    const req2 = http.expectOne((r) => r.method === 'POST' && r.url.endsWith('/requests'));
    expect(req2.request.method).toBe('POST');
    req2.flush(ROW);
    await settle(fixture);
    const req3 = http.expectOne((r) => isGetRequestsList(r));
    expect(req3.request.method).toBe('GET');
    req3.flush(PAGE);
    const req4 = http.expectOne((r) => r.url.endsWith('/approvers'));
    expect(req4.request.method).toBe('GET');
    req4.flush([]);

    call(cmp, 'openNew');
    await settle(fixture);
    const req5 = http.expectOne((r) => r.url.includes('/catalogue/courses'));
    expect(req5.request.method).toBe('GET');
    req5.flush({
      content: [],
      page: 0,
      size: 200,
      totalElements: 0,
      totalPages: 0,
    });
    call(cmp, 'patchForm', 'title', { target: { value: 'Custom' } } as unknown as Event);
    call(cmp, 'patchForm', 'costEur', { target: { value: '50' } } as unknown as Event);
    call(cmp, 'patchForm', 'justification', { target: { value: 'Need it' } } as unknown as Event);
    call(cmp, 'submit');
    const req6 = http.expectOne((r) => r.method === 'POST' && r.url.endsWith('/requests'));
    expect(req6.request.method).toBe('POST');
    req6.flush({ title: 'Invalid', detail: 'Bad course', status: 400 }, { status: 400, statusText: 'Bad Request' });
    expect(() => http.verify()).not.toThrow();
  });

  it('configures approvers on the approvers tab', async () => {
    const { fixture, cmp } = await createAndFlushInitial();

    call(cmp, 'setTab', 'approvers');
    await settle(fixture);
    call(cmp, 'pickRole', 'TRAINING');
    await settle(fixture);
    const req1 = http.expectOne((r) => r.url.includes('/approvers/candidates'));
    expect(req1.request.method).toBe('GET');
    req1.flush([
      { email: 't@example.invalid', fullName: 'Trainer' },
    ]);
    sigSet(cmp, 'approverEmail', 't@example.invalid');
    call(cmp, 'saveApprover');
    const req2 = http.expectOne((r) => r.method === 'PUT' && r.url.endsWith('/approvers/TRAINING'));
    expect(req2.request.method).toBe('PUT');
    req2.flush([]);
    await settle(fixture);
    const req3 = http.expectOne((r) => r.url.endsWith('/approvers'));
    expect(req3.request.method).toBe('GET');
    req3.flush([]);
    const req4 = http.expectOne((r) => isGetRequestsList(r));
    expect(req4.request.method).toBe('GET');
    req4.flush(PAGE);

    call(cmp, 'pickRole', 'FINANCE');
    await settle(fixture);
    const req5 = http.expectOne((r) => r.url.includes('/approvers/candidates'));
    expect(req5.request.method).toBe('GET');
    req5.flush([]);
    sigSet(cmp, 'approverEmail', 'fin@example.invalid');
    call(cmp, 'saveApprover');
    const req6 = http.expectOne((r) => r.method === 'PUT' && r.url.endsWith('/approvers/FINANCE'));
    expect(req6.request.method).toBe('PUT');
    req6.flush({ title: 'Conflict', detail: 'Exists', status: 400 }, { status: 400, statusText: 'Bad Request' });
    expect(() => http.verify()).not.toThrow();
  });
});