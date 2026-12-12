import { formatDate } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import type { Uuid } from '../../../core/api/api.models';
import { AuthService } from '../../../core/auth/auth.service';
import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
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
  TableQuery,
} from '../../../shared/ui';
import { initialsOf } from '../../../shared/utils/text';
import type { AssignmentDto } from '../../compliance/models/assignment.models';
import type { ObligationDto } from '../../compliance/models/compliance.models';
import type { CertificationDto } from '../../certifications/models/certifications.models';
import type { RequestDto } from '../../requests/models/requests.models';
import { EmployeeSkillsCardComponent } from '../../skills/components/employee-skills-card.component';
import { RemindDialogComponent, RemindTarget } from '../components/remind-dialog.component';
import type {
  ActivityStatus,
  ContractHistoryEntry,
  EmployeeActivity,
} from '../models/employee.models';
import { EmployeesApiService } from '../services/employees-api.service';

export type DetailTab = 'overview' | 'courses' | 'compliance' | 'certifications' | 'requests';
export type ActivityFilter = 'ALL' | ActivityStatus;

const TABS: readonly DetailTab[] = [
  'overview',
  'courses',
  'compliance',
  'certifications',
  'requests',
];
const ACTIVITY_FILTERS: readonly ActivityFilter[] = ['ALL', 'COMPLETED', 'IN_PROGRESS'];

