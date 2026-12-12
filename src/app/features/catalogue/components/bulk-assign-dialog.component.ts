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
import type { Uuid } from '../../../core/api/api.models';
import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { AppButtonComponent, AppModalComponent, ToastService } from '../../../shared/ui';
import { AssignmentsApiService } from '../../compliance/services/assignments-api.service';
import { EmployeeQuery } from '../../employees/models/employee.models';
import { EmployeesApiService } from '../../employees/services/employees-api.service';
import { CatalogueApiService } from '../services/catalogue-api.service';

/** AT01: TRAINING bulk mandatory assignment (course, target date, employees or a whole business unit). */
@Component({
  selector: 'app-bulk-assign-dialog',
  imports: [AppButtonComponent, AppModalComponent, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    .picker {
      max-height: 16rem;
      overflow: auto;
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-md, 8px);
      background: var(--bg-surface);
      padding: 0.25rem 0.5rem;
    }
    .picker label {
      display: flex;
      gap: 0.5rem;
      align-items: center;
      padding: 0.25rem 0;
      color: var(--text-primary);
    }
  `,
  template: `
    <app-modal
      size="lg"
      [open]="open()"
      [title]="'catalogue.bulk.title' | t"
      [description]="'catalogue.bulk.description' | t"
      (closed)="closed.emit()"
    >
      <form class="stack" (submit)="$event.preventDefault(); save()">
        <div class="form-row">
          <div class="field">
            <label class="field__label" for="ba-course-search">{{ 'catalogue.bulk.courseActiveOnly' | t }}</label>
            <input
              id="ba-course-search"
              class="input"
              [placeholder]="'catalogue.bulk.searchCourse' | t"
              [value]="courseSearch()"
              (input)="courseSearch.set($any($event.target).value)"
            />
            <select
              class="select"
              [attr.aria-label]="'common.course' | t"
              [value]="courseId()"
              (change)="courseId.set($any($event.target).value)"
            >
              <option value="">{{ 'catalogue.bulk.selectCourse' | t }}</option>
              @for (c of courseOptions(); track c.id) {
                <option [value]="c.id">{{ c.courseCode }} · {{ c.title }}</option>
              }
            </select>
          </div>
          <div class="field">
            <label class="field__label" for="ba-due">{{ 'common.targetDate' | t }}</label>
            <input
              id="ba-due"
              class="input"
              type="date"
              [min]="today"
              [value]="dueDate()"
              (input)="dueDate.set($any($event.target).value)"
            />
          </div>
        </div>
        <div class="form-row">
          <div class="field">
            <label class="field__label" for="ba-bu">{{ 'common.businessUnit' | t }}</label>
            <select
              id="ba-bu"
              class="select"
              [value]="unitId()"
              (change)="unitId.set($any($event.target).value)"
            >
              <option value="">{{ 'common.filters.allBusinessUnits' | t }}</option>
              @for (u of units(); track u.id) {
                <option [value]="u.id">{{ u.name }}</option>
              }
            </select>
          </div>
          <div class="field">
            <label class="field__label" for="ba-search">{{ 'common.employees' | t }}</label>
            <input
              id="ba-search"
              class="input"
              [placeholder]="'catalogue.bulk.searchEmployees' | t"
              [value]="employeeSearch()"
              (input)="employeeSearch.set($any($event.target).value)"
            />
          </div>
        </div>
        <div class="cluster">
          <button appButton size="sm" variant="secondary" type="button" (click)="selectAllShown()">
            {{ 'catalogue.bulk.selectAllShown' | t: { count: employeeRows().length } }}
          </button>
          <button appButton size="sm" variant="ghost" type="button" (click)="selected.set({})">
            {{ 'catalogue.bulk.clear' | t }}
          </button>
          <span class="cell-secondary">{{ 'catalogue.bulk.selected' | t: { count: selectedCount() } }}</span>
        </div>
        <div class="picker" role="group" [attr.aria-label]="'common.employees' | t">
          @for (e of employeeRows(); track e.id) {
            <label [for]="'ba-e-' + e.id">
              <input
                type="checkbox"
                [id]="'ba-e-' + e.id"
                [checked]="!!selected()[e.id]"
                (change)="toggle(e.id, e.fullName)"
              />
              {{ e.fullName }} <span class="cell-secondary">{{ e.businessUnit?.name ?? '' }}</span>
            </label>
          } @empty {
            <span class="cell-secondary">{{ 'catalogue.bulk.noMatch' | t }}</span>
          }
        </div>
        <div class="field">
          <label class="field__label" for="ba-notes">{{ 'catalogue.bulk.notesOptional' | t }}</label>
          <input
            id="ba-notes"
            class="input"
            maxlength="200"
            [value]="notes()"
            (input)="notes.set($any($event.target).value)"
          />
        </div>
      </form>
      <div modal-footer class="cluster">
        <button appButton variant="ghost" type="button" (click)="closed.emit()">{{ 'common.cancel' | t }}</button>
        <button appButton type="button" [loading]="saving()" [disabled]="!valid()" (click)="save()">
          {{ 'catalogue.bulk.assignTo' | t: { count: selectedCount() } }}
        </button>
      </div>
    </app-modal>
  `,
})
export class BulkAssignDialogComponent {
  private readonly api = inject(AssignmentsApiService);
  private readonly catalogueApi = inject(CatalogueApiService);
  private readonly employeesApi = inject(EmployeesApiService);
  private readonly toasts = inject(ToastService);
  private readonly i18n = inject(I18nService);

  readonly open = input(false);
  /** Optional pre-selected course. */
  readonly initialCourseId = input<Uuid | null>(null);
  readonly closed = output<void>();

  protected readonly today = new Date().toISOString().slice(0, 10);
  protected readonly courseSearch = signal('');
  protected readonly courseId = signal('');
  protected readonly dueDate = signal('');
  protected readonly unitId = signal('');
  protected readonly employeeSearch = signal('');
  protected readonly notes = signal('');
  protected readonly selected = signal<Record<string, string>>({});
  protected readonly saving = signal(false);

  private readonly courses = rxResource({
    params: () =>
      this.open()
        ? { search: this.courseSearch() || undefined, active: true, page: 0, size: 50 }
        : undefined,
    stream: ({ params }) => (params ? this.catalogueApi.courses(params) : of(null)),
  });
  protected readonly courseOptions = computed(() =>
    this.courses.hasValue() && this.courses.value() ? this.courses.value()!.content : [],
  );
  private readonly unitsRes = rxResource({
    params: () => (this.open() ? true : undefined),
    stream: ({ params }) => (params ? this.employeesApi.businessUnits() : of([])),
  });
  protected readonly units = computed(() =>
    this.unitsRes.hasValue() ? this.unitsRes.value() : [],
  );
  private readonly employees = rxResource({
    params: (): EmployeeQuery | undefined =>
      this.open()
        ? {
            page: 0,
            size: 200,
            status: 'ACTIVE',
            search: this.employeeSearch() || undefined,
            businessUnitId: this.unitId() || undefined,
          }
        : undefined,
    stream: ({ params }) => (params ? this.employeesApi.list(params) : of(null)),
  });
  protected readonly employeeRows = computed(() =>
    this.employees.hasValue() && this.employees.value() ? this.employees.value()!.content : [],
  );
  protected readonly selectedCount = computed(() => Object.keys(this.selected()).length);

  constructor() {
    effect(() => {
      if (this.open()) {
        this.courseId.set(this.initialCourseId() ?? '');
        this.selected.set({});
        this.dueDate.set('');
        this.notes.set('');
      }
    });
  }

  protected toggle(id: string, name: string): void {
    this.selected.update((s) => {
      const next = { ...s };
      if (next[id]) delete next[id];
      else next[id] = name;
      return next;
    });
  }

  protected selectAllShown(): void {
    this.selected.update((s) => {
      const next = { ...s };
      for (const e of this.employeeRows()) next[e.id] = e.fullName;
      return next;
    });
  }

  protected valid(): boolean {
    return this.courseId() !== '' && this.dueDate() !== '' && this.selectedCount() > 0;
  }

  protected save(): void {
    if (!this.valid() || this.saving()) return;
    this.saving.set(true);
    this.api
      .bulk({
        courseId: this.courseId(),
        employeeIds: Object.keys(this.selected()),
        dueDate: this.dueDate(),
        notes: this.notes().trim() || undefined,
      })
      .subscribe({
        next: (res) => {
          this.saving.set(false);
          this.toasts.success(
            this.i18n.t('catalogue.bulk.assignedToast'),
            this.i18n.t('catalogue.bulk.assignedDetail', {
              created: res.created,
              skipped: res.skippedDuplicates,
              code: res.courseCode,
            }),
          );
          this.closed.emit();
        },
        error: () => this.saving.set(false),
      });
  }
}
