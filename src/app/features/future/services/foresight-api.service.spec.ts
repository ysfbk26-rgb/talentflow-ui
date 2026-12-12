import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_BASE_URL } from '../../../core/config/api.config';
import type { CareerPathRequest } from '../models/future.models';
import { MOCK_CAREER_PATH, MOCK_CONSTELLATION, MOCK_FORESIGHT, MOCK_TIMELINE } from '../testing/future-spec.helpers';
import { ForesightApiService } from './foresight-api.service';

describe('ForesightApiService', () => {
  const base = '/api/v1';
  let service: ForesightApiService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_BASE_URL, useValue: base },
      ],
    });
    service = TestBed.inject(ForesightApiService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('GET foresight', () => {
    service.foresight().subscribe((d) => expect(d.scope).toBe('TEAM'));
    const req = http.expectOne(`${base}/ai/foresight`);
    expect(req.request.method).toBe('GET');
    req.flush(MOCK_FORESIGHT);
  });

  it('GET brief', () => {
    service.brief().subscribe((b) => expect(b.grounding.engine).toBe('CLAUDE'));
    const req = http.expectOne(`${base}/ai/foresight/brief`);
    expect(req.request.method).toBe('GET');
    req.flush({
      sentences: ['One.'],
      grounding: { engine: 'CLAUDE', model: 'm', facts: [], citedFactIds: [], unverifiedNumbers: [], fallbackReason: null },
    });
  });

  it('GET why and executive summary', () => {
    service.why('e 1').subscribe();
    expect(http.expectOne(`${base}/ai/foresight/why/e%201`).request.method).toBe('GET');
    service.executiveSummary().subscribe();
    expect(http.expectOne(`${base}/ai/foresight/executive-summary`).request.method).toBe('GET');
  });

  it('GET timeline', () => {
    service.timeline().subscribe((d) => expect(d.points.length).toBeGreaterThan(0));
    const req = http.expectOne(`${base}/ai/foresight/timeline`);
    expect(req.request.method).toBe('GET');
    req.flush(MOCK_TIMELINE);
  });

  it('POST nudge', () => {
    service.nudge().subscribe((r) => expect(r.notified).toBe(3));
    const req = http.expectOne(`${base}/ai/foresight/nudge`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({});
    req.flush({ notified: 3, alreadyNotified: 0, targeted: 3, message: 'Sent' });
  });

  it('GET constellation', () => {
    service.constellation().subscribe((d) => expect(d.stars.length).toBeGreaterThan(0));
    const req = http.expectOne(`${base}/ai/constellation`);
    expect(req.request.method).toBe('GET');
    req.flush(MOCK_CONSTELLATION);
  });

  it('GET careerStart without employeeId', () => {
    service.careerStart().subscribe();
    const req = http.expectOne(`${base}/ai/career-path/start`);
    expect(req.request.method).toBe('GET');
    expect(req.request.params.has('employeeId')).toBe(false);
    req.flush({ employeeId: 'e1', employeeName: 'Ada', jobTitle: null, family: 'f', self: true, suggestions: [] });
  });

  it('GET careerStart with employeeId', () => {
    service.careerStart('e2').subscribe();
    const req = http.expectOne((r) => r.url === `${base}/ai/career-path/start`);
    expect(req.request.params.get('employeeId')).toBe('e2');
    req.flush({ employeeId: 'e2', employeeName: 'Grace', jobTitle: null, family: 'f', self: false, suggestions: [] });
  });

  it('POST careerPath', () => {
    const body: CareerPathRequest = { goal: 'lead', employeeId: 'e1', hoursPerWeek: 2 };
    service.careerPath(body).subscribe((p) => expect(p.goal).toBe('team lead'));
    const req = http.expectOne(`${base}/ai/career-path`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(body);
    req.flush(MOCK_CAREER_PATH);
  });

  it('POST sendCareerPath', () => {
    const body: CareerPathRequest = { goal: 'lead', hoursPerWeek: 2 };
    service.sendCareerPath(body).subscribe((r) => expect(r.sent).toBe(true));
    const req = http.expectOne(`${base}/ai/career-path/send`);
    expect(req.request.method).toBe('POST');
    req.flush({ sent: true, message: 'Inbox' });
  });
});