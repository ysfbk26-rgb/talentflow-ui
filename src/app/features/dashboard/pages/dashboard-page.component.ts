import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { HowIKnowComponent } from '../../ai-assistant/components/how-i-know.component';
import type { AiAnswerDto } from '../../ai-assistant/models/ai.models';
import { ForesightApiService } from '../../future/services/foresight-api.service';
import {
  RemindDialogComponent,
  RemindTarget,
} from '../../employees/components/remind-dialog.component';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { map, of } from 'rxjs';
import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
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
    HowIKnowComponent,
    RemindDialogComponent,
    TranslatePipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './dashboard-page.component.html',
  styles: [
    '.dashboard-section { display: block; margin-bottom: var(--space-6); }',
    '.exec { display: grid; gap: var(--space-3); padding: var(--space-5); }',
    '.exec__line { display: grid; grid-template-columns: 7.5rem 1fr; gap: var(--space-3); margin: 0; line-height: 1.5; }',
    '.exec__label { font-weight: var(--font-weight-semibold, 600); color: var(--text-secondary); }',
    '.exec__error { padding: var(--space-5); margin: 0; color: var(--text-secondary); }',
    '.exec app-how-i-know { margin-top: var(--space-2); }',
    '@media (max-width: 640px) { .exec__line { grid-template-columns: 1fr; gap: 0; } }',
  ],
})
export class DashboardPageComponent {
  protected readonly auth = inject(AuthService);
  private readonly i18n = inject(I18nService);
  private readonly employeesApi = inject(EmployeesApiService);
  private readonly catalogueApi = inject(CatalogueApiService);
  private readonly importsApi = inject(ImportsApiService);
  private readonly complianceApi = inject(ComplianceApiService);
  private readonly foresightApi = inject(ForesightApiService);

  /** Executive summary: three lines written by Claude from the KPI and forecast facts (rule-based as fallback). */
  protected readonly canSummarize = computed(() => this.auth.hasRole('MANAGER', 'TRAINING', 'FINANCE'));
  protected readonly summary = signal<AiAnswerDto | null>(null);
  protected readonly summarizing = signal(false);
  protected readonly summaryFailed = signal(false);
  protected readonly copied = signal(false);
  protected readonly summaryLines = computed(() =>
    (this.summary()?.answer ?? '')
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length > 0)
      .map((l) => {
        const m = /^([^:]{3,24}):\s*(.+)$/.exec(l);
        return m ? { label: m[1], text: m[2] } : { label: '', text: l };
      }),
  );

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
  protected readonly buColumns = computed<readonly TableColumn<BusinessUnitKpiDto>[]>(() => [
    { key: 'businessUnitName', header: this.i18n.t('common.businessUnit') },
    { key: 'headcount', header: this.i18n.t('dashboard.bu.col.headcount'), align: 'end' },
    {
      key: 'rate',
      header: this.i18n.t('dashboard.bu.col.employeeRate'),
      align: 'end',
      value: (r) => r.employeeComplianceRate.value,
    },
    { key: 'nonCompliantEmployees', header: this.i18n.t('dashboard.bu.col.nonCompliant'), align: 'end' },
    { key: 'atRiskEmployees', header: this.i18n.t('dashboard.bu.col.atRisk'), align: 'end', hideBelow: 'md' },
    {
      key: 'obligationRate',
      header: this.i18n.t('dashboard.bu.col.obligationRate'),
      align: 'end',
      hideBelow: 'md',
      value: (r) => r.obligationComplianceRate.value,
    },
    { key: 'observedHours', header: this.i18n.t('dashboard.bu.col.observedHours'), align: 'end', hideBelow: 'lg' },
  ]);
  protected readonly obligationColumns = computed<readonly TableColumn<ObligationDto>[]>(() => [
    { key: 'employee', header: this.i18n.t('common.employee'), value: (o) => o.employee.fullName },
    {
      key: 'subject',
      header: this.i18n.t('common.obligation'),
      value: (o) => o.course?.title ?? o.certification?.name,
    },
    { key: 'targetDate', header: this.i18n.t('common.targetDate'), hideBelow: 'sm' },
    { key: 'complianceStatus', header: this.i18n.t('common.compliance') },
  ]);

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
    return role ? this.i18n.t('roles.' + role) : '';
  });
  protected readonly greeting = computed(() => {
    const hour = new Date().getHours();
    const part = this.i18n.t(
      hour < 12
        ? 'dashboard.greeting.morning'
        : hour < 18
          ? 'dashboard.greeting.afternoon'
          : 'dashboard.greeting.evening',
    );
    const first = this.auth.displayName().split(' ')[0];
    return first && !first.includes('@')
      ? this.i18n.t('dashboard.greetingNamed', { greeting: part, name: first })
      : part;
  });

  protected summarize(): void {
    if (this.summarizing()) return;
    this.summarizing.set(true);
    this.summaryFailed.set(false);
    this.foresightApi.executiveSummary().subscribe({
      next: (s) => {
        this.summary.set(s);
        this.summarizing.set(false);
      },
      error: () => {
        this.summarizing.set(false);
        this.summaryFailed.set(true);
      },
    });
  }

  protected copySummary(): void {
    const text = this.summary()?.answer;
    if (!text || typeof navigator === 'undefined' || !navigator.clipboard) return;
    void navigator.clipboard.writeText(text).then(() => {
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 2000);
    });
  }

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
  protected readonly courseColumns = computed<readonly TableColumn<CourseDto>[]>(() => [
    { key: 'title', header: this.i18n.t('common.course') },
    { key: 'provider', header: this.i18n.t('common.provider') },
    { key: 'active', header: this.i18n.t('common.status'), hideBelow: 'sm' },
  ]);
}
