import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import type { CertificationDto } from '../models/certifications.models';
import { CertificationsPageComponent } from './certifications-page.component';

const PAGE = { content: [], page: 0, size: 20, totalElements: 0, totalPages: 0 };

const ROW: CertificationDto = {
  id: 'cert1',
  certificationCode: 'CERT-001',
  employee: {
    id: 'e1',
    fullName: 'Ada Lovelace',
    email: 'ada@example.invalid',
    businessUnitId: null,
    businessUnitName: null,
  },
  name: 'AWS',
  issuer: 'Amazon',
  obtainedDate: '2025-01-01',
  expiryDate: '2027-01-01',
  roleRelevant: true,
  validationState: 'PENDING',
  validatedAt: null,
  validatedByEmail: null,
  rejectionReason: null,
  evidenceReference: 'REF-1',
  costEur: 0,
  currency: 'EUR',
  replaces: null,
  renewals: null,
  expiryStatus: 'VALID',
  countsForCompliance: false,
  linkedRequestId: null,
  linkedRequestState: null,
  provenance: null,
  createdAt: '2026-01-01T00:00:00Z',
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

const isGetCertList = (r: { method: string; url: string }) =>
  r.method === 'GET' && /\/certifications(\?|$)/.test(r.url);

describe('CertificationsPageComponent', () => {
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

  async function createAndFlushInitial(content: CertificationDto[] = []) {
    const fixture = TestBed.createComponent(CertificationsPageComponent);
    await settle(fixture);
    http
      .expectOne((r) => isGetCertList(r))
      .flush({ ...PAGE, content });
    await settle(fixture);
    return { fixture, cmp: fixture.componentInstance };
  }

  it('loads certifications and handles filters', async () => {
    const { fixture, cmp } = await createAndFlushInitial();
    call(cmp, 'onStateFilter', { target: { value: 'PENDING' } } as unknown as Event);
    await settle(fixture);
    http.expectOne((r) => isGetCertList(r)).flush(PAGE);
    call(cmp, 'onRelevantFilter', { target: { value: 'true' } } as unknown as Event);
    await settle(fixture);
    http.expectOne((r) => isGetCertList(r)).flush(PAGE);
    http.verify();
  });

  it('registers, validates, and rejects certifications', async () => {
    const { fixture, cmp } = await createAndFlushInitial([ROW]);

    call(cmp, 'open', ROW);
    await settle(fixture);
    http.expectOne((r) => r.url.endsWith('/certifications/cert1')).flush({ ...ROW, renewals: [] });
    sigSet(cmp, 'selectedId', null);

    call(cmp, 'validate', ROW);
    http
      .expectOne((r) => r.method === 'POST' && r.url.endsWith('/certifications/cert1/validate'))
      .flush({ ...ROW, validationState: 'VALIDATED' });
    await settle(fixture);
    http.expectOne((r) => isGetCertList(r)).flush(PAGE);

    sigSet(cmp, 'rejectReason', 'Invalid');
    call(cmp, 'reject', ROW);
    http
      .expectOne((r) => r.method === 'POST' && r.url.endsWith('/certifications/cert1/reject'))
      .flush({ ...ROW, validationState: 'REJECTED' });
    await settle(fixture);
    http.expectOne((r) => isGetCertList(r)).flush(PAGE);

    call(cmp, 'openNew', ROW);
    call(cmp, 'patch', 'name', { target: { value: 'AWS Pro' } } as unknown as Event);
    call(cmp, 'patch', 'issuer', { target: { value: 'Amazon' } } as unknown as Event);
    call(cmp, 'patch', 'obtainedDate', { target: { value: '2025-06-01' } } as unknown as Event);
    call(cmp, 'patch', 'expiryDate', { target: { value: '2028-06-01' } } as unknown as Event);
    call(cmp, 'patch', 'evidenceReference', { target: { value: 'REF-2' } } as unknown as Event);
    call(cmp, 'submit');
    http
      .expectOne((r) => r.method === 'POST' && r.url.endsWith('/certifications'))
      .flush({ ...ROW, linkedRequestId: 'r1' });
    await settle(fixture);
    http.expectOne((r) => isGetCertList(r)).flush(PAGE);

    call(cmp, 'openNew');
    call(cmp, 'patch', 'name', { target: { value: 'X' } } as unknown as Event);
    call(cmp, 'patch', 'issuer', { target: { value: 'Y' } } as unknown as Event);
    call(cmp, 'patch', 'obtainedDate', { target: { value: '2025-01-01' } } as unknown as Event);
    call(cmp, 'patch', 'expiryDate', { target: { value: '2026-01-01' } } as unknown as Event);
    call(cmp, 'patch', 'evidenceReference', { target: { value: 'Z' } } as unknown as Event);
    call(cmp, 'submit');
    http
      .expectOne((r) => r.method === 'POST' && r.url.endsWith('/certifications'))
      .flush({ title: 'Invalid', detail: 'Bad dates', status: 400 }, { status: 400, statusText: 'Bad Request' });
    http.verify();
  });
});