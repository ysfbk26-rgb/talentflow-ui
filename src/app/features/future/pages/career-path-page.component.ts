import { DatePipe, DecimalPipe, isPlatformBrowser } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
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
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { FutureModeService } from '../../../core/future/future-mode.service';
import { AppIconComponent, ToastService } from '../../../shared/ui';
import { HowIKnowComponent } from '../../ai-assistant/components/how-i-know.component';
import type { AiAnswerDto } from '../../ai-assistant/models/ai.models';
import { AppFutureNavComponent } from '../components/future-nav.component';
import type { CareerPathDto, CareerStartDto, PathPhase, PathStepDto } from '../models/future.models';
import { ForesightApiService } from '../services/foresight-api.service';

const THINKING = [
  'Reading what has been learned so far…',
  'Matching the goal to a role blueprint…',
  'Picking courses from IFCAM, LinkedIn Learning and Pluralsight…',
  'Fitting it into the weeks ahead…',
];

const PROVIDERS: Readonly<Record<string, string>> = {
  IFCAM: 'IFCAM',
  LINKEDIN: 'LinkedIn Learning',
  PLURALSIGHT: 'Pluralsight',
};

/**
 * AI-written career path: type where you want to be ("I want to become a team lead") and get a personal route through
 * the catalogue, with readiness before and after, a week-by-week plan and one tap to send it to the inbox.
 */
