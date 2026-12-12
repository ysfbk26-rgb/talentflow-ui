import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import type { AuditEventDto } from '../models/audit.models';
import { AuditApiService } from './audit-api.service';

const PAGE = { content: [], page: 0, size: 20, totalElements: 0, totalPages: 0 };

const EVENT: AuditEventDto = {
  id: 'ev1',
  occurredAt: '2026-01-01T00:00:00Z',
  actorEmail: 'ada@example.invalid',
  actorRole: 'TRAINING',
  eventType: 'EMPLOYEE_UPDATED',
  entityType: 'Employee',
  entityId: 'e1',
  sourceFile: null,
  sourceRow: null,
  message: 'Updated',
  correlationId: null,
};

describe('AuditApiService', () => {
  let service: AuditApiService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(AuditApiService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('lists events', () => {
    service.events({ page: 0, size: 20 }).subscribe();
    const req = http.expectOne((r) => r.url.endsWith('/audit/events'));
    expect(req.request.method).toBe('GET');
    req.flush(PAGE);
  });

  it('gets event detail', () => {
    service.event('ev1').subscribe();
    const req = http.expectOne((r) => r.url.endsWith('/audit/events/ev1'));
    expect(req.request.method).toBe('GET');
    req.flush({
      event: EVENT,
      beforeJson: null,
      afterJson: '{"name":"Ada"}',
    });
  });

  it('loads facets', () => {
    service.facets().subscribe((f) => expect(f.eventTypes).toEqual(['EMPLOYEE_UPDATED']));
    http.expectOne((r) => r.url.endsWith('/audit/facets')).flush({
      eventTypes: ['EMPLOYEE_UPDATED'],
      entityTypes: ['Employee'],
      actorRoles: ['TRAINING'],
    });
  });
});