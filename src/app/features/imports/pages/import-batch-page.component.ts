import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import {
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
import {
  DiagnosticQuery,
  DiagnosticSeverity,
  IMPORT_SOURCE_LABELS,
  ImportDiagnostic,
  ImportDisposition,
} from '../models/import.models';
import { ImportsApiService } from '../services/imports-api.service';

interface CodeCount {
  readonly code: string;
  readonly count: number;
}

@Component({
  selector: 'app-import-batch-page',
  imports: [
    DatePipe,
    RouterLink,
    TranslatePipe,
    AppButtonComponent,
    AppCardComponent,
    AppCellDirective,
    AppDataTableComponent,
    AppIconComponent,
    AppKpiCardComponent,
    AppStatusPillComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './import-batch-page.component.html',
})
export class ImportBatchPageComponent {
  /** Route param :id (withComponentInputBinding). */
  readonly id = input.required<string>();

  private readonly api = inject(ImportsApiService);
  protected readonly i18n = inject(I18nService);
  protected sourceLabel(type: keyof typeof IMPORT_SOURCE_LABELS): string {
    const key = 'imports.sources.' + type;
    return this.i18n.has(key) ? this.i18n.t(key) : IMPORT_SOURCE_LABELS[type];
  }

  protected readonly detail = rxResource({
    params: () => this.id(),
    stream: ({ params }) => this.api.batch(params),
  });
  protected readonly diagQuery = signal<DiagnosticQuery>({ page: 0, size: 20 });
  protected readonly diagnostics = rxResource({
    params: () => ({ id: this.id(), query: this.diagQuery() }),
    stream: ({ params }) => this.api.diagnostics(params.id, params.query),
  });

  protected readonly batch = computed(() =>
    this.detail.hasValue() ? this.detail.value().batch : null,
  );
  protected readonly dispositions = computed(() =>
    this.detail.hasValue()
      ? (Object.entries(this.detail.value().dispositionCounts) as [ImportDisposition, number][])
      : [],
  );
  protected readonly codeRows = computed<CodeCount[]>(() =>
    this.detail.hasValue()
      ? Object.entries(this.detail.value().diagnosticCodeCounts).map(([code, count]) => ({
          code,
          count,
        }))
      : [],
  );
  protected readonly diagRows = computed(() =>
    this.diagnostics.hasValue() ? this.diagnostics.value().content : [],
  );
  protected readonly diagTotal = computed(() =>
    this.diagnostics.hasValue() ? this.diagnostics.value().totalElements : 0,
  );

  protected readonly codeColumns = computed<readonly TableColumn<CodeCount>[]>(() => [
    { key: 'code', header: this.i18n.t('imports.batch.diagnosticCode'), sortable: true },
    { key: 'count', header: this.i18n.t('common.rows'), sortable: true, align: 'end' },
  ]);
  protected readonly diagColumns = computed<readonly TableColumn<ImportDiagnostic>[]>(() => [
    { key: 'sourceRowNumber', header: this.i18n.t('imports.batch.row'), width: '80px' },
    { key: 'severity', header: this.i18n.t('imports.batch.severity') },
    { key: 'code', header: this.i18n.t('common.code') },
    { key: 'disposition', header: this.i18n.t('imports.batch.disposition'), hideBelow: 'md' },
    { key: 'message', header: this.i18n.t('common.message') },
  ]);

  constructor() {
    // A new batch id starts again from the first diagnostics page.
    effect(() => {
      this.id();
      this.diagQuery.set({ page: 0, size: 20 });
    });
  }

  protected onDiagQueryChange(change: TableQuery): void {
    this.diagQuery.update((q) => ({ ...q, page: change.pageIndex, size: change.pageSize }));
  }

  protected onSeverityChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value as DiagnosticSeverity | '';
    this.diagQuery.update((q) => ({ ...q, page: 0, severity: value || undefined }));
  }
}
