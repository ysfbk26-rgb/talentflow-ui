import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import {
  AppBadgeComponent,
  AppButtonComponent,
  AppCellDirective,
  AppDataTableComponent,
  AppStatusPillComponent,
  TableColumn,
  TableQuery,
  ToastService,
} from '../../../shared/ui';
import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import {
  ASSIGNMENT_TYPE_LABELS,
  AssignmentDto,
  AssignmentQuery,
  AssignmentType,
} from '../models/assignment.models';
import { AssignmentsApiService } from '../services/assignments-api.service';

/** "My Learning & Recommendations" (EMPLOYEE) / scoped assignments list (MANAGER, TRAINING). */
@Component({
  selector: 'app-my-learning-panel',
  imports: [
    DatePipe,
    AppBadgeComponent,
    AppButtonComponent,
    AppCellDirective,
    AppDataTableComponent,
    AppStatusPillComponent,
    TranslatePipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-data-table
      mode="server"
      [caption]="(canAccept() ? 'compliance.tabs.myLearning' : 'learning.captionScoped') | t"
      [searchPlaceholder]="'learning.search' | t"
      [emptyTitle]="'learning.emptyTitle' | t"
      [emptyMessage]="'learning.emptyMessage' | t"
      [rows]="rows()"
      [columns]="columns()"
      [loading]="assignments.isLoading()"
      [totalItems]="total()"
      [pageIndex]="query().page ?? 0"
      [pageSize]="query().size ?? 20"
      (queryChange)="onQueryChange($event)"
    >
      <div table-actions class="filters">
        <label class="sr-only" for="asg-type">{{ 'common.type' | t }}</label>
        <select id="asg-type" class="select select--sm" (change)="onTypeChange($event)">
          <option value="">{{ 'learning.allTypes' | t }}</option>
          @for (t of types; track t) {
            <option [value]="t">{{ typeLabels(t) }}</option>
          }
        </select>
        @if (canAccept()) {
          <button
            appButton
            size="sm"
            type="button"
            [disabled]="pendingCount() === 0"
            [loading]="acting() === 'all'"
            (click)="acceptAll()"
          >
            {{ 'learning.acceptAll' | t }}
          </button>
        }
      </div>
      <ng-template appCell="course" [appCellOf]="rows()" let-a>
        <span class="cell-primary">{{ a.course.title }}</span>
        <span class="cell-secondary mono">{{ a.course.courseCode }} · {{ a.course.provider }}</span>
      </ng-template>
      <ng-template appCell="employee" [appCellOf]="rows()" let-a>
        <span class="cell-primary">{{ a.employee.fullName }}</span>
        <span class="cell-secondary">{{ a.employee.businessUnitName ?? '-' }}</span>
      </ng-template>
      <ng-template appCell="assignmentType" [appCellOf]="rows()" let-a>
        <app-badge
          [tone]="
            a.assignmentType === 'MANDATORY'
              ? 'danger'
              : a.assignmentType === 'RECOMMENDATION'
                ? 'info'
                : 'success'
          "
        >
          {{ typeLabels(a.assignmentType) }}
        </app-badge>
      </ng-template>
      <ng-template appCell="status" [appCellOf]="rows()" let-a>
        <app-status-pill [status]="a.status" />
      </ng-template>
      <ng-template appCell="targetDate" [appCellOf]="rows()" let-a>{{
        a.targetDate ? (a.targetDate | date: 'mediumDate' : undefined : i18n.locale()) : '-'
      }}</ng-template>
      <ng-template appCell="actions" [appCellOf]="rows()" let-a>
        @if (canAccept() && a.assignmentType === 'RECOMMENDATION' && a.status === 'PENDING') {
          <button
            appButton
            size="sm"
            variant="secondary"
            type="button"
            [loading]="acting() === a.id"
            (click)="accept(a)"
          >
            {{ 'learning.accept' | t }}
          </button>
        } @else if (!a.countsForCompliance) {
          <span class="cell-secondary">{{ 'learning.notInRate' | t }}</span>
        }
      </ng-template>
    </app-data-table>
  `,
})
export class MyLearningPanelComponent {
  private readonly api = inject(AssignmentsApiService);
  private readonly toasts = inject(ToastService);
  protected readonly i18n = inject(I18nService);

  /** True for the EMPLOYEE session (accept actions). */
  readonly canAccept = input(false);

  protected typeLabels(type: AssignmentType): string {
    return this.i18n.tEnum('learning.types', type);
  }
  protected readonly types = Object.keys(ASSIGNMENT_TYPE_LABELS) as AssignmentType[];
  protected readonly acting = signal<string | null>(null);
  private readonly refresh = signal(0);
  protected readonly query = signal<AssignmentQuery>({ page: 0, size: 20 });
  protected readonly assignments = rxResource({
    params: () => ({ ...this.query(), r: this.refresh() }),
    stream: ({ params }) => {
      const { r: _r, ...q } = params;
      return this.api.list(q);
    },
  });
  protected readonly rows = computed(() =>
    this.assignments.hasValue() ? this.assignments.value().content : [],
  );
  protected readonly total = computed(() =>
    this.assignments.hasValue() ? this.assignments.value().totalElements : 0,
  );
  protected readonly pendingCount = computed(
    () => this.rows().filter((a) => a.status === 'PENDING').length,
  );

  protected readonly columns = computed<readonly TableColumn<AssignmentDto>[]>(() => [
    { key: 'course', header: this.i18n.t('common.course'), value: (a) => a.course.title },
    { key: 'employee', header: this.i18n.t('common.employee'), value: (a) => a.employee.fullName, hideBelow: 'md' },
    { key: 'assignmentType', header: this.i18n.t('common.type') },
    { key: 'status', header: this.i18n.t('common.status') },
    { key: 'targetDate', header: this.i18n.t('common.targetDate'), hideBelow: 'md' },
    { key: 'actions', header: '', searchable: false, align: 'end' },
  ]);


  protected onQueryChange(change: TableQuery): void {
    this.query.update((q) => ({
      ...q,
      page: change.pageIndex,
      size: change.pageSize,
      search: change.search || undefined,
    }));
  }

  protected onTypeChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value as AssignmentType | '';
    this.query.update((q) => ({ ...q, page: 0, assignmentType: value || undefined }));
  }

  protected accept(a: AssignmentDto): void {
    this.acting.set(a.id);
    this.api.accept(a.id).subscribe({
      next: () => {
        this.acting.set(null);
        this.toasts.success(
          this.i18n.t('learning.acceptedToast'),
          this.i18n.t('learning.acceptedDetail', { title: a.course.title }),
        );
        this.refresh.update((n) => n + 1);
      },
      error: () => this.acting.set(null),
    });
  }

  protected acceptAll(): void {
    this.acting.set('all');
    this.api.acceptAll().subscribe({
      next: (res) => {
        this.acting.set(null);
        this.toasts.success(
          this.i18n.t('learning.acceptedAllToast'),
          this.i18n.t('learning.acceptedAllDetail', { count: res.accepted }),
        );
        this.refresh.update((n) => n + 1);
      },
      error: () => this.acting.set(null),
    });
  }
}
