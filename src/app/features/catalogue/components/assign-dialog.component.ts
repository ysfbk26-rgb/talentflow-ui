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
import { rxResource } from '@angular/core/rxjs-interop';
import { of } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { AppButtonComponent, AppModalComponent, ToastService } from '../../../shared/ui';
import { AssignmentsApiService } from '../../compliance/services/assignments-api.service';
import { EmployeeSummary } from '../../employees/models/employee.models';
import { EmployeesApiService } from '../../employees/services/employees-api.service';
import { CourseDto } from '../models/catalogue.models';

/** AT01: MANAGER assigns (mandatory, with target date) or recommends a course to a direct report. */
@Component({
  selector: 'app-assign-dialog',
  imports: [AppButtonComponent, AppModalComponent, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-modal
      [open]="course() !== null"
      [title]="'catalogue.assign.title' | t: { code: course()?.courseCode ?? '' }"
      [description]="course()?.title ?? ''"
      (closed)="closed.emit()"
    >
      <form class="stack" (submit)="$event.preventDefault(); save()">
        <div class="field">
          <label class="field__label" for="ad-employee">{{ 'catalogue.assign.directReport' | t }}</label>
          <select
            id="ad-employee"
            class="select"
            [value]="employeeId()"
            (change)="employeeId.set($any($event.target).value)"
          >
            <option value="">{{ 'catalogue.assign.selectEmployee' | t }}</option>
            @for (e of reports(); track e.id) {
              <option [value]="e.id">
                {{ e.fullName }}{{ e.jobTitle ? ' · ' + e.jobTitle : '' }}
              </option>
            }
          </select>
        </div>
        <div class="field">
          <span class="field__label">{{ 'common.type' | t }}</span>
          <div class="cluster">
            <label class="cluster" for="ad-rec">
              <input
                id="ad-rec"
                type="radio"
                name="ad-type"
                [checked]="type() === 'RECOMMENDED'"
                (change)="type.set('RECOMMENDED')"
              />
              {{ 'catalogue.assign.recommendOption' | t }}
            </label>
            <label class="cluster" for="ad-man">
              <input
                id="ad-man"
                type="radio"
                name="ad-type"
                [checked]="type() === 'MANDATORY'"
                (change)="type.set('MANDATORY')"
              />
              {{ 'common.mandatory' | t }}
            </label>
          </div>
        </div>
        @if (type() === 'MANDATORY') {
          <div class="field">
            <label class="field__label" for="ad-due">{{ 'common.targetDate' | t }}</label>
            <input
              id="ad-due"
              class="input"
              type="date"
              [min]="today"
              [value]="dueDate()"
              (input)="dueDate.set($any($event.target).value)"
            />
          </div>
        }
      </form>
      <div modal-footer class="cluster">
        <button appButton variant="ghost" type="button" (click)="closed.emit()">{{ 'common.cancel' | t }}</button>
        <button appButton type="button" [loading]="saving()" [disabled]="!valid()" (click)="save()">
          {{ (type() === 'MANDATORY' ? 'common.assign' : 'catalogue.assign.recommend') | t }}
        </button>
      </div>
    </app-modal>
  `,
})
export class AssignDialogComponent {
  private readonly api = inject(AssignmentsApiService);
  private readonly employeesApi = inject(EmployeesApiService);
  private readonly auth = inject(AuthService);
  private readonly toasts = inject(ToastService);
  private readonly i18n = inject(I18nService);

  readonly course = input<CourseDto | null>(null);
  readonly closed = output<void>();

  protected readonly today = new Date().toISOString().slice(0, 10);
  protected readonly employeeId = signal('');
  protected readonly type = signal<'MANDATORY' | 'RECOMMENDED'>('RECOMMENDED');
  protected readonly dueDate = signal('');
  protected readonly saving = signal(false);

  private readonly team = rxResource({
    params: () => (this.course() ? { page: 0, size: 200, status: 'ACTIVE' as const } : undefined),
    stream: ({ params }) => (params ? this.employeesApi.list(params) : of(null)),
  });
  protected readonly reports = computed<EmployeeSummary[]>(() => {
    const self = this.auth.user()?.employee?.id;
    const page = this.team.hasValue() ? this.team.value() : null;
    return page ? page.content.filter((e) => e.id !== self) : [];
  });

  constructor() {
    effect(() => {
      if (this.course()) {
        this.employeeId.set('');
        this.type.set('RECOMMENDED');
        this.dueDate.set('');
      }
    });
  }

  protected valid(): boolean {
    return this.employeeId() !== '' && (this.type() === 'RECOMMENDED' || this.dueDate() !== '');
  }

  protected save(): void {
    const c = this.course();
    if (!c || !this.valid() || this.saving()) return;
    this.saving.set(true);
    this.api
      .create({
        employeeId: this.employeeId(),
        courseId: c.id,
        assignmentType: this.type(),
        dueDate: this.type() === 'MANDATORY' ? this.dueDate() : undefined,
      })
      .subscribe({
        next: (a) => {
          this.saving.set(false);
          this.toasts.success(
            this.i18n.t(
              this.type() === 'MANDATORY'
                ? 'catalogue.assign.assignedToast'
                : 'catalogue.assign.recommendedToast',
            ),
            this.i18n.t('catalogue.assign.notified', { name: a.employee.fullName }),
          );
          this.closed.emit();
        },
        error: () => this.saving.set(false),
      });
  }
}
