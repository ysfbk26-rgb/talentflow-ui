import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { of } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { EmployeesApiService } from '../../employees/services/employees-api.service';
import {
  AppBadgeComponent,
  AppButtonComponent,
  AppCardComponent,
  AppCellDirective,
  AppDataTableComponent,
  AppKpiCardComponent,
  AppModalComponent,
  AppStatusPillComponent,
  TableColumn,
  TableQuery,
  ToastService,
} from '../../../shared/ui';
import {
  BusinessParameterDto,
  LearningPathProgressDto,
  OBLIGATION_SOURCE_LABELS,
  ObligationComplianceState,
  ObligationDto,
  ObligationQuery,
  ObligationSource,
  PiforRuleDto,
} from '../models/compliance.models';
import { ComplianceApiService } from '../services/compliance-api.service';
import { formatRate } from '../utils/kpi-format';
import { saveBlob } from '../../../shared/utils/download';
import { MyLearningPanelComponent } from '../components/my-learning-panel.component';
import { AssignmentsApiService } from '../services/assignments-api.service';

type ComplianceTab = 'obligations' | 'learning' | 'paths' | 'rules';

@Component({
  selector: 'app-compliance-page',
  imports: [
    DatePipe,
    AppBadgeComponent,
    AppButtonComponent,
    AppCardComponent,
    AppCellDirective,
    AppDataTableComponent,
    AppKpiCardComponent,
    AppModalComponent,
    AppStatusPillComponent,
    MyLearningPanelComponent,
    TranslatePipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './compliance-page.component.html',
  styleUrl: './compliance-page.component.scss',
})
export class CompliancePageComponent {
  private readonly api = inject(ComplianceApiService);
  private readonly employeesApi = inject(EmployeesApiService);
  private readonly toasts = inject(ToastService);
  private readonly assignmentsApi = inject(AssignmentsApiService);
  protected readonly canExport = computed(() =>
    this.auth.hasRole('EMPLOYEE', 'MANAGER', 'TRAINING'),
  );
  protected readonly isEmployeeRole = computed(() => this.auth.hasRole('EMPLOYEE'));
  protected readonly exporting = signal(false);
  protected readonly auth = inject(AuthService);
  protected readonly i18n = inject(I18nService);

  protected readonly isTraining = computed(() => this.auth.hasRole('TRAINING'));
  protected readonly isOrgWide = computed(() => this.auth.hasRole('TRAINING', 'FINANCE'));
  protected readonly canSeeRules = computed(() => this.auth.hasRole('TRAINING', 'MANAGER'));

  protected readonly tab = signal<ComplianceTab>('obligations');
  protected readonly refresh = signal(0);

  protected readonly overview = rxResource({
    params: () => ({ r: this.refresh() }),
    stream: () => this.api.kpiOverview(),
  });
  protected readonly kpi = computed(() =>
    this.overview.hasValue() ? this.overview.value() : null,
  );

  protected readonly query = signal<ObligationQuery>({ page: 0, size: 20 });
  protected readonly obligations = rxResource({
    params: () => ({ ...this.query(), r: this.refresh() }),
    stream: ({ params }) => {
      const { r: _ignored, ...query } = params;
      return this.api.obligations(query);
    },
  });
  protected readonly rows = computed(() =>
    this.obligations.hasValue() ? this.obligations.value().content : [],
  );
  protected readonly total = computed(() =>
    this.obligations.hasValue() ? this.obligations.value().totalElements : 0,
  );

  protected readonly businessUnits = rxResource({
    params: () => (this.isOrgWide() ? true : undefined),
    stream: ({ params }) => (params ? this.employeesApi.businessUnits() : of([])),
  });
  protected readonly unitOptions = computed(() =>
    this.businessUnits.hasValue() ? this.businessUnits.value() : [],
  );

  protected readonly paths = rxResource({
    params: () => (this.tab() === 'paths' ? { r: this.refresh() } : undefined),
    stream: ({ params }) => (params ? this.api.learningPathProgress() : of(null)),
  });
  protected readonly pathRows = computed(() =>
    this.paths.hasValue() && this.paths.value() ? (this.paths.value() ?? []) : [],
  );

  protected readonly rules = rxResource({
    params: () =>
      this.tab() === 'rules' && this.canSeeRules() ? { r: this.refresh() } : undefined,
    stream: ({ params }) => (params ? this.api.piforRules() : of([] as PiforRuleDto[])),
  });
  protected readonly ruleRows = computed(() => (this.rules.hasValue() ? this.rules.value() : []));

  protected readonly parameters = rxResource({
    params: () => (this.tab() === 'rules' && this.isTraining() ? { r: this.refresh() } : undefined),
    stream: ({ params }) => (params ? this.api.parameters() : of([] as BusinessParameterDto[])),
  });
  protected readonly parameterRows = computed(() =>
    this.parameters.hasValue() ? this.parameters.value() : [],
  );
  protected readonly drafts = signal<Record<string, string>>({});
  protected readonly savingKey = signal<string | null>(null);
  protected readonly recomputing = signal(false);

  protected readonly selectedPath = signal<LearningPathProgressDto | null>(null);
  protected readonly selectedObligation = signal<ObligationDto | null>(null);

  protected readonly formatRate = formatRate;
  /** Translated obligation source label (PIFOR stays a code). */
  protected sourceLabel(source: ObligationSource): string {
    return source === 'PIFOR' ? OBLIGATION_SOURCE_LABELS.PIFOR : this.i18n.tEnum('compliance.sources', source);
  }
  protected readonly states: readonly ObligationComplianceState[] = [
    'NON_COMPLIANT',
    'AT_RISK',
    'COMPLIANT',
  ];
  protected readonly sources: readonly ObligationSource[] = [
    'PIFOR',
    'MANDATORY_ASSIGNMENT',
    'CERTIFICATION',
  ];

  protected readonly obligationColumns = computed<readonly TableColumn<ObligationDto>[]>(() => [
    { key: 'employee', header: this.i18n.t('common.employee'), value: (o) => o.employee.fullName },
    {
      key: 'subject',
      header: this.i18n.t('common.obligation'),
      value: (o) => o.course?.title ?? o.certification?.name,
    },
    { key: 'sources', header: this.i18n.t('common.source'), hideBelow: 'md' },
    { key: 'targetDate', header: this.i18n.t('common.targetDate') },
    { key: 'trainingStatus', header: this.i18n.t('compliance.trainingStatus'), hideBelow: 'lg' },
    { key: 'complianceStatus', header: this.i18n.t('common.compliance') },
  ]);

  protected readonly pathColumns = computed<readonly TableColumn<LearningPathProgressDto>[]>(() => [
    { key: 'employee', header: this.i18n.t('common.employee'), value: (p) => p.employee.fullName },
    { key: 'pathName', header: this.i18n.t('common.learningPath') },
    {
      key: 'mandatory',
      header: this.i18n.t('compliance.paths.mandatoryDone'),
      value: (p) => p.mandatoryCompleted,
      align: 'end',
    },
    { key: 'progressPercent', header: this.i18n.t('common.progress'), align: 'end' },
    { key: 'targetDate', header: this.i18n.t('common.targetDate'), hideBelow: 'md' },
    { key: 'status', header: this.i18n.t('common.status') },
  ]);

  protected readonly ruleColumns = computed<readonly TableColumn<PiforRuleDto>[]>(() => [
    { key: 'priority', header: this.i18n.t('compliance.rules.priority'), align: 'end' },
    { key: 'category', header: this.i18n.t('common.category') },
    { key: 'businessUnit', header: this.i18n.t('compliance.rules.primaryBu') },
    { key: 'roleRegex', header: this.i18n.t('compliance.rules.roleRegex') },
    { key: 'targetGroup', header: this.i18n.t('compliance.rules.targetGroup') },
    { key: 'codes', header: this.i18n.t('compliance.rules.codes'), value: (r) => r.codes.map((c) => c.code).join(' ') },
    { key: 'matchedActiveEmployees', header: this.i18n.t('compliance.rules.matched'), align: 'end' },
  ]);

  protected setTab(tab: ComplianceTab): void {
    this.tab.set(tab);
  }

  protected onQueryChange(change: TableQuery): void {
    this.query.update((q) => ({
      ...q,
      page: change.pageIndex,
      size: change.pageSize,
      search: change.search || undefined,
    }));
  }

  protected onFilter(field: 'complianceState' | 'source' | 'businessUnitId', event: Event): void {
    const value = (event.target as HTMLSelectElement).value || undefined;
    this.query.update((q) => ({ ...q, page: 0, [field]: value }));
  }

  protected draftValue(param: BusinessParameterDto): string {
    return this.drafts()[param.key] ?? param.value;
  }

  protected onDraft(param: BusinessParameterDto, event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.drafts.update((d) => ({ ...d, [param.key]: value }));
  }

  protected inputType(param: BusinessParameterDto): string {
    switch (param.valueType) {
      case 'DATE':
        return 'date';
      case 'INTEGER':
      case 'DECIMAL':
        return 'number';
      default:
        return 'text';
    }
  }

  protected save(param: BusinessParameterDto): void {
    const value = this.draftValue(param);
    this.savingKey.set(param.key);
    this.api.updateParameter(param.key, value).subscribe({
      next: (saved) => {
        this.savingKey.set(null);
        this.clearDraft(param.key);
        this.toasts.success(
          this.i18n.t('compliance.savedToast', { key: saved.key }),
          this.i18n.t('compliance.savedDetail'),
        );
        this.refresh.update((n) => n + 1);
      },
      error: () => this.savingKey.set(null),
    });
  }

  protected reset(param: BusinessParameterDto): void {
    this.savingKey.set(param.key);
    this.api.resetParameter(param.key).subscribe({
      next: (saved) => {
        this.savingKey.set(null);
        this.clearDraft(param.key);
        this.toasts.success(
          this.i18n.t('compliance.resetToast', { key: saved.key }),
          this.i18n.t('compliance.resetDetail', { value: saved.defaultValue }),
        );
        this.refresh.update((n) => n + 1);
      },
      error: () => this.savingKey.set(null),
    });
  }

  protected recompute(): void {
    this.recomputing.set(true);
    this.api.recompute().subscribe({
      next: (result) => {
        this.recomputing.set(false);
        this.toasts.success(
          this.i18n.t('compliance.recomputedToast'),
          this.i18n.t('compliance.recomputedDetail', {
            obligations: result.obligations,
            employees: result.activeEmployees,
            date: result.referenceDate,
          }),
        );
        this.refresh.update((n) => n + 1);
      },
      error: () => this.recomputing.set(false),
    });
  }

  private clearDraft(key: string): void {
    this.drafts.update((d) => {
      const next = { ...d };
      delete next[key];
      return next;
    });
  }

  /** AT14: role-scoped CSV with the current obligation filters. */
  protected exportCsv(): void {
    this.exporting.set(true);
    this.assignmentsApi.exportObligations(this.query()).subscribe({
      next: (blob) => {
        this.exporting.set(false);
        saveBlob(blob, 'compliance-obligations.csv');
        this.toasts.success(
          this.i18n.t('compliance.exportReady'),
          this.i18n.t('compliance.exportDetail', { file: 'compliance-obligations.csv' }),
        );
      },
      error: () => this.exporting.set(false),
    });
  }
}
