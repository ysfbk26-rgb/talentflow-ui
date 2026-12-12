import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import type { AssignmentDto } from '../models/assignment.models';
import { MyLearningPanelComponent } from './my-learning-panel.component';

const PAGE = { content: [], page: 0, size: 20, totalElements: 0, totalPages: 0 };

const ASSIGNMENT = {
  id: 'a1',
  assignmentCode: 'A1',
  employee: { id: 'e1', fullName: 'Ada', email: null, businessUnitName: 'BU' },
  course: {
    id: 'c1',
    courseCode: 'C001',
    title: 'Ethics',
    provider: 'IFCAM',
    costEur: null,
    paid: false,
    active: true,
  },
  assignmentType: 'RECOMMENDATION',
  status: 'PENDING',
  recommendationResponse: null,
  assignedDate: '2026-01-01',
  targetDate: null,
  assignedByEmail: null,
  provenance: null,
  countsForCompliance: false,
  createdAt: null,
} satisfies AssignmentDto;

async function settle(fixture: { detectChanges: () => void }): Promise<void> {
  for (let i = 0; i < 4; i++) {
    fixture.detectChanges();
    await new Promise((r) => setTimeout(r));
  }
}

describe('MyLearningPanelComponent', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.setItem('talentflow.locale', 'en');
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
  });

  it('lists assignments and accepts recommendations', async () => {
    const fixture = TestBed.createComponent(MyLearningPanelComponent);
    fixture.componentRef.setInput('canAccept', true);
    await settle(fixture);
    const req1 = http.expectOne((r) => r.url.includes('/assignments'));
    expect(req1.request.method).toBe('GET');
    req1.flush({
      content: [ASSIGNMENT],
      page: 0,
      size: 20,
      totalElements: 1,
      totalPages: 1,
    });
    await settle(fixture);

    const cmp = fixture.componentInstance;
    const call = (method: string, ...args: unknown[]) =>
      (cmp as unknown as Record<string, (...a: unknown[]) => unknown>)[method](...args);

    call('onQueryChange', { pageIndex: 1, pageSize: 10, search: 'eth' });
    await settle(fixture);
    const req2 = http.expectOne((r) => r.url.includes('/assignments'));
    expect(req2.request.method).toBe('GET');
    req2.flush(PAGE);
    await settle(fixture);

    call('onTypeChange', { target: { value: 'MANDATORY' } } as unknown as Event);
    await settle(fixture);
    const req3 = http.expectOne((r) => r.url.includes('/assignments'));
    expect(req3.request.method).toBe('GET');
    req3.flush(PAGE);
    await settle(fixture);

    expect(() => http.verify()).not.toThrow();
  }, 20_000);

  it('accepts one assignment and accept-all', async () => {
    const fixture = TestBed.createComponent(MyLearningPanelComponent);
    fixture.componentRef.setInput('canAccept', true);
    await settle(fixture);
    const req1 = http.expectOne((r) => r.url.includes('/assignments'));
    expect(req1.request.method).toBe('GET');
    req1.flush({
      content: [ASSIGNMENT],
      page: 0,
      size: 20,
      totalElements: 1,
      totalPages: 1,
    });
    await settle(fixture);

    const cmp = fixture.componentInstance;
    const call = (method: string, ...args: unknown[]) =>
      (cmp as unknown as Record<string, (...a: unknown[]) => unknown>)[method](...args);

    call('accept', ASSIGNMENT);
    const req2 = http.expectOne(
      (r) => r.method === 'POST' && r.url.includes('/assignments/a1/accept'),
    );
    expect(req2.request.method).toBe('POST');
    req2.flush(ASSIGNMENT);
    await settle(fixture);
    const req3 = http.expectOne((r) => r.url.includes('/assignments'));
    expect(req3.request.method).toBe('GET');
    req3.flush(PAGE);
    await settle(fixture);

    call('acceptAll');
    const req4 = http.expectOne(
      (r) => r.method === 'POST' && r.url.includes('/assignments/accept-all'),
    );
    expect(req4.request.method).toBe('POST');
    req4.flush({ accepted: 1 });
    await settle(fixture);
    const req5 = http.expectOne((r) => r.url.includes('/assignments'));
    expect(req5.request.method).toBe('GET');
    req5.flush(PAGE);
    await settle(fixture);
    expect(() => http.verify()).not.toThrow();
  }, 20_000);

  it('clears acting state on accept error', async () => {
    const fixture = TestBed.createComponent(MyLearningPanelComponent);
    await settle(fixture);
    http.expectOne((r) => r.url.includes('/assignments')).flush(PAGE);
    await settle(fixture);

    const cmp = fixture.componentInstance;
    (cmp as unknown as Record<string, (...a: unknown[]) => unknown>)['accept'](ASSIGNMENT);
    http
      .expectOne((r) => r.url.includes('/accept'))
      .flush('err', { status: 500, statusText: 'Server Error' });
    await settle(fixture);
    expect((cmp as unknown as { acting: () => string | null }).acting()).toBe(null);
    http.verify();
  });
});