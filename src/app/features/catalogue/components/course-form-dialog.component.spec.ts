import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import type { CourseDto } from '../models/catalogue.models';
import { stubHtmlDialog } from '../testing/dialog-polyfills';
import { CourseFormDialogComponent } from './course-form-dialog.component';

const COURSE: CourseDto = {
  id: 'c1',
  courseCode: 'C001',
  provider: 'IFCAM',
  providerName: 'IFCAM',
  providerContentId: null,
  title: 'Ethics',
  description: 'Desc',
  category: 'Core',
  durationHours: 2,
  costEur: 10,
  paid: true,
  active: true,
  externalUrl: 'https://example.invalid/c',
  urlProvenance: null,
};

async function settle(fixture: { detectChanges: () => void }): Promise<void> {
  for (let i = 0; i < 4; i++) {
    fixture.detectChanges();
    await new Promise((r) => setTimeout(r));
  }
}

describe('CourseFormDialogComponent', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.setItem('talentflow.locale', 'en');
    stubHtmlDialog();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
  });

  it('creates a course when the form is valid', async () => {
    const fixture = TestBed.createComponent(CourseFormDialogComponent);
    fixture.componentRef.setInput('open', true);
    fixture.componentRef.setInput('course', null);
    await settle(fixture);

    const cmp = fixture.componentInstance;
    const call = (method: string, ...args: unknown[]) =>
      (cmp as unknown as Record<string, (...a: unknown[]) => unknown>)[method](...args);

    (
      cmp as unknown as { form: { update: (fn: (f: Record<string, unknown>) => unknown) => void } }
    ).form.update((f) => ({
      ...f,
      courseCode: 'NEW1',
      title: 'New course',
      category: 'Cat',
      externalUrl: 'https://example.invalid/n',
    }));
    expect(call('valid')).toBe(true);

    call('patch', 'title', { target: { value: 'Updated title' } } as unknown as Event);
    call('patch', 'costEur', { target: { value: '99' } } as unknown as Event);
    call('togglePaid', { target: { checked: true } } as unknown as Event);
    call('save');
    const req = http.expectOne((r) => r.method === 'POST' && r.url.includes('/catalogue/courses'));
    req.flush({ ...COURSE, id: 'c2', courseCode: 'NEW1', title: 'Updated title' });
    await settle(fixture);
    http.verify();
  });

  it('updates a course and handles save errors', async () => {
    const fixture = TestBed.createComponent(CourseFormDialogComponent);
    fixture.componentRef.setInput('open', true);
    fixture.componentRef.setInput('course', COURSE);
    await settle(fixture);

    const cmp = fixture.componentInstance;
    const call = (method: string, ...args: unknown[]) =>
      (cmp as unknown as Record<string, (...a: unknown[]) => unknown>)[method](...args);

    call('save');
    http
      .expectOne((r) => r.method === 'PUT' && r.url.includes('/catalogue/courses/c1'))
      .flush(COURSE);
    await settle(fixture);

    call('save');
    http
      .expectOne((r) => r.method === 'PUT' && r.url.includes('/catalogue/courses/c1'))
      .flush('fail', { status: 400, statusText: 'Bad' });
    await settle(fixture);
    expect((cmp as unknown as { saving: () => boolean }).saving()).toBe(false);
    http.verify();
  });
});