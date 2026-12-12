import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ComplianceApiService } from './compliance-api.service';

const PAGE = { content: [], page: 0, size: 20, totalElements: 0, totalPages: 0 };

describe('ComplianceApiService', () => {
  let service: ComplianceApiService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ComplianceApiService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('obligations GET with filters', () => {
    service.obligations({ page: 1, size: 10, complianceState: 'AT_RISK' }).subscribe();
    const req = http.expectOne(
      (r) => r.method === 'GET' && r.url.includes('/compliance/obligations'),
    );
    expect(req.request.params.get('complianceState')).toBe('AT_RISK');
    req.flush(PAGE);
  });

  it('employeeSummary GET with encoded id', () => {
    service.employeeSummary('e%2F1').subscribe();
    const req = http.expectOne(
      (r) =>
        r.method === 'GET' && r.url.includes('/compliance/employees/e%252F1/summary'),
    );
    expect(req.request.method).toBe('GET');
    req.flush({ referenceDate: '2026-01-01', obligationCount: 0, obligations: [], learningPaths: [] });
  });

  it('learningPathProgress GET optional employeeId', () => {
    service.learningPathProgress('e1').subscribe();
    const req = http.expectOne(
      (r) => r.method === 'GET' && r.url.includes('/compliance/learning-paths/progress'),
    );
    expect(req.request.params.get('employeeId')).toBe('e1');
    req.flush([]);
  });

  it('piforRules GET', () => {
    service.piforRules().subscribe();
    const req = http.expectOne(
      (r) => r.method === 'GET' && r.url.includes('/compliance/pifor-rules'),
    );
    expect(req.request.method).toBe('GET');
    req.flush([]);
  });

  it('recompute POST', () => {
    service.recompute().subscribe();
    const req = http.expectOne(
      (r) => r.method === 'POST' && r.url.includes('/compliance/recompute'),
    );
    expect(req.request.method).toBe('POST');
    req.flush({ obligations: 1, activeEmployees: 2, referenceDate: '2026-01-01' });
  });

  it('kpiOverview GET with businessUnitId', () => {
    service.kpiOverview('bu1').subscribe();
    const req = http.expectOne((r) => r.method === 'GET' && r.url.includes('/kpis/overview'));
    expect(req.request.params.get('businessUnitId')).toBe('bu1');
    req.flush({});
  });

  it('kpiByBusinessUnit GET', () => {
    service.kpiByBusinessUnit().subscribe();
    const req = http.expectOne(
      (r) => r.method === 'GET' && r.url.includes('/kpis/by-business-unit'),
    );
    expect(req.request.method).toBe('GET');
    req.flush({ rows: [], total: null });
  });

  it('parameters GET', () => {
    service.parameters().subscribe();
    const req = http.expectOne((r) => r.method === 'GET' && r.url.includes('/parameters'));
    expect(req.request.method).toBe('GET');
    req.flush([]);
  });

  it('updateParameter PUT with encoded key', () => {
    service.updateParameter('key%2Fa', '42').subscribe();
    const req = http.expectOne(
      (r) => r.method === 'PUT' && r.url.includes('/parameters/key%252Fa'),
    );
    expect(req.request.body).toEqual({ value: '42' });
    req.flush({ key: 'key%2Fa', value: '42', defaultValue: '0', valueType: 'INTEGER' });
  });

  it('resetParameter POST', () => {
    service.resetParameter('k1').subscribe();
    const req = http.expectOne(
      (r) => r.method === 'POST' && r.url.includes('/parameters/k1/reset'),
    );
    expect(req.request.method).toBe('POST');
    req.flush({ key: 'k1', value: '0', defaultValue: '0', valueType: 'INTEGER' });
  });
});