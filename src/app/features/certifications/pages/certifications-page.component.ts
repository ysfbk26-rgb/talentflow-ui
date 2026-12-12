import { CurrencyPipe, DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { AuthService } from '../../../core/auth/auth.service';
import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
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
  CERTIFICATION_STATES,
  CertificationDto,
  CertificationQuery,
  CertificationValidationState,
} from '../models/certifications.models';
import { CertificationsApiService } from '../services/certifications-api.service';

interface CertForm {
  name: string;
  issuer: string;
  obtainedDate: string;
  expiryDate: string;
  roleRelevant: boolean;
  evidenceReference: string;
  costEur: string;
  replacesCertificationId: string;
  justification: string;
}

const EMPTY: CertForm = {
  name: '',
  issuer: '',
  obtainedDate: '',
  expiryDate: '',
  roleRelevant: true,
  evidenceReference: '',
  costEur: '0',
  replacesCertificationId: '',
  justification: '',
};

@Component({
  selector: 'app-certifications-page',
  imports: [
    CurrencyPipe,
    DatePipe,
    AppBadgeComponent,
    AppButtonComponent,
    AppCellDirective,
    AppDataTableComponent,
    AppIconComponent,
    AppModalComponent,
    AppStatusPillComponent,
    TranslatePipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './certifications-page.component.html',
  styleUrl: './certifications-page.component.scss',
})
export class CertificationsPageComponent {
  private readonly api = inject(CertificationsApiService);
  private readonly toasts = inject(ToastService);
  protected readonly auth = inject(AuthService);
  protected readonly i18n = inject(I18nService);

  protected readonly states = CERTIFICATION_STATES;
  protected readonly isTraining = computed(() => this.auth.hasRole('TRAINING'));
  protected readonly refresh = signal(0);
  protected readonly query = signal<CertificationQuery>({ page: 0, size: 20 });

  protected readonly certifications = rxResource({
    params: () => ({ ...this.query(), r: this.refresh() }),
    stream: ({ params }) => {
      const { r: _ignored, ...query } = params;
      return this.api.list(query);
    },
  });
  protected readonly rows = computed(() =>
    this.certifications.hasValue() ? this.certifications.value().content : [],
  );
  protected readonly total = computed(() =>
    this.certifications.hasValue() ? this.certifications.value().totalElements : 0,
  );

  protected readonly columns = computed<readonly TableColumn<CertificationDto>[]>(() => [
    { key: 'name', header: this.i18n.t('common.certification') },
    { key: 'employee', header: this.i18n.t('common.employee'), hideBelow: 'sm' },
    { key: 'dates', header: this.i18n.t('certifications.obtainedExpires'), hideBelow: 'md' },
    { key: 'relevance', header: this.i18n.t('certifications.roleRelevant'), hideBelow: 'md' },
    { key: 'state', header: this.i18n.t('certifications.validation') },
    { key: 'actions', header: '', align: 'end' },
  ]);

  protected readonly selectedId = signal<string | null>(null);
  protected readonly detail = rxResource({
    params: () => {
      const id = this.selectedId();
      return id ? { id, r: this.refresh() } : undefined;
    },
    stream: ({ params }) => this.api.get(params.id),
  });
  protected readonly selected = computed(() =>
    this.detail.hasValue() ? this.detail.value() : null,
  );
  protected readonly rejectReason = signal('');
  protected readonly acting = signal<string | null>(null);

  protected readonly formOpen = signal(false);
  protected readonly form = signal<CertForm>({ ...EMPTY });
  protected readonly submitting = signal(false);
  protected readonly renewable = computed(() =>
    this.rows().filter((c) => c.validationState !== 'REJECTED'),
  );

  protected readonly formValid = computed(() => {
    const f = this.form();
    const cost = Number(f.costEur || '0');
    return (
      f.name.trim() !== '' &&
      f.issuer.trim() !== '' &&
      f.obtainedDate !== '' &&
      f.expiryDate !== '' &&
      f.expiryDate >= f.obtainedDate &&
      f.evidenceReference.trim() !== '' &&
      !Number.isNaN(cost) &&
      cost >= 0
    );
  });

  protected onQueryChange(change: TableQuery): void {
    this.query.update((q) => ({
      ...q,
      page: change.pageIndex,
      size: change.pageSize,
      search: change.search || undefined,
    }));
  }

  protected onStateFilter(event: Event): void {
    const value = (event.target as HTMLSelectElement).value as CertificationValidationState | '';
    this.query.update((q) => ({ ...q, page: 0, validationState: value || undefined }));
  }

  protected onRelevantFilter(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.query.update((q) => ({
      ...q,
      page: 0,
      roleRelevant: value === '' ? undefined : value === 'true',
    }));
  }

  protected inputValue(event: Event): string {
    return (event.target as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement).value;
  }

  protected open(row: CertificationDto): void {
    this.rejectReason.set('');
    this.selectedId.set(row.id);
  }

  protected openNew(renew: CertificationDto | null = null): void {
    this.form.set(
      renew
        ? {
            ...EMPTY,
            name: renew.name,
            issuer: renew.issuer,
            roleRelevant: renew.roleRelevant,
            replacesCertificationId: renew.id,
          }
        : { ...EMPTY },
    );
    this.selectedId.set(null);
    this.formOpen.set(true);
  }

  protected patch(key: keyof CertForm, event: Event): void {
    const target = event.target as HTMLInputElement;
    const value = key === 'roleRelevant' ? target.checked : this.inputValue(event);
    this.form.update((f) => ({ ...f, [key]: value }));
  }

  protected submit(): void {
    if (!this.formValid()) {
      return;
    }
    const f = this.form();
    this.submitting.set(true);
    this.api
      .submit({
        name: f.name.trim(),
        issuer: f.issuer.trim(),
        obtainedDate: f.obtainedDate,
        expiryDate: f.expiryDate,
        roleRelevant: f.roleRelevant,
        evidenceReference: f.evidenceReference.trim(),
        costEur: Number(f.costEur || '0'),
        replacesCertificationId: f.replacesCertificationId || null,
        justification: f.justification.trim() || null,
      })
      .subscribe({
        next: (c) => {
          this.submitting.set(false);
          this.formOpen.set(false);
          this.toasts.success(
            this.i18n.t('certifications.registeredToast'),
            this.i18n.t(
              c.linkedRequestId
                ? 'certifications.registeredFeeDetail'
                : 'certifications.registeredDetail',
              { code: c.certificationCode },
            ),
          );
          this.refresh.update((v) => v + 1);
        },
        error: () => this.submitting.set(false),
      });
  }

  protected validate(c: CertificationDto): void {
    this.acting.set(c.id + ':validate');
    this.api.validate(c.id).subscribe({
      next: (updated) => {
        this.acting.set(null);
        this.toasts.success(
          this.i18n.t('certifications.validatedToast'),
          this.i18n.t('certifications.validatedDetail', { name: updated.name }),
        );
        this.refresh.update((v) => v + 1);
      },
      error: () => this.acting.set(null),
    });
  }

  protected reject(c: CertificationDto): void {
    this.acting.set(c.id + ':reject');
    this.api.reject(c.id, { reason: this.rejectReason().trim() || null }).subscribe({
      next: (updated) => {
        this.acting.set(null);
        this.toasts.info(
          this.i18n.t('certifications.rejectedToast'),
          this.i18n.t('certifications.rejectedDetail', { name: updated.name }),
        );
        this.refresh.update((v) => v + 1);
      },
      error: () => this.acting.set(null),
    });
  }
}
