import { DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';
import {
  AppBadgeComponent,
  AppButtonComponent,
  AppCellDirective,
  AppDataTableComponent,
  AppIconComponent,
  AppModalComponent,
  AppStatusPillComponent,
  TableColumn,
  TableQuery,
  ToastService,
} from '../../../shared/ui';
import {
  BatchQuery,
  IMPORT_SOURCE_LABELS,
  ImportBatchSummary,
  ImportSourceType,
} from '../models/import.models';
import { ImportsApiService } from '../services/imports-api.service';

@Component({
  selector: 'app-imports-page',
  imports: [
    DatePipe,
    DecimalPipe,
    ReactiveFormsModule,
    AppBadgeComponent,
    AppButtonComponent,
    AppCellDirective,
    AppDataTableComponent,
    AppIconComponent,
    AppModalComponent,
    AppStatusPillComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './imports-page.component.html',
})
export class ImportsPageComponent {
  private readonly api = inject(ImportsApiService);
  private readonly router = inject(Router);
  private readonly toasts = inject(ToastService);
  private readonly fb = inject(NonNullableFormBuilder);

  protected readonly labels = IMPORT_SOURCE_LABELS;
  protected readonly query = signal<BatchQuery>({ page: 0, size: 20 });
  protected readonly batches = rxResource({
    params: () => this.query(),
    stream: ({ params }) => this.api.batches(params),
  });
  protected readonly sourceTypes = rxResource({ stream: () => this.api.sourceTypes() });

  protected readonly rows = computed(() =>
    this.batches.hasValue() ? this.batches.value().content : [],
  );
  protected readonly total = computed(() =>
    this.batches.hasValue() ? this.batches.value().totalElements : 0,
  );
  protected readonly sourceTypeOptions = computed(() =>
    (this.sourceTypes.hasValue() ? [...this.sourceTypes.value()] : []).sort((a, b) =>
      IMPORT_SOURCE_LABELS[a].localeCompare(IMPORT_SOURCE_LABELS[b]),
    ),
  );

  protected readonly columns: readonly TableColumn<ImportBatchSummary>[] = [
    { key: 'fileName', header: 'File' },
    { key: 'status', header: 'Status' },
    { key: 'rowCount', header: 'Rows', align: 'end' },
    { key: 'importedCount', header: 'Imported', align: 'end' },
    { key: 'diagnosticCount', header: 'Diagnostics', align: 'end' },
    { key: 'importedBy', header: 'Imported by', hideBelow: 'lg' },
    { key: 'startedAt', header: 'Started', hideBelow: 'md' },
  ];

  protected readonly uploadOpen = signal(false);
  protected readonly uploading = signal(false);
  protected readonly file = signal<File | null>(null);
  protected readonly uploadForm = this.fb.group({
    sourceType: this.fb.control<ImportSourceType | ''>('', Validators.required),
    periodLabel: this.fb.control('', Validators.maxLength(100)),
  });

  protected onQueryChange(change: TableQuery): void {
    this.query.update((q) => ({ ...q, page: change.pageIndex, size: change.pageSize }));
  }

  protected onSourceFilter(event: Event): void {
    const value = (event.target as HTMLSelectElement).value as ImportSourceType | '';
    this.query.update((q) => ({ ...q, page: 0, sourceType: value || undefined }));
  }

  protected openBatch(batch: ImportBatchSummary): void {
    void this.router.navigate(['/imports', 'batches', batch.id]);
  }

  protected openUpload(): void {
    this.uploadForm.reset();
    this.file.set(null);
    this.uploadOpen.set(true);
  }

  protected onFileSelected(event: Event): void {
    this.file.set((event.target as HTMLInputElement).files?.item(0) ?? null);
  }

  protected submitUpload(): void {
    const file = this.file();
    const { sourceType, periodLabel } = this.uploadForm.getRawValue();
    if (!file || !sourceType || this.uploadForm.invalid) {
      this.uploadForm.markAllAsTouched();
      return;
    }
    this.uploading.set(true);
    this.api
      .upload(sourceType, file, periodLabel.trim() || undefined)
      .pipe(finalize(() => this.uploading.set(false)))
      .subscribe({
        next: (batch) => {
          this.toasts.success(
            'Import finished',
            batch.fileName +
              ': ' +
              batch.importedCount +
              ' imported, ' +
              batch.diagnosticCount +
              ' diagnostic(s).',
          );
          this.uploadOpen.set(false);
          this.batches.reload();
        },
      });
  }
}
