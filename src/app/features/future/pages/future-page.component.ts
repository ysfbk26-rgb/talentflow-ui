import { DatePipe, DecimalPipe, isPlatformBrowser } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  PLATFORM_ID,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { ROLE_LABELS } from '../../../core/auth/auth.models';
import { AuthService } from '../../../core/auth/auth.service';
import { FutureModeService } from '../../../core/future/future-mode.service';
import { AppIconComponent, ToastService } from '../../../shared/ui';
import { HowIKnowComponent } from '../../ai-assistant/components/how-i-know.component';
import { VoiceMicComponent } from '../../ai-assistant/components/voice-mic.component';
import type { AiAnswerDto } from '../../ai-assistant/models/ai.models';
import { SUGGESTED_PROMPTS } from '../../ai-assistant/pages/suggested-prompts';
import { AiApiService } from '../../ai-assistant/services/ai-api.service';
import { AppBriefPlayerComponent, type BriefAuthor } from '../components/brief-player.component';
import { AppFutureNavComponent } from '../components/future-nav.component';
import { AppTimeSliderComponent } from '../components/time-slider.component';
import type {
  BriefDto,
  EmployeeRiskDto,
  ForesightDto,
  RiskLevel,
  TimelineDto,
} from '../models/future.models';
import { ForesightApiService } from '../services/foresight-api.service';
import { VoiceBriefService } from '../services/voice-brief.service';

type Filter = 'ALL' | RiskLevel;

const LEVEL_LABELS: Readonly<Record<RiskLevel, string>> = {
  HIGH: 'Likely to miss',
  MEDIUM: 'Watch',
  LOW: 'On pace',
  OVERDUE: 'Already overdue',
};

const PAGE = 12;

/**
 * Future mode: one AI sentence that says what to do next, a predictive "likely to miss" forecast with plain reasons,
 * and an ask-anything bar on the existing grounded assistant. Same API, same role scoping as the classic app.
 */
