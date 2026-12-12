import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import type { CourseDto } from '../models/catalogue.models';
import { RetireCourseDialogComponent } from './retire-course-dialog.component';

const COURSE: CourseDto = {
  id: 'c1',
  courseCode: 'C001',
  provider: 'IFCAM',
  providerName: 'IFCAM',
  providerContentId: null,
  title: 'Ethics',
  description: null,
  category: 'Core',
  durationHours: 2,
  costEur: null,
  paid: false,
  active: true,
  externalUrl: null,
  urlProvenance: null,
};

async function settle(fixture: { detectChanges: () => void }): Promise<void> {
  for (let i = 0; i < 4; i++) {
    fixture.detectChanges();
    await new Promise((r) => setTimeout(r));
  }
}

describe('RetireCourseDialogComponent', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
  });

  it('loads impact figures when a course is set', async () => {
    const fixture = TestBed.createComponent(RetireCourseDialogComponent);
    fixture.componentRef.setInput('course', COURSE);
    const confirmed: CourseDto[] = [];
    fixture.componentInstance.confirmed.subscribe((c) => confirmed.push(c));
    await settle(fixture);

    http
      .expectOne((r) => r.url.includes('/catalogue/courses/c1/impact'))
      .flush({
        courseId: 'c1',
        assignedEmployees: 3,
        openObligations: 2,
        pendingRequests: 1,
        learningPaths: 4,
      });
    await settle(fixture);

    const cmp = fixture.componentInstance;
    const figures = (
      cmp as unknown as { figures: () => { value?: number }[] }
    ).figures();
    expect(figures[0]?.value).toBe(3);

    (cmp as unknown as { figures: () => unknown }).figures;
    fixture.componentRef.setInput('busy', true);
    await settle(fixture);
    http.verify();
  });

  it('clears loading when impact fails', async () => {
    const fixture = TestBed.createComponent(RetireCourseDialogComponent);
    fixture.componentRef.setInput('course', COURSE);
    await settle(fixture);
    http
      .expectOne((r) => r.url.includes('/impact'))
      .flush('err', { status: 500, statusText: 'Server Error' });
    await settle(fixture);
    expect(
      (fixture.componentInstance as unknown as { loading: () => boolean }).loading(),
    ).toBe(false);
    http.verify();
  });
});