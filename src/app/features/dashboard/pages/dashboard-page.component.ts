import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { map } from 'rxjs';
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
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './dashboard-page.component.html',
})
export class DashboardPageComponent {
  protected readonly auth = inject(AuthService);
  private readonly employeesApi = inject(EmployeesApiService);
  private readonly catalogueApi = inject(CatalogueApiService);
  private readonly importsApi = inject(ImportsApiService);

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
