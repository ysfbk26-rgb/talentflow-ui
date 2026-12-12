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

type Wide = Record<string, unknown>;

async function settle(fixture: { detectChanges: () => void }): Promise<void> {
  for (let i = 0; i < 3; i++) {
    fixture.detectChanges();
    await new Promise((r) => setTimeout(r, 0));
  }
}

describe('CertificationsPageComponent', () => {
  beforeEach(() => {
    localStorage.setItem('talentflow.locale', 'en');
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: AuthService,
          useValue: {
            hasRole: (...roles: readonly string[]) =>
              roles.length === 0 || roles.includes('TRAINING'),
            user: () => ({ employee: { id: 'e1', fullName: 'Ada Lovelace' }, email: 'ada@example.invalid' }),
            isAuthenticated: () => true,
            activeRole: () => 'TRAINING',
          },
        },
      ],
    });
  });

  it('loads certifications and handles filters', async () => {
    const fixture = TestBed.createComponent(CertificationsPageComponent);
    const http = TestBed.inject(HttpTestingController);
    const cmp = fixture.componentInstance as unknown as Wide;
    await settle(fixture);
    http.expectOne((r) => r.url.endsWith('/certifications')).flush(PAGE);
    await settle(fixture);

    cmp['onStateFilter']({ target: { value: 'PENDING' } } as Event);
    await settle(fixture);
    http.expectOne((r) => r.url.endsWith('/certifications')).flush(PAGE);

    cmp['onRelevantFilter']({ target: { value: 'true' } } as Event);
    await settle(fixture);
    http.expectOne((r) => r.url.endsWith('/certifications')).flush(PAGE);
    http.verify();
  });

  it('registers, validates, and rejects certifications', async () => {
    const fixture = TestBed.createComponent(CertificationsPageComponent);
    const http = TestBed.inject(HttpTestingController);
    const cmp = fixture.componentInstance as unknown as Wide;
    await settle(fixture);
    http.expectOne((r) => r.url.endsWith('/certifications')).flush({ ...PAGE, content: [ROW] });
    await settle(fixture);

    cmp['open'](ROW);
    await settle(fixture);
    http.expectOne((r) => r.url.endsWith('/certifications/cert1')).flush({ ...ROW, renewals: [] });

    cmp['validate'](ROW);
    http
      .expectOne((r) => r.method === 'POST' && r.url.endsWith('/certifications/cert1/validate'))
      .flush({ ...ROW, validationState: 'VALIDATED' });
    await settle(fixture);
    http.expectOne((r) => r.url.endsWith('/certifications')).flush(PAGE);

    cmp['rejectReason'].set('Invalid');
    cmp['reject'](ROW);
    http
      .expectOne((r) => r.method === 'POST' && r.url.endsWith('/certifications/cert1/reject'))
      .flush({ ...ROW, validationState: 'REJECTED' });
    await settle(fixture);
    http.expectOne((r) => r.url.endsWith('/certifications')).flush(PAGE);

    cmp['openNew'](ROW);
    cmp['patch']('name', { target: { value: 'AWS Pro' } } as Event);
    cmp['patch']('issuer', { target: { value: 'Amazon' } } as Event);
    cmp['patch']('obtainedDate', { target: { value: '2025-06-01' } } as Event);
    cmp['patch']('expiryDate', { target: { value: '2028-06-01' } } as Event);
    cmp['patch']('evidenceReference', { target: { value: 'REF-2' } } as Event);
    cmp['submit']();
    http
      .expectOne((r) => r.method === 'POST' && r.url.endsWith('/certifications'))
      .flush({ ...ROW, linkedRequestId: 'r1' });
    await settle(fixture);
    http.expectOne((r) => r.url.endsWith('/certifications')).flush(PAGE);

    cmp['openNew']();
    cmp['patch']('name', { target: { value: 'X' } } as Event);
    cmp['patch']('issuer', { target: { value: 'Y' } } as Event);
    cmp['patch']('obtainedDate', { target: { value: '2025-01-01' } } as Event);
    cmp['patch']('expiryDate', { target: { value: '2026-01-01' } } as Event);
    cmp['patch']('evidenceReference', { target: { value: 'Z' } } as Event);
    cmp['submit']();
    http
      .expectOne((r) => r.method === 'POST' && r.url.endsWith('/certifications'))
      .flush({ title: 'Invalid', detail: 'Bad dates', status: 400 }, { status: 400, statusText: 'Bad Request' });
    http.verify();
  });
});