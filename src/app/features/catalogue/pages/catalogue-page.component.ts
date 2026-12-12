import { CurrencyPipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { AuthService } from '../../../core/auth/auth.service';
import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { AssignDialogComponent } from '../components/assign-dialog.component';
import { BulkAssignDialogComponent } from '../components/bulk-assign-dialog.component';
import { CourseFormDialogComponent } from '../components/course-form-dialog.component';
import { CourseMenuAction, CourseRowMenuComponent } from '../components/course-row-menu.component';
import { RetireCourseDialogComponent } from '../components/retire-course-dialog.component';
import {
  AppBadgeComponent,
  AppButtonComponent,
  AppCardComponent,
  AppCellDirective,
  AppDataTableComponent,
  AppStatusPillComponent,
  TableColumn,
  TableQuery,
  ToastService,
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
    AppButtonComponent,
    AppCardComponent,
    AssignDialogComponent,
    BulkAssignDialogComponent,
    CourseFormDialogComponent,
    CourseRowMenuComponent,
    RetireCourseDialogComponent,
    AppCellDirective,
    AppDataTableComponent,
    AppStatusPillComponent,
    TranslatePipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './catalogue-page.component.html',
})
export class CataloguePageComponent {
  private readonly api = inject(CatalogueApiService);
  private readonly toasts = inject(ToastService);
  protected readonly auth = inject(AuthService);
  protected readonly i18n = inject(I18nService);

  protected readonly isTraining = computed(() => this.auth.hasRole('TRAINING'));
  protected readonly isManager = computed(() => this.auth.hasRole('MANAGER'));
  protected readonly isEmployee = computed(() => this.auth.hasRole('EMPLOYEE'));
  protected readonly formOpen = signal(false);
  protected readonly editing = signal<CourseDto | null>(null);
  protected readonly bulkOpen = signal(false);
  protected readonly bulkCourseId = signal<string | null>(null);
  protected readonly assigning = signal<CourseDto | null>(null);
  protected readonly acting = signal<string | null>(null);
  protected readonly retiring = signal<CourseDto | null>(null);
  protected readonly isInactive = (course: CourseDto) => !course.active;
  private readonly refresh = signal(0);

  protected readonly providers = Object.keys(PROVIDER_LABELS) as ProviderCode[];
  protected readonly providerLabels = PROVIDER_LABELS;
  protected readonly providerTones = PROVIDER_TONES;

  protected readonly query = signal<CourseQuery>({ page: 0, size: 20 });
  protected readonly courses = rxResource({
    params: () => ({ ...this.query(), r: this.refresh() }),
    stream: ({ params }) => {
      const { r: _r, ...q } = params;
      return this.api.courses(q);
    },
  });
  protected readonly paths = rxResource({ stream: () => this.api.learningPaths() });

  protected readonly courseRows = computed(() =>
    this.courses.hasValue() ? this.courses.value().content : [],
  );
  protected readonly courseTotal = computed(() =>
    this.courses.hasValue() ? this.courses.value().totalElements : 0,
  );
  protected readonly pathRows = computed(() => (this.paths.hasValue() ? this.paths.value() : []));

  protected readonly courseColumns = computed<readonly TableColumn<CourseDto>[]>(() => [
    { key: 'courseCode', header: this.i18n.t('common.code'), width: '120px' },
    { key: 'title', header: this.i18n.t('common.course') },
    { key: 'provider', header: this.i18n.t('common.provider') },
    { key: 'durationHours', header: this.i18n.t('catalogue.hours'), align: 'end', hideBelow: 'md' },
    { key: 'costEur', header: this.i18n.t('common.cost'), align: 'end', hideBelow: 'md' },
    { key: 'active', header: this.i18n.t('common.status') },
    { key: 'actions', header: '', searchable: false, align: 'end' },
  ]);

  protected readonly pathColumns = computed<readonly TableColumn<LearningPathDto>[]>(() => [
    { key: 'pathCode', header: this.i18n.t('common.code'), sortable: true, width: '140px' },
    { key: 'name', header: this.i18n.t('common.learningPath'), sortable: true },
    {
      key: 'modules',
      header: this.i18n.t('catalogue.modules'),
      value: (p) => p.modules.length,
      sortable: true,
      align: 'end',
      searchable: false,
    },
    {
      key: 'mandatoryModuleCount',
      header: this.i18n.t('common.mandatory'),
      sortable: true,
      align: 'end',
      searchable: false,
    },
  ]);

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

  protected openCreate(): void {
    this.editing.set(null);
    this.formOpen.set(true);
  }

  protected openEdit(course: CourseDto): void {
    this.editing.set(course);
    this.formOpen.set(true);
  }

  protected onSaved(): void {
    this.formOpen.set(false);
    this.refresh.update((n) => n + 1);
  }

  protected openBulk(course: CourseDto | null): void {
    this.bulkCourseId.set(course?.id ?? null);
    this.bulkOpen.set(true);
  }

  protected onMenuAction(action: CourseMenuAction, course: CourseDto): void {
    switch (action) {
      case 'edit':
        this.openEdit(course);
        break;
      case 'assign':
        this.openBulk(course);
        break;
      case 'open':
        if (course.externalUrl) window.open(course.externalUrl, '_blank', 'noopener');
        break;
      case 'retire':
        this.retiring.set(course);
        break;
      case 'reactivate':
        this.setActive(course, true);
        break;
    }
  }

  /** Confirmed in the dialog: close the course to new enrolment, with Undo in the toast. */
  protected retire(course: CourseDto): void {
    this.setActive(course, false, () => this.retiring.set(null));
  }

  private setActive(course: CourseDto, active: boolean, done?: () => void): void {
    this.acting.set(course.id);
    this.api.setActive(course.id, active).subscribe({
      next: (updated) => {
        this.acting.set(null);
        done?.();
        this.refresh.update((n) => n + 1);
        if (updated.active) {
          this.toasts.success(
            'Course reactivated',
            updated.courseCode + ' is open for enrolment again.',
          );
          return;
        }
        this.toasts.show({
          tone: 'success',
          title: 'Course retired',
          message:
            updated.courseCode + ' is closed to new enrolment. Existing obligations are kept.',
          durationMs: 8000,
          action: { label: 'Undo', run: () => this.setActive(updated, true) },
        });
      },
      error: () => this.acting.set(null),
    });
  }

  protected enrol(course: CourseDto): void {
    this.acting.set(course.id);
    this.api.enrol(course.id).subscribe({
      next: () => {
        this.acting.set(null);
        this.toasts.success(
          this.i18n.t('catalogue.enrolled'),
          this.i18n.t('catalogue.enrolledDetail', { title: course.title }),
        );
      },
      error: () => this.acting.set(null),
    });
  }
}
