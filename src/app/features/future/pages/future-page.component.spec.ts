import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { FutureModeService } from '../../../core/future/future-mode.service';
import type { EmployeeRiskDto } from '../models/future.models';
import {
  MOCK_FORESIGHT,
  MOCK_TIMELINE,
  authServiceStub,
  settle,
} from '../testing/future-spec.helpers';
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

  beforeEach(() => {
    localStorage.setItem('talentflow.locale', 'en');
    vi.stubGlobal('speechSynthesis', {
      getVoices: vi.fn(() => []),
      speak: vi.fn(),
      cancel: vi.fn(),
      addEventListener: vi.fn(),
    });
    vi.stubGlobal('SpeechSynthesisUtterance', class {
      constructor(public text: string) {}
    });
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
  });

  async function createLoaded(): Promise<{
    fixture: ReturnType<typeof TestBed.createComponent<FuturePageComponent>>;
    cmp: FuturePageHost;
  }> {
    const fixture = TestBed.createComponent(FuturePageComponent);
    await settle(fixture);
    http.expectOne((r) => r.url.includes('/ai/foresight') && !r.url.includes('timeline')).flush(MOCK_FORESIGHT);
    http.expectOne((r) => r.url.includes('/ai/foresight/timeline')).flush(MOCK_TIMELINE);
    await settle(fixture);
    const cmp = fixture.componentInstance as unknown as FuturePageHost;
    return { fixture, cmp };
  }

  it(
    'loads foresight and timeline',
    async () => {
      const { fixture, cmp } = await createLoaded();
      const sig = fixture.componentInstance as unknown as FutureSignals;
      expect(sig.data()).toBeTruthy();
      cmp.load();
      http.expectOne((r) => r.url.includes('/ai/foresight') && !r.url.includes('timeline')).flush(MOCK_FORESIGHT);
      http.expectOne((r) => r.url.includes('/ai/foresight/timeline')).flush(MOCK_TIMELINE);
      await settle(fixture);
      http.verify();
    },
    15_000,
  );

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