@Component({
  selector: 'app-future-page',
  imports: [
    DatePipe,
    DecimalPipe,
    AppIconComponent,
    AppTimeSliderComponent,
    AppBriefPlayerComponent,
    AppFutureNavComponent,
    HowIKnowComponent,
    VoiceMicComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './future-page.component.html',
  styleUrl: './future-page.component.scss',
})
export class FuturePageComponent {
  private readonly api = inject(ForesightApiService);
  private readonly ai = inject(AiApiService);
  private readonly toasts = inject(ToastService);
  protected readonly auth = inject(AuthService);
  protected readonly future = inject(FutureModeService);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly forecastEl = viewChild<ElementRef<HTMLElement>>('forecast');
  private readonly askInput = viewChild<ElementRef<HTMLInputElement>>('askInput');

  protected readonly voice = inject(VoiceBriefService);

  protected readonly data = signal<ForesightDto | null>(null);
  protected readonly timeline = signal<TimelineDto | null>(null);
  /** Brief written by Claude, prefetched after the page loads; until it arrives the rule-based brief is used. */
  protected readonly aiBrief = signal<BriefDto | null>(null);
  /** Who wrote the brief that is playing, shown in the player. */
  protected readonly briefBy = signal<BriefAuthor | null>(null);
  /** Day picked on the time slider (0..90): tints the sky as you travel further. */
  protected readonly skyDay = signal(0);
  protected readonly loading = signal(true);
  protected readonly failed = signal(false);

  protected readonly acting = signal(false);
  protected readonly actResult = signal<string | null>(null);

  protected readonly question = signal('');
  protected readonly asking = signal(false);
  protected readonly answer = signal<AiAnswerDto | null>(null);

  /** "Why?" on risk rows: which row is open, which is loading, and the explanations fetched so far. */
  protected readonly whyOpen = signal<string | null>(null);
  protected readonly whyLoading = signal<string | null>(null);
  protected readonly whyAnswers = signal<Readonly<Record<string, AiAnswerDto>>>({});

  protected readonly filter = signal<Filter>('ALL');
  protected readonly limit = signal(PAGE);
  protected readonly highlight = signal(false);

  protected readonly levelLabels = LEVEL_LABELS;
  protected readonly firstName = computed(() => this.auth.displayName().split(/[\s.@]+/)[0] ?? '');
  protected readonly roleLabel = computed(() => {
    const role = this.auth.activeRole();
    return role ? ROLE_LABELS[role] : '';
  });
  protected readonly greeting = computed(() => {
    const h = new Date().getHours();
    return h < 5
      ? 'Still up'
      : h < 12
        ? 'Good morning'
        : h < 18
          ? 'Good afternoon'
          : 'Good evening';
  });
  protected readonly prompts = computed(() => {
    const role = this.auth.activeRole();
    return role ? SUGGESTED_PROMPTS[role].slice(0, 3) : [];
  });
  protected readonly isSelf = computed(() => this.data()?.scope === 'SELF');

  protected readonly filters = computed(() => {
    const levels = this.data()?.riskLevels;
    if (!levels) return [];
    const all = (Object.values(levels) as number[]).reduce((a, b) => a + b, 0);
    return [
      { key: 'ALL' as Filter, label: 'Everyone', count: all },
      { key: 'HIGH' as Filter, label: LEVEL_LABELS.HIGH, count: levels.HIGH },
      { key: 'MEDIUM' as Filter, label: LEVEL_LABELS.MEDIUM, count: levels.MEDIUM },
      { key: 'OVERDUE' as Filter, label: LEVEL_LABELS.OVERDUE, count: levels.OVERDUE },
    ].filter((f) => f.key === 'ALL' || f.count > 0);
  });

  protected readonly filtered = computed<EmployeeRiskDto[]>(() => {
    const rows = this.data()?.risks ?? [];
    const f = this.filter();
    return f === 'ALL' ? rows : rows.filter((r) => r.level === f);
  });
  protected readonly visible = computed(() => this.filtered().slice(0, this.limit()));

  /** Compliance ring: share of the circle, 0..1. */
  protected readonly ring = computed(() => {
    const rate = this.data()?.pulse.complianceRate;
    return rate == null ? 0 : Math.max(0, Math.min(1, rate / 100));
  });

  constructor() {
    this.load();
    inject(DestroyRef).onDestroy(() => this.voice.stop());
  }

  protected load(): void {
    this.loading.set(true);
    this.failed.set(false);
    this.aiBrief.set(null);
    this.api.foresight().subscribe({
      next: (d) => {
        this.data.set(d);
        this.filter.set(d.riskLevels.HIGH > 0 && d.scope !== 'SELF' ? 'HIGH' : 'ALL');
        this.loading.set(false);
        this.api.brief().subscribe({
          next: (b) => this.aiBrief.set(b),
          error: () => this.aiBrief.set(null),
        });
      },
      error: () => {
        this.loading.set(false);
        this.failed.set(true);
      },
    });
    this.api
      .timeline()
      .subscribe({ next: (t) => this.timeline.set(t), error: () => this.timeline.set(null) });
  }

  /** Plays the ~30 second spoken brief for the session's role. */
  protected playBrief(): void {
    const d = this.data();
    if (!d) return;
    const ai = this.aiBrief();
    const g = ai?.grounding;
    this.briefBy.set(
      g?.engine === 'CLAUDE'
        ? {
            label: `Written by Claude from ${g.citedFactIds.length} facts`,
            model: true,
            title: `${g.model ?? 'Claude'}: every number comes from TalentFlow's own calculations`,
          }
        : { label: 'Rule-based brief', model: false, title: g?.fallbackReason ?? 'Written from templates' },
    );
    const sentences = ai?.sentences.length ? ai.sentences : d.brief;
    this.voice.play([`${this.greeting()}, ${this.firstName()}.`, ...sentences]);
  }

  protected briefAction(): string | null {
    const a = this.data()?.nextAction;
    return a && a.actionKind !== 'NONE' ? a.actionLabel : null;
  }

  /** Opens (or closes) the plain-words explanation of one person's score; fetched once per person. */
  protected toggleWhy(r: EmployeeRiskDto): void {
    const id = r.employeeId;
    if (this.whyOpen() === id) {
      this.whyOpen.set(null);
      return;
    }
    this.whyOpen.set(id);
    if (this.whyAnswers()[id] || this.whyLoading() === id) return;
    this.whyLoading.set(id);
    this.api.why(id).subscribe({
      next: (a) => {
        this.whyAnswers.update((m) => ({ ...m, [id]: a }));
        this.whyLoading.set(null);
      },
      error: () => {
        this.whyLoading.set(null);
        this.whyOpen.set(null);
        this.toasts.error('This score could not be explained', 'Please try again.');
      },
    });
  }

  protected back(): void {
    this.voice.stop();
    void this.future.travel('present');
  }

  protected doIt(): void {
    const action = this.data()?.nextAction;
    if (!action || this.acting()) return;
    if (action.actionKind === 'NUDGE') {
      this.acting.set(true);
      this.api.nudge().subscribe({
        next: (r) => {
          this.acting.set(false);
          this.actResult.set(r.message);
          this.toasts.success('Done', r.message);
        },
        error: () => {
          this.acting.set(false);
          this.toasts.error('The reminders could not be sent', 'Please try again.');
        },
      });
      return;
    }
    if (action.actionRoute) {
      void this.future.travel('present', action.actionRoute);
    }
  }

  protected showMe(): void {
    const route = this.data()?.nextAction.showRoute;
    if (route && route.startsWith('/')) {
      void this.future.travel('present', route);
      return;
    }
    const levels = this.data()?.riskLevels;
    if (levels && levels.HIGH > 0 && !this.isSelf()) this.filter.set('HIGH');
    this.limit.set(PAGE);
    const el = this.forecastEl()?.nativeElement;
    if (el && this.isBrowser) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      this.highlight.set(true);
      setTimeout(() => this.highlight.set(false), 1600);
    }
  }

  protected setFilter(f: Filter): void {
    this.filter.set(f);
    this.limit.set(PAGE);
  }

  protected more(): void {
    this.limit.update((n) => n + PAGE);
  }

  protected onQuestion(event: Event): void {
    this.question.set((event.target as HTMLInputElement).value);
  }

  protected ask(text = this.question()): void {
    const q = text.trim();
    if (!q || this.asking()) return;
    this.question.set(q);
    if (this.future.handlePhrase(q)) {
      this.question.set('');
      return;
    }
    this.asking.set(true);
    this.ai.ask(q).subscribe({
      next: (a) => {
        this.asking.set(false);
        this.answer.set(a);
      },
      error: () => {
        this.asking.set(false);
        this.toasts.error('The assistant could not answer', 'Please try again.');
      },
    });
  }

  protected clearAnswer(): void {
    this.answer.set(null);
    this.question.set('');
    this.askInput()?.nativeElement.focus();
  }

  protected dueText(r: EmployeeRiskDto): string {
    const d = r.driver.daysLeft;
    if (d == null) return 'overdue';
    if (d < 0) return `${-d} day${d === -1 ? '' : 's'} late`;
    if (d === 0) return 'due today';
    return `due in ${d} day${d === 1 ? '' : 's'}`;
  }

  /** Bilingual catalogue titles read "French / English": show the English half. */
  protected short(title: string): string {
    const i = title.lastIndexOf(' / ');
    return i > 0 ? title.slice(i + 3) : title;
  }

  protected initials(name: string): string {
    return name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p.charAt(0).toUpperCase())
      .join('');
  }

  /** Stroke offset of a score ring with a circumference of 100. */
  protected dash(score: number): string {
    return `${Math.max(2, Math.min(100, score))} 100`;
  }
}