@Component({
  selector: 'app-career-path-page',
  imports: [
    DatePipe,
    DecimalPipe,
    RouterLink,
    AppIconComponent,
    AppFutureNavComponent,
    HowIKnowComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './career-path-page.component.html',
  styleUrl: './career-path-page.component.scss',
})
export class CareerPathPageComponent {
  private readonly api = inject(ForesightApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly toasts = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  protected readonly auth = inject(AuthService);
  protected readonly future = inject(FutureModeService);
  private readonly goalInput = viewChild<ElementRef<HTMLInputElement>>('goalInput');
  private readonly resultEl = viewChild<ElementRef<HTMLElement>>('result');

  protected readonly start = signal<CareerStartDto | null>(null);
  protected readonly employeeId = signal<string | null>(null);
  protected readonly goal = signal('');
  protected readonly hours = signal(2);
  protected readonly loading = signal(false);
  protected readonly thinking = signal(0);
  protected readonly error = signal<string | null>(null);
  protected readonly path = signal<CareerPathDto | null>(null);
  protected readonly typed = signal('');
  /** The story as an assistant answer, so the shared "How I know" panel can show its facts and checks. */
  protected readonly storyAnswer = computed<AiAnswerDto | null>(() => {
    const p = this.path();
    if (!p?.storyGrounding) return null;
    return {
      interactionId: 'career-path-story',
      question: p.goal,
      answer: p.story.join(' '),
      refused: false,
      refusalReason: null,
      intent: 'CAREER_PATH_STORY',
      scope: p.self ? 'SELF' : 'TEAM',
      referenceDate: '',
      missingDataNoted: false,
      citations: [],
      askedAt: '',
      grounding: p.storyGrounding,
    };
  });
  protected readonly sending = signal(false);
  protected readonly sent = signal<string | null>(null);

  protected readonly hourOptions = [1, 2, 3, 5];
  protected readonly thinkingLines = THINKING;
  protected readonly providers = PROVIDERS;

  protected readonly forWhom = computed(() => {
    const s = this.start();
    return s && !s.self ? s.employeeName.split(/\s+/)[0] : null;
  });

  protected readonly grouped = computed(() => {
    const p = this.path();
    if (!p) return [];
    return p.phases.map((phase) => ({ phase, steps: p.steps.filter((s) => s.phase === phase.id) }));
  });

  /** Phase segments for the week strip, proportional to the weeks they cover. */
  protected readonly strip = computed(() => {
    const p = this.path();
    if (!p) return [];
    const total = Math.max(1, p.weeks);
    return p.phases.map((ph) => ({
      ...ph,
      left: ((ph.fromWeek - 1) / total) * 100,
      width: Math.max(6, ((ph.toWeek - ph.fromWeek + 1) / total) * 100),
    }));
  });

  private timers: ReturnType<typeof setTimeout>[] = [];

  constructor() {
    this.route.queryParamMap.pipe(takeUntilDestroyed()).subscribe((q) => {
      const employee = q.get('employee');
      const goal = q.get('goal');
      this.employeeId.set(employee);
      this.path.set(null);
      this.sent.set(null);
      this.error.set(null);
      this.api.careerStart(employee).subscribe({
        next: (s) => {
          this.start.set(s);
          if (goal) {
            this.goal.set(goal);
            this.run();
          }
        },
        error: (e: HttpErrorResponse) => this.error.set(this.message(e, 'This person could not be loaded.')),
      });
    });
    this.destroyRef.onDestroy(() => this.clearTimers());
  }

  protected onGoal(e: Event): void {
    this.goal.set((e.target as HTMLInputElement).value);
  }

  protected pick(goal: string): void {
    this.goal.set(goal);
    this.run();
  }

  protected setHours(h: number): void {
    this.hours.set(h);
    if (this.path()) this.run();
  }

  protected run(): void {
    const goal = this.goal().trim();
    if (!goal || this.loading()) return;
    this.loading.set(true);
    this.error.set(null);
    this.sent.set(null);
    this.thinking.set(0);
    this.clearTimers();
    const started = Date.now();
    for (let i = 1; i < THINKING.length; i++) {
      this.timers.push(setTimeout(() => this.thinking.set(i), i * 450));
    }
    this.api.careerPath({ goal, employeeId: this.employeeId(), hoursPerWeek: this.hours() }).subscribe({
      next: (p) => {
        // Let the "thinking" lines play a moment: the route reads better when it arrives, not when it blinks in.
        const wait = Math.max(0, 1400 - (Date.now() - started));
        this.timers.push(
          setTimeout(() => {
            this.clearTimers();
            this.loading.set(false);
            this.path.set(p);
            this.typeHeadline(p.headline);
            if (this.isBrowser) {
              setTimeout(() => this.resultEl()?.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
            }
          }, wait),
        );
      },
      error: (e: HttpErrorResponse) => {
        this.clearTimers();
        this.loading.set(false);
        this.error.set(this.message(e, 'The route could not be written right now.'));
      },
    });
  }

  protected send(): void {
    const p = this.path();
    if (!p || this.sending()) return;
    this.sending.set(true);
    this.api.sendCareerPath({ goal: p.goal, employeeId: this.employeeId(), hoursPerWeek: p.hoursPerWeek }).subscribe({
      next: (r) => {
        this.sending.set(false);
        this.sent.set(r.message);
        this.toasts.success('Career path', r.message);
      },
      error: (e: HttpErrorResponse) => {
        this.sending.set(false);
        this.toasts.error('Career path', this.message(e, 'It could not be sent.'));
      },
    });
  }

  protected again(): void {
    this.path.set(null);
    this.goal.set('');
    this.sent.set(null);
    setTimeout(() => this.goalInput()?.nativeElement.focus(), 0);
  }

  protected forMe(): void {
    void this.router.navigate(['/future/path']);
  }

  protected back(): void {
    void this.future.travel('present');
  }

  protected weeks(s: PathStepDto): string {
    return s.startWeek === s.endWeek ? `Week ${s.startWeek}` : `Weeks ${s.startWeek}–${s.endWeek}`;
  }

  protected duration(s: PathStepDto): string {
    if (!s.courseId) return 'Milestone';
    const m = Math.round(s.hours * 60);
    const text = m < 60 ? `${m} min` : `${Math.round(s.hours * 10) / 10} h`;
    return (s.hoursEstimated ? '≈ ' : '') + text;
  }

  protected phaseIcon(p: PathPhase): 'book-open' | 'layers' | 'award' {
    return p === 'foundation' ? 'book-open' : p === 'practice' ? 'layers' : 'award';
  }

  private typeHeadline(text: string): void {
    if (!this.isBrowser || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.typed.set(text);
      return;
    }
    this.typed.set('');
    let i = 0;
    const tick = () => {
      i = Math.min(text.length, i + 2);
      this.typed.set(text.slice(0, i));
      if (i < text.length) this.timers.push(setTimeout(tick, 16));
    };
    tick();
  }

  private clearTimers(): void {
    this.timers.forEach(clearTimeout);
    this.timers = [];
  }

  private message(e: HttpErrorResponse, fallback: string): string {
    const detail = (e.error as { detail?: string } | null)?.detail;
    return typeof detail === 'string' && detail ? detail : fallback;
  }
}