/** Employee 360: profile, learning history, compliance, certifications and requests of one person. */
@Component({
  selector: 'app-employee-detail-page',
  imports: [
    AppBadgeComponent,
    AppButtonComponent,
    AppCardComponent,
    AppCellDirective,
    AppDataTableComponent,
    AppIconComponent,
    AppKpiCardComponent,
    AppStatusPillComponent,
    EmployeeSkillsCardComponent,
    RemindDialogComponent,
    RouterLink,
    TranslatePipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './employee-detail-page.component.html',
  styleUrl: './employee-detail-page.component.scss',
})
export class EmployeeDetailPageComponent {
  private readonly api = inject(EmployeesApiService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  protected readonly i18n = inject(I18nService);

  /** Bound from the :id route parameter. */
  readonly id = input.required<Uuid>();

  protected readonly tabs = TABS;
  protected readonly filters = ACTIVITY_FILTERS;
  protected readonly tab = signal<DetailTab>('overview');
  private readonly visited = signal<ReadonlySet<DetailTab>>(new Set<DetailTab>(['overview']));
  protected readonly remindTarget = signal<RemindTarget | null>(null);
  protected readonly activityQuery = signal<{ status: ActivityFilter; page: number; size: number }>(
    {
      status: 'ALL',
      page: 0,
      size: 10,
    },
  );
  protected readonly initials = initialsOf;

  protected readonly profile = rxResource({
    params: () => this.id(),
    stream: ({ params }) => this.api.getById(params),
  });
  /** Set once the profile loaded, so nothing else is requested for an employee outside the session scope. */
  private readonly ready = computed(() =>
    this.profile.hasValue() ? this.profile.value().id : undefined,
  );

  protected readonly summary = rxResource({
    params: () => this.ready(),
    stream: ({ params }) => this.api.complianceSummary(params),
  });
  protected readonly certifications = rxResource({
    params: () => this.ready(),
    stream: ({ params }) => this.api.certifications(params),
  });
  /** Only the total is needed for the "finished courses" KPI. */
  protected readonly finished = rxResource({
    params: () => this.ready(),
    stream: ({ params }) => this.api.getActivities(params, { status: 'COMPLETED', size: 1 }),
  });
  protected readonly activities = rxResource({
    params: () => {
      const id = this.ready();
      return id && this.visited().has('courses') ? { id, ...this.activityQuery() } : undefined;
    },
    stream: ({ params }) =>
      this.api.getActivities(params.id, {
        status: params.status === 'ALL' ? undefined : params.status,
        page: params.page,
        size: params.size,
      }),
  });
  protected readonly assignments = rxResource({
    params: () => (this.visited().has('compliance') ? this.ready() : undefined),
    stream: ({ params }) => this.api.assignments(params),
  });
  protected readonly requests = rxResource({
    params: () => (this.visited().has('requests') ? this.ready() : undefined),
    stream: ({ params }) => this.api.requests(params),
  });

  /** 403 and 404 both mean "not visible to this session" (the API hides out-of-scope employees as 404). */
  protected readonly notAvailable = computed(() => {
    // ApiError (via the error interceptor) and a raw HttpErrorResponse both expose `status`.
    const error = this.profile.error() as
      { status?: number; cause?: { status?: number } } | undefined;
    const status = error?.status ?? error?.cause?.status;
    return status === 403 || status === 404;
  });

  protected readonly activityRows = computed(() =>
    this.activities.hasValue() ? this.activities.value().content : [],
  );
  protected readonly activityTotal = computed(() =>
    this.activities.hasValue() ? this.activities.value().totalElements : 0,
  );
  protected readonly obligationRows = computed(() =>
    this.summary.hasValue() ? this.summary.value().obligations : [],
  );
  protected readonly pathRows = computed(() =>
    this.summary.hasValue() ? this.summary.value().learningPaths : [],
  );
  protected readonly assignmentRows = computed(() =>
    this.assignments.hasValue() ? this.assignments.value().content : [],
  );
  protected readonly certificationRows = computed(() =>
    this.certifications.hasValue() ? this.certifications.value().content : [],
  );
  protected readonly requestRows = computed(() =>
    this.requests.hasValue() ? this.requests.value().content : [],
  );
  /** Declared skills shown on the overview tab (EmployeeDetail.skills). */
  protected readonly skillRows = computed(() =>
    this.profile.hasValue()
      ? (this.profile.value().skills ?? []).map((s) => ({
          name: s.name,
          categoryName: s.categoryName,
          proficiencyLevel: s.proficiencyLevel,
        }))
      : [],
  );
  protected readonly historyRows = computed(() =>
    this.profile.hasValue() ? this.profile.value().contractHistory : [],
  );

  protected readonly complianceRate = computed(() => {
    if (!this.summary.hasValue()) return null;
    const summary = this.summary.value();
    if (summary.obligationCount === 0) return null;
    const compliant = summary.obligationsByStatus.COMPLIANT ?? 0;
    return Math.round((compliant / summary.obligationCount) * 1000) / 10;
  });
  protected readonly complianceHint = computed(() => {
    if (!this.summary.hasValue()) return '';
    const summary = this.summary.value();
    return this.i18n.t('employeeDetail.kpi.complianceRateHint', {
      compliant: summary.obligationsByStatus.COMPLIANT ?? 0,
      total: summary.obligationCount,
    });
  });
  protected readonly complianceTone = computed(() => {
    const rate = this.complianceRate();
    return rate === null ? 'neutral' : rate >= 80 ? 'success' : rate >= 50 ? 'warning' : 'danger';
  });
  /** Obligations past their target date that are not completed, at the summary's reference date. */
  protected readonly overdueCount = computed(() => {
    if (!this.summary.hasValue()) return null;
    const summary = this.summary.value();
    return summary.obligations.filter(
      (o) =>
        o.trainingStatus !== 'COMPLETED' &&
        o.complianceStatus !== 'COMPLIANT' &&
        o.targetDate !== null &&
        o.targetDate < summary.referenceDate,
    ).length;
  });
  protected readonly finishedCount = computed(() =>
    this.finished.hasValue() ? this.finished.value().totalElements : null,
  );
  protected readonly validCertifications = computed(() =>
    this.certifications.hasValue()
      ? this.certificationRows().filter(
          (c) => c.validationState === 'VALIDATED' && c.expiryStatus !== 'EXPIRED',
        ).length
      : null,
  );

  protected readonly canRemind = computed(() => {
    const employee = this.profile.hasValue() ? this.profile.value() : null;
    if (!employee) return false;
    if (this.auth.hasRole('TRAINING')) return true;
    const self = this.auth.user()?.employee?.id;
    return (
      this.auth.hasRole('MANAGER') &&
      !!self &&
      employee.id !== self &&
      employee.manager?.id === self
    );
  });
  /** The manager link opens the profile only when the session may see it (Training/Finance, or a manager's own page). */
  protected readonly canOpenManager = computed(() => {
    const manager = this.profile.hasValue() ? this.profile.value().manager : null;
    if (!manager) return false;
    if (this.auth.hasRole('TRAINING', 'FINANCE')) return true;
    return this.auth.hasRole('MANAGER') && this.auth.user()?.employee?.id === manager.id;
  });

  protected readonly activityColumns = computed<readonly TableColumn<EmployeeActivity>[]>(() => [
    { key: 'course', header: this.i18n.t('common.course'), searchable: false },
    { key: 'status', header: this.i18n.t('common.status'), searchable: false },
    {
      key: 'completionDate',
      header: this.i18n.t('employeeDetail.courses.completedOn'),
      value: (a) => this.date(a.completionDate),
      hideBelow: 'sm',
    },
    {
      key: 'hours',
      header: this.i18n.t('employeeDetail.courses.hours'),
      value: (a) => this.hours(a.hours, a.estimatedHours),
      hideBelow: 'md',
    },
    {
      key: 'source',
      header: this.i18n.t('common.source'),
      value: (a) => a.provider ?? '-',
      hideBelow: 'lg',
    },
  ]);
  protected readonly obligationColumns = computed<readonly TableColumn<ObligationDto>[]>(() => [
    { key: 'subject', header: this.i18n.t('common.obligation') },
    {
      key: 'sources',
      header: this.i18n.t('common.source'),
      value: (o) => o.sources.map((s) => this.sourceLabel(s)).join(', '),
      hideBelow: 'md',
    },
    {
      key: 'targetDate',
      header: this.i18n.t('common.targetDate'),
      value: (o) => this.date(o.targetDate),
    },
    { key: 'trainingStatus', header: this.i18n.t('compliance.trainingStatus'), hideBelow: 'md' },
    { key: 'complianceStatus', header: this.i18n.t('common.compliance') },
    {
      key: 'completionDate',
      header: this.i18n.t('employeeDetail.compliance.completionDate'),
      value: (o) => this.date(o.completionDate),
      hideBelow: 'lg',
    },
  ]);
  protected readonly assignmentColumns = computed<readonly TableColumn<AssignmentDto>[]>(() => [
    { key: 'course', header: this.i18n.t('common.course') },
    {
      key: 'assignmentType',
      header: this.i18n.t('common.type'),
      value: (a) => this.i18n.t('learning.types.' + a.assignmentType),
      hideBelow: 'md',
    },
    { key: 'status', header: this.i18n.t('common.status') },
    {
      key: 'assignedDate',
      header: this.i18n.t('employeeDetail.compliance.assignedOn'),
      value: (a) => this.date(a.assignedDate),
      hideBelow: 'lg',
    },
    {
      key: 'targetDate',
      header: this.i18n.t('common.targetDate'),
      value: (a) => this.date(a.targetDate),
    },
  ]);
  protected readonly certificationColumns = computed<readonly TableColumn<CertificationDto>[]>(
    () => [
      { key: 'name', header: this.i18n.t('common.certification') },
      { key: 'issuer', header: this.i18n.t('common.issuer'), hideBelow: 'md' },
      { key: 'validationState', header: this.i18n.t('certifications.validation') },
      { key: 'expiryStatus', header: this.i18n.t('employeeDetail.certifications.expiry') },
      { key: 'roleRelevant', header: this.i18n.t('certifications.roleRelevance'), hideBelow: 'md' },
      {
        key: 'obtainedDate',
        header: this.i18n.t('certifications.obtained'),
        value: (c) => this.date(c.obtainedDate),
        hideBelow: 'lg',
      },
      {
        key: 'expiryDate',
        header: this.i18n.t('certifications.expires'),
        value: (c) => this.date(c.expiryDate),
      },
    ],
  );
  protected readonly requestColumns = computed<readonly TableColumn<RequestDto>[]>(() => [
    { key: 'requestCode', header: this.i18n.t('requests.request'), hideBelow: 'md' },
    { key: 'title', header: this.i18n.t('requests.courseTitle') },
    { key: 'costEur', header: this.i18n.t('common.costEur'), align: 'end', hideBelow: 'sm' },
    { key: 'state', header: this.i18n.t('common.state') },
    {
      key: 'requestDate',
      header: this.i18n.t('requests.requested'),
      value: (r) => this.date(r.requestDate),
      hideBelow: 'md',
    },
  ]);
  protected readonly historyColumns = computed<readonly TableColumn<ContractHistoryEntry>[]>(() => [
    {
      key: 'period',
      header: this.i18n.t('employeeDetail.overview.period'),
      value: (h) => this.date(h.entryDate) + ' → ' + (h.leaveDate ? this.date(h.leaveDate) : '…'),
    },
    {
      key: 'employeeType',
      header: this.i18n.t('common.type'),
      value: (h) => h.employeeType ?? '-',
    },
    {
      key: 'businessUnitName',
      header: this.i18n.t('common.businessUnit'),
      value: (h) => h.businessUnitName ?? '-',
    },
    {
      key: 'teamName',
      header: this.i18n.t('common.team'),
      value: (h) => h.teamName ?? '-',
      hideBelow: 'md',
    },
    {
      key: 'jobTitle',
      header: this.i18n.t('common.jobTitle'),
      value: (h) => h.jobTitle ?? '-',
      hideBelow: 'lg',
    },
    {
      key: 'hrRole',
      header: this.i18n.t('employeeDetail.overview.hrRole'),
      value: (h) => h.hrRole ?? '-',
      hideBelow: 'lg',
    },
  ]);

  protected tabLabel(tab: DetailTab): string {
    return this.i18n.t('employeeDetail.tabs.' + tab);
  }

  protected selectTab(tab: DetailTab): void {
    this.tab.set(tab);
    if (!this.visited().has(tab)) {
      this.visited.update((set) => new Set([...set, tab]));
    }
  }

  protected setFilter(status: ActivityFilter): void {
    this.activityQuery.update((q) => (q.status === status ? q : { ...q, status, page: 0 }));
  }

  protected onActivityQuery(change: TableQuery): void {
    this.activityQuery.update((q) =>
      q.page === change.pageIndex && q.size === change.pageSize
        ? q
        : { ...q, page: change.pageIndex, size: change.pageSize },
    );
  }

  protected openManager(id: Uuid): void {
    void this.router.navigate(['/employees', id]);
  }

  protected date(value: string | null | undefined): string {
    return value ? formatDate(value, 'mediumDate', this.i18n.locale()) : '-';
  }

  protected sourceLabel(source: string): string {
    const key = 'employeeDetail.source.' + source;
    return this.i18n.has(key) ? this.i18n.t(key) : source;
  }

  protected progress(value: number | null | undefined): number {
    return Math.max(0, Math.min(100, Math.round(value ?? 0)));
  }

  protected money(value: number, currency: string): string {
    return new Intl.NumberFormat(this.i18n.locale(), { style: 'currency', currency }).format(value);
  }

  private hours(spent: number | null, estimated: number | null): string {
    const format = (n: number) => String(Math.round(n * 10) / 10);
    if (spent !== null && spent > 0) return format(spent) + ' h';
    return estimated !== null ? '~' + format(estimated) + ' h' : '-';
  }
}
