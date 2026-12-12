import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { FutureModeService } from '../../../core/future/future-mode.service';
import type { BriefDto, EmployeeRiskDto } from '../models/future.models';
import {
  MOCK_FORESIGHT,
  MOCK_TIMELINE,
  authServiceStub,
  settle,
} from '../testing/future-spec.helpers';
import { VoiceBriefService } from '../services/voice-brief.service';
import { FuturePageComponent } from './future-page.component';

type FuturePageHost = {
  load(): void;
  playBrief(): void;
  briefAction(): string | null;
  back(): void;
  doIt(): void;
  showMe(): void;
  setFilter(f: 'ALL' | 'HIGH' | 'MEDIUM' | 'LOW' | 'OVERDUE'): void;
  more(): void;
  ask(text?: string): void;
  clearAnswer(): void;
  dueText(r: EmployeeRiskDto): string;
  short(title: string): string;
  initials(name: string): string;
  dash(score: number): string;
};

type FutureSignals = {
  data(): unknown;
  filter(): string;
  limit(): number;
  answer(): unknown;
};

describe('FuturePageComponent', () => {
  let http: HttpTestingController;
  let brief: BriefDto;

  beforeEach(() => {
    localStorage.setItem('talentflow.locale', 'en');
    vi.stubGlobal('speechSynthesis', {
      getVoices: vi.fn(() => []),
      speak: vi.fn(),
      cancel: vi.fn(),
      addEventListener: vi.fn(),
    });
    vi.stubGlobal(
      'SpeechSynthesisUtterance',
      class {
        constructor(public text: string) {}
      },
    );
    Element.prototype.scrollIntoView = vi.fn();

    TestBed.configureTestingModule({
      imports: [FuturePageComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: authServiceStub() },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    brief = {
      sentences: ['Two people may miss a deadline.', 'Tap do it, and I will send the reminders.'],
      grounding: {
        engine: 'CLAUDE',
        model: 'claude-sonnet-5-5',
        facts: [],
        citedFactIds: ['S1', 'F1', 'F3'],
        unverifiedNumbers: [],
        fallbackReason: null,
      },
    };
  });

  async function createLoaded(): Promise<{
    fixture: ReturnType<typeof TestBed.createComponent<FuturePageComponent>>;
    cmp: FuturePageHost;
  }> {
    const fixture = TestBed.createComponent(FuturePageComponent);
    await settle(fixture);
    http.expectOne((r) => r.url.endsWith('/ai/foresight')).flush(MOCK_FORESIGHT);
    http.expectOne((r) => r.url.includes('/ai/foresight/timeline')).flush(MOCK_TIMELINE);
    http.expectOne((r) => r.url.includes('/ai/foresight/brief')).flush(brief);
    await settle(fixture);
    const cmp = fixture.componentInstance as unknown as FuturePageHost;
    return { fixture, cmp };
  }

  it('loads foresight and timeline', async () => {
    const { fixture, cmp } = await createLoaded();
    const sig = fixture.componentInstance as unknown as FutureSignals;
    expect(sig.data()).toBeTruthy();
    cmp.load();
    http.expectOne((r) => r.url.endsWith('/ai/foresight')).flush(MOCK_FORESIGHT);
    http.expectOne((r) => r.url.includes('/ai/foresight/timeline')).flush(MOCK_TIMELINE);
    http.expectOne((r) => r.url.includes('/ai/foresight/brief')).flush(brief);
    await settle(fixture);
    http.verify();
  }, 15_000);

  it('plays the brief and formats helper text', async () => {
    const { cmp } = await createLoaded();
    cmp.playBrief();
    expect(cmp.briefAction()).toBe('Send reminders');
    const risk = MOCK_FORESIGHT.risks[0];
    expect(cmp.dueText({ ...risk, driver: { ...risk.driver, daysLeft: 8 } })).toBe('due in 8 days');
    expect(cmp.dueText({ ...risk, driver: { ...risk.driver, daysLeft: 0 } })).toBe('due today');
    expect(cmp.dueText({ ...risk, driver: { ...risk.driver, daysLeft: -2 } })).toBe('2 days late');
    expect(cmp.dueText({ ...risk, driver: { ...risk.driver, daysLeft: null } })).toBe('overdue');
    expect(cmp.short('Formation / Ethics')).toBe('Ethics');
    expect(cmp.initials('Ada Lovelace')).toBe('AL');
    expect(cmp.dash(150)).toBe('100 100');
    expect(cmp.dash(0)).toBe('2 100');
  });

  it('plays the brief Claude wrote and says so', async () => {
    const { fixture, cmp } = await createLoaded();
    const voice = TestBed.inject(VoiceBriefService);
    const play = vi.spyOn(voice, 'play');
    cmp.playBrief();
    expect(play).toHaveBeenCalledWith([expect.stringContaining(','), ...brief.sentences]);
    await settle(fixture);
    expect((fixture.nativeElement as HTMLElement).textContent).toContain(
      'Written by Claude from 3 facts',
    );
  });

  it('falls back to the rule-based brief when the model did not write one', async () => {
    brief = {
      sentences: MOCK_FORESIGHT.brief,
      grounding: { ...brief.grounding, engine: 'RULES', fallbackReason: 'no ANTHROPIC_API_KEY' },
    };
    const { fixture, cmp } = await createLoaded();
    const play = vi.spyOn(TestBed.inject(VoiceBriefService), 'play');
    cmp.playBrief();
    expect(play).toHaveBeenCalledWith([expect.any(String), ...MOCK_FORESIGHT.brief]);
    await settle(fixture);
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Rule-based brief');
  });

  it('explains a risk score on Why? and closes it again', async () => {
    const { fixture, cmp } = await createLoaded();
    const risk = MOCK_FORESIGHT.risks[0];
    const host = cmp as unknown as { toggleWhy(r: EmployeeRiskDto): void; whyOpen(): string | null };
    host.toggleWhy(risk);
    const ANSWER_TEXT = 'The deadline is close and little is done.';
    http
      .expectOne((r) => r.url.endsWith('/ai/foresight/why/' + risk.employeeId))
      .flush({
          interactionId: 'x',
          question: 'q',
          answer: ANSWER_TEXT,
          refused: false,
          refusalReason: null,
          intent: 'INTENT',
          scope: 'TEAM',
          referenceDate: '2026-06-30',
          missingDataNoted: false,
          citations: [],
          askedAt: '2026-06-30T10:00:00Z',
          grounding: {
            engine: 'CLAUDE',
            model: 'claude-sonnet-5-5',
            facts: [],
            citedFactIds: ['F1'],
            unverifiedNumbers: [],
            fallbackReason: null,
          },
        });
    await settle(fixture);
    expect((fixture.nativeElement as HTMLElement).textContent).toContain(ANSWER_TEXT);
    host.toggleWhy(risk);
    expect(host.whyOpen()).toBeNull();
    host.toggleWhy(risk);
    http.expectNone((r) => r.url.includes('/ai/foresight/why/'));
  });

  it('filters risks and pages more rows', async () => {
    const { fixture, cmp } = await createLoaded();
    const sig = fixture.componentInstance as unknown as FutureSignals;
    expect(sig.filter()).toBe('HIGH');
    cmp.setFilter('ALL');
    expect(sig.filter()).toBe('ALL');
    cmp.more();
    expect(sig.limit()).toBeGreaterThan(12);
  });

  it('nudges on doIt and showMe scrolls forecast', async () => {
    const { cmp } = await createLoaded();
    cmp.doIt();
    const nudge = http.expectOne((r) => r.url.includes('/ai/foresight/nudge'));
    nudge.flush({ notified: 2, alreadyNotified: 0, targeted: 2, message: 'Reminders sent' });
    await settle({ detectChanges: () => undefined });
    cmp.showMe();
    expect(Element.prototype.scrollIntoView).toHaveBeenCalled();
  });

  it('asks the assistant and clears the answer', async () => {
    const { fixture, cmp } = await createLoaded();
    cmp.ask('How is compliance?');
    const ask = http.expectOne((r) => r.url.includes('/ai/ask'));
    expect(ask.request.body).toEqual({ question: 'How is compliance?' });
    ask.flush({ answer: 'Fine', citations: [], method: 'test' });
    await settle(fixture);
    cmp.clearAnswer();
    expect((fixture.componentInstance as unknown as FutureSignals).answer()).toBeNull();
  });

  it('back stops voice and starts travel home', async () => {
    const { cmp } = await createLoaded();
    const future = TestBed.inject(FutureModeService);
    const travel = vi.spyOn(future, 'travel').mockResolvedValue();
    cmp.back();
    expect(travel).toHaveBeenCalledWith('present');
  });
});
