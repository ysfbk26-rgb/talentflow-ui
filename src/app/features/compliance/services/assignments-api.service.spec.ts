import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { AssignmentsApiService } from './assignments-api.service';

const PAGE = { content: [], page: 0, size: 20, totalElements: 0, totalPages: 0 };

describe('AssignmentsApiService', () => {
  let service: AssignmentsApiService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(AssignmentsApiService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('list GET', () => {
    service.list({ page: 0, assignmentType: 'MANDATORY' }).subscribe();
    const req = http.expectOne((r) => r.method === 'GET' && r.url.includes('/assignments'));
    expect(req.request.params.get('assignmentType')).toBe('MANDATORY');
    req.flush(PAGE);
  });

  it('bulk POST', () => {
    const body = {
      courseId: 'c1',
      employeeIds: ['e1'],
      dueDate: '2026-12-31',
    };
    service.bulk(body).subscribe();
    const req = http.expectOne(
      (r) => r.method === 'POST' && r.url.includes('/assignments/bulk'),
    );
    expect(req.request.body).toEqual(body);
    req.flush({ courseId: 'c1', courseCode: 'C', created: 1, skippedDuplicates: 0, requested: 1, skippedNotFound: 0, dueDate: '2026-12-31' });
  });

  it('create POST', () => {
    service
      .create({
        employeeId: 'e1',
        courseId: 'c1',
        assignmentType: 'RECOMMENDED',
      })
      .subscribe();
    const req = http.expectOne((r) => r.method === 'POST' && r.url.endsWith('/assignments'));
    expect(req.request.method).toBe('POST');
    req.flush({ id: 'a1', employee: { id: 'e1', fullName: 'Ada' } });
  });

  it('accept POST with encoded id', () => {
    service.accept('a%2F1').subscribe();
    const req = http.expectOne(
        (r) => r.method === 'POST' && r.url.includes('/assignments/a%252F1/accept'),
      );
    expect(req.request.method).toBe('POST');
    req.flush({ id: 'a%2F1' });
  });

  it('acceptAll POST', () => {
    service.acceptAll().subscribe();
    const req = http.expectOne(
      (r) => r.method === 'POST' && r.url.includes('/assignments/accept-all'),
    );
    expect(req.request.method).toBe('POST');
    req.flush({ accepted: 2 });
  });

  it('exportObligations GET blob without paging params', () => {
    service.exportObligations({ page: 2, size: 50, complianceState: 'AT_RISK' }).subscribe();
    const req = http.expectOne(
      (r) => r.method === 'GET' && r.url.includes('/compliance/obligations/export.csv'),
    );
    expect(req.request.params.has('page')).toBe(false);
    expect(req.request.params.get('complianceState')).toBe('AT_RISK');
    req.flush(new Blob(['a,b']));
  });
});