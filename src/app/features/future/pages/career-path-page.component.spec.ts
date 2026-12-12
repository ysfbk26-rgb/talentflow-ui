import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { FutureModeService } from '../../../core/future/future-mode.service';
import {
  MOCK_CAREER_PATH,
  MOCK_CAREER_START,
  authServiceStub,
  settle,
  stubMatchMedia,
} from '../testing/future-spec.helpers';
import { CareerPathPageComponent } from './career-path-page.component';

type CareerPathHost = {
  onGoal(e: Event): void;
  pick(goal: string): void;
  setHours(h: number): void;
  run(): void;
  send(): void;
  again(): void;
  forMe(): void;
  back(): void;
  weeks(s: (typeof MOCK_CAREER_PATH.steps)[0]): string;
  duration(s: (typeof MOCK_CAREER_PATH.steps)[0]): string;
  phaseIcon(p: 'foundation' | 'practice' | 'prove'): string;
};

type CareerSignals = {
  start(): unknown;
  path(): unknown;
};

describe('CareerPathPageComponent', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.setItem('talentflow.locale', 'en');
    stubMatchMedia(true);
    Element.prototype.scrollIntoView = vi.fn();
    TestBed.configureTestingModule({
      imports: [CareerPathPageComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: authServiceStub() },
        { provide: ActivatedRoute, useValue: { queryParamMap: of(convertToParamMap({})) } },
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  async function createStarted(): Promise<{
    fixture: ReturnType<typeof TestBed.createComponent<CareerPathPageComponent>>;
    cmp: CareerPathHost;
  }> {
    const fixture = TestBed.createComponent(CareerPathPageComponent);
    await settle(fixture);
    http.expectOne((r) => r.url.includes('/ai/career-path/start')).flush(MOCK_CAREER_START);
    await settle(fixture);
    return { fixture, cmp: fixture.componentInstance as unknown as CareerPathHost };
  }

  async function flushRun(cmp: CareerPathHost): Promise<void> {
    cmp.run();
    const pathReq = http.expectOne((r) => r.url.includes('/ai/career-path') && r.method === 'POST');
    pathReq.flush(MOCK_CAREER_PATH);
    await new Promise((r) => setTimeout(r, 1500));
  }

  it('loads career start metadata', async () => {
    const { fixture } = await createStarted();
    const sig = fixture.componentInstance as unknown as CareerSignals;
    expect(sig.start()).toBeTruthy();
  });

  it('runs a path for a typed or picked goal', async () => {
    const { fixture, cmp } = await createStarted();
    cmp.onGoal({ target: { value: 'team lead' } } as unknown as Event);
    await flushRun(cmp);
    await settle(fixture);
    expect((fixture.componentInstance as unknown as CareerSignals).path()).toBeTruthy();
    cmp.pick('leadership');
    await flushRun(cmp);
  }, 15_000);

  it('says Claude read the goal and shows How I know for the story', async () => {
    const { fixture, cmp } = await createStarted();
    cmp.onGoal({ target: { value: 'move into data' } } as unknown as Event);
    await flushRun(cmp);
    await settle(fixture);
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.goal-read--model')?.textContent).toContain('Claude read your goal');
    expect(el.querySelector('app-how-i-know')).not.toBeNull();
  }, 15_000);

  it('formats steps and icons', async () => {
    const { cmp } = await createStarted();
    const step = MOCK_CAREER_PATH.steps[0];
    const milestone = MOCK_CAREER_PATH.steps[1];
    expect(cmp.weeks(step)).toBe('Weeks 1–2');
    expect(cmp.weeks(milestone)).toBe('Week 12');
    expect(cmp.duration(step)).toContain('≈');
    expect(cmp.duration(milestone)).toBe('Milestone');
    expect(cmp.phaseIcon('foundation')).toBe('book-open');
    expect(cmp.phaseIcon('practice')).toBe('layers');
    expect(cmp.phaseIcon('prove')).toBe('award');
  });

  it('changes hours and sends the path', async () => {
    const { fixture, cmp } = await createStarted();
    cmp.pick('team lead');
    await flushRun(cmp);
    cmp.setHours(3);
    await flushRun(cmp);
    cmp.send();
    http
      .expectOne((r) => r.url.includes('/ai/career-path/send'))
      .flush({ sent: true, message: 'Sent to inbox' });
    cmp.again();
    expect((fixture.componentInstance as unknown as CareerSignals).path()).toBeNull();
  }, 20_000);

  it('navigates back to self and to the present', async () => {
    const { cmp } = await createStarted();
    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    cmp.forMe();
    expect(navigate).toHaveBeenCalledWith(['/future/path']);
    const future = TestBed.inject(FutureModeService);
    const travel = vi.spyOn(future, 'travel').mockResolvedValue();
    cmp.back();
    expect(travel).toHaveBeenCalledWith('present');
  });
});