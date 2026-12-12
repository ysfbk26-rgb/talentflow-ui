import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import type { CertificationDto } from '../models/certifications.models';
import { CertificationsApiService } from './certifications-api.service';

const PAGE = { content: [], page: 0, size: 20, totalElements: 0, totalPages: 0 };

const CERT: CertificationDto = {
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

describe('CertificationsApiService', () => {
  let service: CertificationsApiService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(CertificationsApiService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('lists certifications', () => {
    service.list().subscribe();
    const req = http.expectOne((r) => r.method === 'GET' && r.url.endsWith('/certifications'));
    expect(req.request.method).toBe('GET');
    req.flush(PAGE);
  });

  it('gets one certification', () => {
    service.get('cert1').subscribe((c) => expect(c.id).toBe('cert1'));
    http.expectOne((r) => r.url.endsWith('/certifications/cert1')).flush(CERT);
  });

  it('submits a certification', () => {
    service
      .submit({
        name: 'AWS',
        issuer: 'Amazon',
        obtainedDate: '2025-01-01',
        expiryDate: '2027-01-01',
        roleRelevant: true,
        evidenceReference: 'REF-1',
        costEur: 0,
      })
      .subscribe();
    const req = http.expectOne((r) => r.method === 'POST' && r.url.endsWith('/certifications'));
    expect(req.request.method).toBe('POST');
    req.flush(CERT);
  });

  it('validates a certification', () => {
    service.validate('cert1').subscribe();
    const req = http.expectOne(
      (r) => r.method === 'POST' && r.url.endsWith('/certifications/cert1/validate'),
    );
    expect(req.request.method).toBe('POST');
    req.flush(CERT);
  });

  it('rejects a certification', () => {
    service.reject('cert1', { reason: 'Invalid evidence' }).subscribe();
    const req = http.expectOne(
      (r) => r.method === 'POST' && r.url.endsWith('/certifications/cert1/reject'),
    );
    expect(req.request.method).toBe('POST');
    req.flush({ ...CERT, validationState: 'REJECTED' });
  });
});