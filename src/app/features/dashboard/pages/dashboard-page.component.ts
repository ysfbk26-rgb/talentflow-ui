import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import {
  RemindDialogComponent,
  RemindTarget,
} from '../../employees/components/remind-dialog.component';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { map, of } from 'rxjs';
import { ROLE_LABELS } from '../../../core/auth/auth.models';
import { AuthService } from '../../../core/auth/auth.service';
import { APP_FEATURES } from '../../../core/layout/navigation';
import {
  AppBadgeComponent,
  AppButtonComponent,
  AppCardComponent,
  AppCellDirective,
  AppDataTableComponent,
  AppIconComponent,
  AppKpiCardComponent,
  AppStatusPillComponent,
  TableColumn,
} from '../../../shared/ui';
import {
  CourseDto,
  PROVIDER_LABELS,
  PROVIDER_TONES,
} from '../../catalogue/models/catalogue.models';
import { CatalogueApiService } from '../../catalogue/services/catalogue-api.service';
import { EmployeesApiService } from '../../employees/services/employees-api.service';
import { ImportsApiService } from '../../imports/services/imports-api.service';
import type { BusinessUnitKpiDto, ObligationDto } from '../../compliance/models/compliance.models';
import { ComplianceApiService } from '../../compliance/services/compliance-api.service';
import { formatHours, formatRate } from '../../compliance/utils/kpi-format';

