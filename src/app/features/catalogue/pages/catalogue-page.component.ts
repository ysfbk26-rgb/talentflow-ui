import { CurrencyPipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import {
  AppBadgeComponent,
  AppCardComponent,
  AppCellDirective,
  AppDataTableComponent,
  AppStatusPillComponent,
  TableColumn,
  TableQuery,
} from '../../../shared/ui';
import {
  CourseDto,
  CourseQuery,
  LearningPathDto,
  PROVIDER_LABELS,
  PROVIDER_TONES,
  ProviderCode,
} from '../models/catalogue.models';
import { CatalogueApiService } from '../services/catalogue-api.service';

@Component({
  selector: 'app-catalogue-page',
  imports: [
    CurrencyPipe,
    DecimalPipe,
    AppBadgeComponent,
    AppCardComponent,
    AppCellDirective,
    AppDataTableComponent,
    AppStatusPillComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './catalogue-page.component.html',
})
export class CataloguePageComponent {
  private readonly api = inject(CatalogueApiService);

  protected readonly providers = Object.keys(PROVIDER_LABELS) as ProviderCode[];
  protected readonly providerLabels = PROVIDER_LABELS;
  protected readonly providerTones = PROVIDER_TONES;

  protected readonly query = signal<CourseQuery>({ page: 0, size: 20 });
  protected readonly courses = rxResource({
    params: () => this.query(),
    stream: ({ params }) => this.api.courses(params),
  });
  protected readonly paths = rxResource({ stream: () => this.api.learningPaths() });

  protected readonly courseRows = computed(() =>
    this.courses.hasValue() ? this.courses.value().content : [],
  );
  protected readonly courseTotal = computed(() =>
    this.courses.hasValue() ? this.courses.value().totalElements : 0,
  );
  protected readonly pathRows = computed(() => (this.paths.hasValue() ? this.paths.value() : []));

  protected readonly courseColumns: readonly TableColumn<CourseDto>[] = [
    { key: 'courseCode', header: 'Code', width: '120px' },
    { key: 'title', header: 'Course' },
    { key: 'provider', header: 'Provider' },
    { key: 'durationHours', header: 'Hours', align: 'end', hideBelow: 'md' },
    { key: 'costEur', header: 'Cost', align: 'end', hideBelow: 'md' },
    { key: 'active', header: 'Status' },
  ];

  protected readonly pathColumns: readonly TableColumn<LearningPathDto>[] = [
    { key: 'pathCode', header: 'Code', sortable: true, width: '140px' },
    { key: 'name', header: 'Learning path', sortable: true },
    {
      key: 'modules',
      header: 'Modules',
      value: (p) => p.modules.length,
      sortable: true,
      align: 'end',
      searchable: false,
    },
    {
      key: 'mandatoryModuleCount',
      header: 'Mandatory',
      sortable: true,
      align: 'end',
      searchable: false,
    },
  ];

  protected onQueryChange(change: TableQuery): void {
    this.query.update((q) => ({
      ...q,
      page: change.pageIndex,
      size: change.pageSize,
      search: change.search || undefined,
    }));
  }

  protected onProviderChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value as ProviderCode | '';
    this.query.update((q) => ({ ...q, page: 0, provider: value || undefined }));
  }

  protected onPaidChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.query.update((q) => ({
      ...q,
      page: 0,
      paid: value === '' ? undefined : value === 'true',
    }));
  }
}
