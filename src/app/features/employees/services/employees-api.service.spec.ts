import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { EmployeesApiService } from './employees-api.service';

const PAGE = { content: [], page: 0, size: 20, totalElements: 0, totalPages: 0 };

describe('EmployeesApiService', () => {
  let service: EmployeesApiService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(EmployeesApiService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('list GET', () => {
    service.list({ page: 0, status: 'ACTIVE', search: 'ada' }).subscribe();
    const req = http.expectOne((r) => r.method === 'GET' && r.url.includes('/employees'));
    expect(req.request.params.get('search')).toBe('ada');
    req.flush(PAGE);
  });

  it('get GET with encoded id', () => {
    service.get('e%2F1').subscribe();
    const req = http.expectOne((r) => r.method === 'GET' && r.url.includes('/employees/e%252F1'));
    expect(req.request.method).toBe('GET');
    req.flush({ id: 'e%2F1', fullName: 'Ada' });
  });

  it('getById GET', () => {
    service.getById('e1').subscribe();
    const req = http.expectOne((r) => r.method === 'GET' && r.url.includes('/employees/e1'));
    expect(req.request.method).toBe('GET');
    req.flush({
      id: 'e1',
      fullName: 'Ada',
    });
  });

  it('getActivities GET with query', () => {
    service.getActivities('e1', { status: 'COMPLETED', size: 1 }).subscribe();
    const req = http.expectOne((r) => r.url.includes('/employees/e1/activities'));
    expect(req.request.params.get('status')).toBe('COMPLETED');
    req.flush(PAGE);
  });

  it('complianceSummary GET', () => {
    service.complianceSummary('e1').subscribe();
    const req = http.expectOne((r) => r.url.includes('/compliance/employees/e1/summary'));
    expect(req.request.method).toBe('GET');
    req.flush({ referenceDate: '2026-01-01', obligationCount: 0, obligations: [], learningPaths: [] });
  });

  it('assignments GET', () => {
    service.assignments('e1', 50).subscribe();
    const req = http.expectOne((r) => r.url.includes('/assignments'));
    expect(req.request.params.get('employeeId')).toBe('e1');
    expect(req.request.params.get('size')).toBe('50');
    req.flush(PAGE);
  });

  it('certifications GET', () => {
    service.certifications('e1').subscribe();
    const req = http.expectOne((r) => r.url.includes('/certifications'));
    expect(req.request.params.get('employeeId')).toBe('e1');
    req.flush(PAGE);
  });

  it('requests GET', () => {
    service.requests('e1').subscribe();
    const req = http.expectOne((r) => r.url.includes('/requests'));
    expect(req.request.params.get('employeeId')).toBe('e1');
    req.flush(PAGE);
  });

  it('businessUnits GET', () => {
    service.businessUnits().subscribe();
    const req = http.expectOne((r) => r.method === 'GET' && r.url.includes('/business-units'));
    expect(req.request.method).toBe('GET');
    req.flush([]);
  });
});