@Component({
  selector: 'app-dashboard-page',
  imports: [
    RouterLink,
    AppBadgeComponent,
    AppButtonComponent,
    AppCardComponent,
    AppCellDirective,
    AppDataTableComponent,
    AppIconComponent,
    AppKpiCardComponent,
    AppStatusPillComponent,
    RemindDialogComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './dashboard-page.component.html',
  styles: ['.dashboard-section { display: block; margin-bottom: var(--space-6); }'],
})
export class DashboardPageComponent {
  protected readonly auth = inject(AuthService);
  private readonly employeesApi = inject(EmployeesApiService);
  private readonly catalogueApi = inject(CatalogueApiService);
  private readonly importsApi = inject(ImportsApiService);
  private readonly complianceApi = inject(ComplianceApiService);

  protected readonly isOrgWide = computed(() => this.auth.hasRole('TRAINING', 'FINANCE'));
  protected readonly isManager = computed(() => this.auth.hasRole('MANAGER'));
  protected readonly isEmployee = computed(() => this.auth.hasRole('EMPLOYEE'));
  protected readonly remindTarget = signal<RemindTarget | null>(null);
  protected readonly selfEmployeeId = computed(() => this.auth.user()?.employee?.id ?? null);

  /** Live role-scoped KPIs from GET /kpis/overview (single KPI source of truth). */
  protected readonly overview = rxResource({ stream: () => this.complianceApi.kpiOverview() });
  protected readonly kpi = computed(() =>
    this.overview.hasValue() ? this.overview.value() : null,
  );
  protected readonly buReport = rxResource({
    params: () => (this.isOrgWide() ? true : undefined),
    stream: ({ params }) => (params ? this.complianceApi.kpiByBusinessUnit() : of(null)),
  });
  protected readonly buRows = computed(() =>
    this.buReport.hasValue() && this.buReport.value() ? this.buReport.value()!.rows : [],
  );
  protected readonly buTotal = computed(() =>
    this.buReport.hasValue() && this.buReport.value() ? this.buReport.value()!.total : null,
  );
  /** Personal (EMPLOYEE) or team (MANAGER) open obligations, most urgent first. */
  protected readonly openObligations = rxResource({
    params: () => (this.isOrgWide() ? undefined : { page: 0, size: 8 }),
    stream: ({ params }) => (params ? this.complianceApi.obligations(params) : of(null)),
  });
  protected readonly obligationRows = computed(() =>
    this.openObligations.hasValue() && this.openObligations.value()
      ? this.openObligations.value()!.content
      : [],
  );
  protected readonly formatRate = formatRate;
  protected readonly formatHours = formatHours;
  protected readonly buColumns: readonly TableColumn<BusinessUnitKpiDto>[] = [
    { key: 'businessUnitName', header: 'Business unit' },
    { key: 'headcount', header: 'Headcount', align: 'end' },
    {
      key: 'rate',
      header: 'Employee rate',
      align: 'end',
      value: (r) => r.employeeComplianceRate.value,
    },
    { key: 'nonCompliantEmployees', header: 'Non-compliant', align: 'end' },
    { key: 'atRiskEmployees', header: 'At risk', align: 'end', hideBelow: 'md' },
    {
      key: 'obligationRate',
      header: 'Obligation rate',
      align: 'end',
      hideBelow: 'md',
      value: (r) => r.obligationComplianceRate.value,
    },
    { key: 'observedHours', header: 'Observed hours', align: 'end', hideBelow: 'lg' },
  ];
  protected readonly obligationColumns: readonly TableColumn<ObligationDto>[] = [
    { key: 'employee', header: 'Employee', value: (o) => o.employee.fullName },
    {
      key: 'subject',
      header: 'Obligation',
      value: (o) => o.course?.title ?? o.certification?.name,
    },
    { key: 'targetDate', header: 'Target date', hideBelow: 'sm' },
    { key: 'complianceStatus', header: 'Compliance' },
  ];

  protected readonly canSeeDirectory = computed(() =>
    this.auth.hasRole(...APP_FEATURES.employees.roles),
  );
  protected readonly canSeeImports = computed(() =>
    this.auth.hasRole(...APP_FEATURES.imports.roles),
  );

  protected readonly employeeTotal = rxResource({
    params: () => (this.canSeeDirectory() ? { page: 0, size: 1 } : undefined),
    stream: ({ params }) => this.employeesApi.list(params).pipe(map((page) => page.totalElements)),
  });
  protected readonly courses = rxResource({
    stream: () => this.catalogueApi.courses({ page: 0, size: 6 }),
  });
  protected readonly paths = rxResource({ stream: () => this.catalogueApi.learningPaths() });
  protected readonly batchTotal = rxResource({
    params: () => (this.canSeeImports() ? { page: 0, size: 1 } : undefined),
    stream: ({ params }) => this.importsApi.batches(params).pipe(map((page) => page.totalElements)),
  });

  protected readonly employeeCount = computed(() =>
    this.employeeTotal.hasValue() ? this.employeeTotal.value() : null,
  );
  protected readonly courseRows = computed(() =>
    this.courses.hasValue() ? this.courses.value().content : [],
  );
  protected readonly courseCount = computed(() =>
    this.courses.hasValue() ? this.courses.value().totalElements : null,
  );
  protected readonly pathCount = computed(() =>
    this.paths.hasValue() ? this.paths.value().length : null,
  );
  protected readonly batchCount = computed(() =>
    this.batchTotal.hasValue() ? this.batchTotal.value() : null,
  );

  protected readonly roleLabel = computed(() => {
    const role = this.auth.activeRole();
    return role ? ROLE_LABELS[role] : '';
  });
  protected readonly greeting = computed(() => {
    const hour = new Date().getHours();
    const part = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
    const first = this.auth.displayName().split(' ')[0];
    return first && !first.includes('@') ? part + ', ' + first : part;
  });

  protected readonly providerLabels = PROVIDER_LABELS;
  protected readonly providerTones = PROVIDER_TONES;
  protected readonly statuses = [
    'COMPLIANT',
    'AT_RISK',
    'NON_COMPLIANT',
    'UNRESOLVED',
    'NOT_APPLICABLE',
    'PENDING_MANAGER',
    'APPROVED',
    'REJECTED',
  ];
  protected readonly courseColumns: readonly TableColumn<CourseDto>[] = [
    { key: 'title', header: 'Course' },
    { key: 'provider', header: 'Provider' },
    { key: 'active', header: 'Status', hideBelow: 'sm' },
  ];
}
