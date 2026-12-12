import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { CatalogueApiService, type CourseWriteRequest } from './catalogue-api.service';

const BODY: CourseWriteRequest = {
  courseCode: 'C001',
  title: 'Title',
  description: null,
  category: 'Cat',
  provider: 'IFCAM',
  durationHours: 1,
  paid: false,
  costEur: 0,
  externalUrl: 'https://example.invalid',
};

describe('CatalogueApiService', () => {
  let service: CatalogueApiService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(CatalogueApiService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('courses issues GET with query params', () => {
    service.courses({ page: 0, size: 20, search: 'gdpr' }).subscribe();
    const req = http.expectOne(
      (r) => r.method === 'GET' && r.url.includes('/catalogue/courses'),
    );
    expect(req.request.params.get('page')).toBe('0');
    expect(req.request.params.get('search')).toBe('gdpr');
    req.flush({ content: [], page: 0, size: 20, totalElements: 0, totalPages: 0 });
  });

  it('course issues GET with encoded id', () => {
    service.course('id%2F1').subscribe();
    const req = http.expectOne(
      (r) => r.method === 'GET' && r.url.includes('/catalogue/courses/id%252F1'),
    );
    expect(req.request.method).toBe('GET');
    req.flush({ id: 'id%2F1', courseCode: 'C', title: 'T', provider: 'IFCAM' });
  });

  it('learningPaths issues GET', () => {
    service.learningPaths().subscribe();
    const req = http.expectOne(
      (r) => r.method === 'GET' && r.url.includes('/catalogue/learning-paths'),
    );
    expect(req.request.method).toBe('GET');
    req.flush([]);
  });

  it('createCourse issues POST', () => {
    service.createCourse(BODY).subscribe();
    const req = http.expectOne(
      (r) => r.method === 'POST' && r.url.includes('/catalogue/courses'),
    );
    expect(req.request.body).toEqual(BODY);
    req.flush({ id: 'c1', ...BODY, active: true });
  });

  it('updateCourse issues PUT with encoded id', () => {
    service.updateCourse('c%2F1', BODY).subscribe();
    const req = http.expectOne(
      (r) => r.method === 'PUT' && r.url.includes('/catalogue/courses/c%252F1'),
    );
    expect(req.request.method).toBe('PUT');
    req.flush({ id: 'c%2F1', ...BODY, active: true });
  });

  it('impact issues GET', () => {
    service.impact('c1').subscribe();
    const req = http.expectOne(
      (r) => r.method === 'GET' && r.url.includes('/catalogue/courses/c1/impact'),
    );
    expect(req.request.method).toBe('GET');
    req.flush({
      courseId: 'c1',
      assignedEmployees: 0,
      openObligations: 0,
      pendingRequests: 0,
      learningPaths: 0,
    });
  });

  it('setActive activates via POST', () => {
    service.setActive('c1', true).subscribe();
    const req = http.expectOne(
      (r) => r.method === 'POST' && r.url.includes('/catalogue/courses/c1/activate'),
    );
    expect(req.request.method).toBe('POST');
    req.flush({ id: 'c1', courseCode: 'C', active: true });
  });

  it('setActive deactivates via POST', () => {
    service.setActive('c1', false).subscribe();
    const req = http.expectOne(
      (r) => r.method === 'POST' && r.url.includes('/catalogue/courses/c1/deactivate'),
    );
    expect(req.request.method).toBe('POST');
    req.flush({ id: 'c1', courseCode: 'C', active: false });
  });

  it('enrol issues POST', () => {
    service.enrol('c1').subscribe();
    const req = http.expectOne(
      (r) => r.method === 'POST' && r.url.includes('/catalogue/courses/c1/enrol'),
    );
    expect(req.request.method).toBe('POST');
    req.flush({});
  });
});