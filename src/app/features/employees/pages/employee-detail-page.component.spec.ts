import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { EmployeeDetailPageComponent } from './employee-detail-page.component';

const PROFILE = {
  id: 'e1',
  fullName: 'Ada Lovelace',
  employeeType: 'INTERNAL',
  businessUnit: { id: 'bu1', name: 'Analytics', ifcamStructureExternalId: null, supported: true },
  secondaryBusinessUnits: [],
  teamName: 'Data',
  jobTitle: 'Engineer',
  seniority: 'Senior',
  emailKlx: 'ada@example.invalid',
  manager: { id: 'm1', fullName: 'Grace Hopper', email: null },
  directReportCount: 0,
  active: true,
  invited: false,
  contractHistory: [],
  skills: [
    { skillId: 's1', name: 'Angular', categoryId: 'c1', categoryName: 'Frontend Development', proficiencyLevel: 'EXPERT' },
  ],
  skillsReviewedAt: null,
};

/** whenStable() would wait for the outstanding mock requests, so flush the effects and resources by hand. */
async function settle(fixture: Page['fixture']): Promise<void> {
  for (let i = 0; i < 3; i++) {
    fixture.detectChanges();
    await new Promise((resolve) => setTimeout(resolve));
  }
}

function page(): Page {
  const fixture = TestBed.createComponent(EmployeeDetailPageComponent);
  fixture.componentRef.setInput('id', 'e1');
  return { fixture, http: TestBed.inject(HttpTestingController) };
}

type Page = {
  fixture: ReturnType<typeof TestBed.createComponent<EmployeeDetailPageComponent>>;
  http: HttpTestingController;
};

describe('EmployeeDetailPageComponent', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
  });

  it('loads the profile, then the compliance, certification and finished-course KPIs', async () => {
    const { fixture, http } = page();
    await settle(fixture);
    http.expectOne((r) => r.url.endsWith('/employees/e1')).flush(PROFILE);
    await settle(fixture);

    http
      .expectOne((r) => r.url.endsWith('/compliance/employees/e1/summary'))
      .flush({
        referenceDate: '2026-12-10',
        obligationCount: 4,
        obligationsByStatus: { COMPLIANT: 3, AT_RISK: 0, NON_COMPLIANT: 1 },
        obligations: [
          {
            id: 'o1',
            trainingStatus: 'COMPLETED',
            complianceStatus: 'COMPLIANT',
            targetDate: '2026-01-01',
            sources: ['PIFOR'],
          },
          {
            id: 'o2',
            trainingStatus: 'NOT_STARTED',
            complianceStatus: 'NON_COMPLIANT',
            targetDate: '2026-06-01',
            sources: ['PIFOR'],
          },
          {
            id: 'o3',
            trainingStatus: 'NOT_STARTED',
            complianceStatus: 'AT_RISK',
            targetDate: '2027-06-01',
            sources: ['PIFOR'],
          },
        ],
        learningPaths: [],
      });
    http
      .expectOne((r) => r.url.endsWith('/certifications'))
      .flush({
        content: [
          { id: 'c1', validationState: 'VALIDATED', expiryStatus: 'VALID' },
          { id: 'c2', validationState: 'VALIDATED', expiryStatus: 'EXPIRED' },
          { id: 'c3', validationState: 'PENDING', expiryStatus: 'VALID' },
        ],
        page: 0,
        size: 100,
        totalElements: 3,
        totalPages: 1,
      });
    const finished = http.expectOne((r) => r.url.endsWith('/employees/e1/activities'));
    expect(finished.request.params.get('status')).toBe('COMPLETED');
    finished.flush({ content: [], page: 0, size: 1, totalElements: 7, totalPages: 7 });
    await settle(fixture);

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Ada Lovelace');
    expect(text).toContain('Grace Hopper');
    expect(text).toContain('Angular');
    expect(text).toContain('Not reviewed yet');
    const values = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('app-kpi-card .value'),
    ).map((el) => (el.textContent ?? '').replace(/\s+/g, ''));
    // compliance 3/4, finished 7, overdue 1 (o2 only), valid certifications 1
    expect(values).toEqual(['75%', '7', '1', '1']);
    http.verify();
  });

  it('shows a translated not-available state when the API hides the employee', async () => {
    const { fixture, http } = page();
    await settle(fixture);
    http
      .expectOne((r) => r.url.endsWith('/employees/e1'))
      .flush({ status: 404, code: 'resource-not-found' }, { status: 404, statusText: 'Not Found' });
    await settle(fixture);

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Employee not available');
    expect((fixture.nativeElement as HTMLElement).querySelector('app-kpi-card')).toBeNull();
    http.verify();
  });
});
