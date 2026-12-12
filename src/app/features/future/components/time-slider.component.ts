import { DatePipe, DecimalPipe, isPlatformBrowser } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  PLATFORM_ID,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import type { EmployeeRiskDto, TimelineDto, TimelinePointDto } from '../models/future.models';

const W = 900;
const H = 200;
const PAD_TOP = 12;

/**
 * Time machine: drag from today to +90 days and watch the expected compliance rate, the people expected to be
 * non-compliant and the deadlines that will have passed. A toggle overlays "what if we remind everyone today".
 */
@Component({
  selector: 'app-time-slider',
  imports: [DatePipe, DecimalPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './time-slider.component.html',
  styleUrl: './time-slider.component.scss',
})
export class AppTimeSliderComponent {
  readonly timeline = input.required<TimelineDto>();
  readonly risks = input<readonly EmployeeRiskDto[]>([]);
  readonly isSelf = input(false);
  /** Emits the selected day (0..90) so the page can tint its sky. */
  readonly dayChange = output<number>();

  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private playTimer: ReturnType<typeof setInterval> | null = null;

  protected readonly day = signal(0);
  protected readonly nudged = signal(false);
  protected readonly playing = signal(false);

  protected readonly max = computed(() => this.timeline().points.length - 1);
  protected readonly point = computed<TimelinePointDto>(
    () => this.timeline().points[Math.min(this.day(), this.max())],
  );
  protected readonly today = computed(() => this.timeline().points[0]);

  protected readonly rate = computed(() => {
    const p = this.point();
    return this.nudged() ? p.complianceRateNudged : p.complianceRate;
  });
  protected readonly nonCompliant = computed(() => {
    const p = this.point();
    return this.nudged() ? p.nonCompliantNudged : p.nonCompliant;
  });
  /** Percentage points gained by reminding everyone today, at the selected day. */
  protected readonly gain = computed(() => {
    const p = this.point();
    return (p.complianceRateNudged ?? 0) - (p.complianceRate ?? 0);
  });
  protected readonly peopleSaved = computed(() => this.point().nonCompliant - this.point().nonCompliantNudged);
  protected readonly trend = computed(() => {
    const now = this.today().complianceRate ?? 0;
    const then = this.rate() ?? 0;
    return then - now;
  });

  /** Upper bound of the y axis: the highest value rounded up to the next 5, at least 10. */
  private readonly yMax = computed(() => {
    const pts = this.timeline().points;
    const top = Math.max(...pts.map((p) => Math.max(p.complianceRate ?? 0, p.complianceRateNudged ?? 0)));
    return Math.max(10, Math.ceil((top * 1.15) / 5) * 5);
  });
  protected readonly yTicks = computed(() => {
    const m = this.yMax();
    return [0, m / 2, m].map((v) => ({ v, y: this.y(v) }));
  });

  protected readonly baselinePath = computed(() => this.path((p) => p.complianceRate));
  protected readonly baselineArea = computed(() => this.area((p) => p.complianceRate));
  protected readonly nudgedPath = computed(() => this.path((p) => p.complianceRateNudged));
  protected readonly nudgedArea = computed(() => this.area((p) => p.complianceRateNudged));
  protected readonly cursorX = computed(() => this.x(this.day()));
  protected readonly cursorY = computed(() => this.y(this.rate() ?? 0));

  /** Deadlines that fall between today and the selected day, most at risk first. */
  protected readonly slipping = computed(() => {
    const d = this.day();
    return this.risks()
      .filter((r) => r.driver.daysLeft != null && r.driver.daysLeft >= 0 && r.driver.daysLeft < d)
      .sort((a, b) => b.score - a.score);
  });

  protected readonly W = W;
  protected readonly H = H;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.stop());
  }

  protected onInput(event: Event): void {
    this.stop();
    this.setDay(Number((event.target as HTMLInputElement).value));
  }

  protected toggleNudge(): void {
    this.nudged.update((v) => !v);
  }

  /** Plays the next 90 days in about four seconds. */
  protected play(): void {
    if (!this.isBrowser) return;
    if (this.playing()) {
      this.stop();
      return;
    }
    if (this.day() >= this.max()) this.setDay(0);
    this.playing.set(true);
    this.playTimer = setInterval(() => {
      const next = this.day() + 1;
      this.setDay(next);
      if (next >= this.max()) this.stop();
    }, 45);
  }

  private stop(): void {
    if (this.playTimer) clearInterval(this.playTimer);
    this.playTimer = null;
    this.playing.set(false);
  }

  private setDay(d: number): void {
    this.day.set(Math.max(0, Math.min(this.max(), d)));
    this.dayChange.emit(this.day());
  }

  protected when(day: number): string {
    return day === 0 ? 'Today' : `+${day} day${day === 1 ? '' : 's'}`;
  }

  protected short(title: string): string {
    const i = title.lastIndexOf(' / ');
    return i > 0 ? title.slice(i + 3) : title;
  }

  private x(day: number): number {
    return (day / Math.max(1, this.max())) * W;
  }

  private y(v: number): number {
    return H - (v / this.yMax()) * (H - PAD_TOP);
  }

  private path(pick: (p: TimelinePointDto) => number | null): string {
    return this.timeline()
      .points.map((p, i) => `${i === 0 ? 'M' : 'L'}${this.x(p.day).toFixed(1)},${this.y(pick(p) ?? 0).toFixed(1)}`)
      .join(' ');
  }

  private area(pick: (p: TimelinePointDto) => number | null): string {
    return `${this.path(pick)} L${W},${H} L0,${H} Z`;
  }
}
