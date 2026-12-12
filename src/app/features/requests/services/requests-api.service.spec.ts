import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import type { RequestDto } from '../models/requests.models';
import { RequestsApiService } from './requests-api.service';

const PAGE = { content: [], page: 0, size: 20, totalElements: 0, totalPages: 0 };

const REQUEST: RequestDto = {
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
  requiredStages: ['MANAGER'],
  approvedStages: 0,
  canDecide: true,
  provenance: null,
  createdAt: '2026-01-01T00:00:00Z',
  decisions: null,
};

describe('RequestsApiService', () => {
  let service: RequestsApiService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(RequestsApiService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('lists requests', () => {
    service.list({ page: 0, size: 20 }).subscribe((p) => expect(p.totalElements).toBe(0));
    const req = http.expectOne((r) => r.method === 'GET' && r.url.endsWith('/requests'));
    req.flush(PAGE);
  });

  it('gets one request', () => {
    service.get('r1').subscribe((r) => expect(r.id).toBe('r1'));
    const req = http.expectOne((r) => r.method === 'GET' && r.url.endsWith('/requests/r1'));
    req.flush(REQUEST);
  });

  it('submits a request', () => {
    service
      .submit({ justification: 'Need it', costEur: 50, courseId: 'c1' })
      .subscribe((r) => expect(r.requestCode).toBe('REQ-001'));
    const req = http.expectOne((r) => r.method === 'POST' && r.url.endsWith('/requests'));
    expect(req.request.body).toEqual({ justification: 'Need it', costEur: 50, courseId: 'c1' });
    req.flush(REQUEST);
  });

  it('posts a decision', () => {
    service
      .decide('r1', { decision: 'APPROVED', comment: 'OK' })
      .subscribe((r) => expect(r.state).toBe('PENDING'));
    const req = http.expectOne(
      (r) => r.method === 'POST' && r.url.endsWith('/requests/r1/decisions'),
    );
    req.flush(REQUEST);
  });

  it('lists approvers', () => {
    service.approvers().subscribe((rows) => expect(rows).toEqual([]));
    const req = http.expectOne((r) => r.method === 'GET' && r.url.endsWith('/approvers'));
    req.flush([]);
  });

  it('lists approver candidates', () => {
    service.approverCandidates('TRAINING').subscribe((rows) => expect(rows).toEqual([]));
    const req = http.expectOne(
      (r) => r.method === 'GET' && r.url.includes('/approvers/candidates'),
    );
    expect(req.request.params.get('role')).toBe('TRAINING');
    req.flush([]);
  });

  it('updates an approver', () => {
    service.updateApprover('FINANCE', { email: 'fin@example.invalid' }).subscribe();
    const req = http.expectOne((r) => r.method === 'PUT' && r.url.endsWith('/approvers/FINANCE'));
    expect(req.request.method).toBe('PUT');
    req.flush([]);
  });
});