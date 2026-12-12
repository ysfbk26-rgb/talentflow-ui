import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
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
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './employees-page.component.html',
  styleUrl: './employees-page.component.scss',
})
export class EmployeesPageComponent {
  private readonly api = inject(EmployeesApiService);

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
  protected readonly columns: readonly TableColumn<EmployeeSummary>[] = [
    { key: 'fullName', header: 'Employee' },
    { key: 'employeeType', header: 'Type', hideBelow: 'md' },
    { key: 'businessUnit', header: 'Business unit', value: (e) => e.businessUnit?.name },
    { key: 'teamName', header: 'Team', hideBelow: 'lg' },
    { key: 'jobTitle', header: 'Job title', hideBelow: 'md' },
    { key: 'manager', header: 'Manager', value: (e) => e.manager?.fullName, hideBelow: 'lg' },
    { key: 'active', header: 'Status' },
  ];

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
