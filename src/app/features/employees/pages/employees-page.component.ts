import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { AuthService } from '../../../core/auth/auth.service';
import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { RemindDialogComponent, RemindTarget } from '../components/remind-dialog.component';
import { of } from 'rxjs';
import {
  AppBadgeComponent,
  AppButtonComponent,
  AppCellDirective,
  AppDataTableComponent,
  AppModalComponent,
  AppStatusPillComponent,
  TableColumn,
  TableQuery,
} from '../../../shared/ui';
import { initialsOf } from '../../../shared/utils/text';
import type {
  EmployeeQuery,
  EmployeeStatusFilter,
  EmployeeSummary,
} from '../models/employee.models';
import { EmployeesApiService } from '../services/employees-api.service';

@Component({
  selector: 'app-employees-page',
  imports: [
    DatePipe,
    AppBadgeComponent,
    AppButtonComponent,
    AppCellDirective,
    AppDataTableComponent,
    AppModalComponent,
    AppStatusPillComponent,
    RemindDialogComponent,
    TranslatePipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './employees-page.component.html',
  styleUrl: './employees-page.component.scss',
})
export class EmployeesPageComponent {
  private readonly api = inject(EmployeesApiService);
  private readonly auth = inject(AuthService);
  protected readonly i18n = inject(I18nService);
  protected readonly remindTarget = signal<RemindTarget | null>(null);
  protected readonly isTraining = computed(() => this.auth.hasRole('TRAINING'));
  protected readonly isManager = computed(() => this.auth.hasRole('MANAGER'));

  /** MANAGER: direct reports only (not self); TRAINING: anyone. */
  protected canRemind(e: EmployeeSummary): boolean {
    if (this.isTraining()) return true;
    const self = this.auth.user()?.employee?.id;
    return this.isManager() && !!self && e.id !== self && e.manager?.id === self;
  }

  protected readonly query = signal<EmployeeQuery>({ page: 0, size: 20 });
  protected readonly employees = rxResource({
    params: () => this.query(),
    stream: ({ params }) => this.api.list(params),
  });
  protected readonly businessUnits = rxResource({ stream: () => this.api.businessUnits() });

  protected readonly rows = computed(() =>
    this.employees.hasValue() ? this.employees.value().content : [],
  );
  protected readonly total = computed(() =>
    this.employees.hasValue() ? this.employees.value().totalElements : 0,
  );
  protected readonly unitOptions = computed(() =>
    this.businessUnits.hasValue() ? this.businessUnits.value() : [],
  );

  protected readonly selected = signal<EmployeeSummary | null>(null);
  protected readonly detail = rxResource({
    params: () => this.selected()?.id,
    stream: ({ params }) => (params ? this.api.get(params) : of(null)),
  });

  protected readonly initials = initialsOf;
  protected readonly columns = computed<readonly TableColumn<EmployeeSummary>[]>(() => [
    { key: 'fullName', header: this.i18n.t('common.employee') },
    { key: 'employeeType', header: this.i18n.t('common.type'), hideBelow: 'md' },
    { key: 'businessUnit', header: this.i18n.t('common.businessUnit'), value: (e) => e.businessUnit?.name },
    { key: 'teamName', header: this.i18n.t('common.team'), hideBelow: 'lg' },
    { key: 'jobTitle', header: this.i18n.t('common.jobTitle'), hideBelow: 'md' },
    { key: 'manager', header: this.i18n.t('common.manager'), value: (e) => e.manager?.fullName, hideBelow: 'lg' },
    { key: 'active', header: this.i18n.t('common.status') },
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

  protected onStatusChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value as EmployeeStatusFilter | '';
    this.query.update((q) => ({ ...q, page: 0, status: value || undefined }));
  }

  protected onUnitChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.query.update((q) => ({ ...q, page: 0, businessUnitId: value || undefined }));
  }
}
