import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { AppButtonComponent, AppIconComponent, AppModalComponent } from '../../../shared/ui';
import { CourseDto, CourseImpactDto } from '../models/catalogue.models';
import { CatalogueApiService } from '../services/catalogue-api.service';

/**
 * AT10: confirm before a course is retired (deactivated). Shows what stays in flight so the
 * Training user knows nothing in progress is lost, and what stops (new enrolment, new assignments).
 */
@Component({
  selector: 'app-retire-course-dialog',
  imports: [AppButtonComponent, AppIconComponent, AppModalComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-modal
      size="sm"
      [open]="!!course()"
      [title]="'Retire “' + (course()?.title ?? '') + '”?'"
      [description]="
        (course()?.courseCode ?? '') +
        ' will be closed to new enrolment and new assignments. Nothing already in progress is lost.'
      "
      (closed)="closed.emit()"
    >
      <div class="impact" aria-live="polite">
        @for (item of figures(); track item.label) {
          <div class="impact__item">
            @if (loading()) {
              <span class="skeleton impact__value"></span>
            } @else {
              <span class="impact__value">{{ item.value ?? '–' }}</span>
            }
            <span class="impact__label">{{ item.label }}</span>
          </div>
        }
      </div>
      <ul class="effects">
        <li class="effects__keep">
          <app-icon name="check-circle" [size]="16" /> Target dates, progress and history are kept
        </li>
        <li class="effects__keep">
          <app-icon name="check-circle" [size]="16" /> You can reactivate it at any time
        </li>
        <li class="effects__stop">
          <app-icon name="lock" [size]="16" /> Employees can't self-enrol or be newly assigned
        </li>
      </ul>
      <div modal-footer class="cluster">
        <button appButton variant="secondary" type="button" (click)="closed.emit()">Cancel</button>
        <button
          appButton
          variant="danger"
          type="button"
          [loading]="busy()"
          (click)="confirmed.emit(course()!)"
        >
          Retire course
        </button>
      </div>
    </app-modal>
  `,
  styles: `
    .impact {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: var(--space-2);
      margin-bottom: var(--space-4);
    }
    .impact__item {
      display: flex;
      flex-direction: column;
      gap: var(--space-0-5);
      padding: var(--space-3);
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-lg);
      background: color-mix(in srgb, var(--bg-surface, #fff) 60%, transparent);
    }
    .impact__value {
      font-size: var(--text-xl);
      font-weight: var(--font-weight-semibold);
      font-variant-numeric: tabular-nums;
      min-height: 1.75rem;
      min-width: 2.5rem;
    }
    .impact__label {
      font-size: var(--text-xs);
      color: var(--text-secondary);
    }
    .effects {
      display: flex;
      flex-direction: column;
      gap: var(--space-1-5, 0.375rem);
      font-size: var(--text-sm);
    }
    .effects li {
      display: flex;
      align-items: center;
      gap: var(--space-2);
    }
    .effects__keep app-icon {
      color: var(--color-success);
    }
    .effects__stop app-icon {
      color: var(--color-danger);
    }
  `,
})
export class RetireCourseDialogComponent {
  private readonly api = inject(CatalogueApiService);

  readonly course = input<CourseDto | null>(null);
  readonly busy = input(false);
  readonly closed = output<void>();
  readonly confirmed = output<CourseDto>();

  protected readonly impact = signal<CourseImpactDto | null>(null);
  protected readonly loading = signal(false);

  protected readonly figures = computed(() => {
    const i = this.impact();
    return [
      { label: 'employees assigned, kept', value: i?.assignedEmployees },
      { label: 'open obligations, kept', value: i?.openObligations },
      { label: 'pending requests, still go to approval', value: i?.pendingRequests },
      { label: 'learning paths use it', value: i?.learningPaths },
    ];
  });

  constructor() {
    effect((onCleanup) => {
      const course = this.course();
      this.impact.set(null);
      if (!course) return;
      this.loading.set(true);
      const sub = this.api.impact(course.id).subscribe({
        next: (impact) => {
          this.impact.set(impact);
          this.loading.set(false);
        },
        // The dialog still works without figures: the dashes show the counts are unknown.
        error: () => this.loading.set(false),
      });
      onCleanup(() => sub.unsubscribe());
    });
  }
}
