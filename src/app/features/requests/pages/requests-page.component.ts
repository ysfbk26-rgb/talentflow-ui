import { CurrencyPipe, DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { of } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { CatalogueApiService } from '../../catalogue/services/catalogue-api.service';
import {
  AppBadgeComponent,
  AppButtonComponent,
  AppCardComponent,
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
  APPROVAL_ROLES,
  ApprovalDecision,
  ApprovalRole,
  ApproverRoleDto,
  REQUEST_STATES,
  RequestDto,
  RequestQuery,
  stageStates,
} from '../models/requests.models';
import { RequestsApiService } from '../services/requests-api.service';

type RequestsTab = 'requests' | 'approvers';

interface NewRequestForm {
  courseId: string;
  title: string;
  costEur: string;
  durationHours: string;
  costCentre: string;
  justification: string;
}

const EMPTY_FORM: NewRequestForm = {
  courseId: '',
  title: '',
  costEur: '',
  durationHours: '',
  costCentre: '',
  justification: '',
};

@Component({
  selector: 'app-requests-page',
  imports: [
    CurrencyPipe,
    DatePipe,
    AppBadgeComponent,
    AppButtonComponent,
    AppCardComponent,
    AppCellDirective,
    AppDataTableComponent,
    AppIconComponent,
    AppModalComponent,
    AppStatusPillComponent,
    TranslatePipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './requests-page.component.html',
  styleUrl: './requests-page.component.scss',
})
export class RequestsPageComponent {
  private readonly api = inject(RequestsApiService);
  private readonly catalogue = inject(CatalogueApiService);
  private readonly toasts = inject(ToastService);
  protected readonly auth = inject(AuthService);
  protected readonly i18n = inject(I18nService);

  protected readonly states = REQUEST_STATES;
  protected readonly roles = APPROVAL_ROLES;
  protected readonly stageStates = stageStates;
  protected readonly isTraining = computed(() => this.auth.hasRole('TRAINING'));
  protected readonly isApprover = computed(() =>
    this.auth.hasRole('MANAGER', 'TRAINING', 'FINANCE'),
  );

  protected readonly tab = signal<RequestsTab>('requests');
  protected readonly refresh = signal(0);
  protected readonly query = signal<RequestQuery>({ page: 0, size: 20 });

  protected readonly requests = rxResource({
    params: () => ({ ...this.query(), r: this.refresh() }),
    stream: ({ params }) => {
      const { r: _ignored, ...query } = params;
      return this.api.list(query);
    },
  });
  protected readonly rows = computed(() =>
    this.requests.hasValue() ? this.requests.value().content : [],
  );
  protected readonly total = computed(() =>
    this.requests.hasValue() ? this.requests.value().totalElements : 0,
  );

  protected readonly columns = computed<readonly TableColumn<RequestDto>[]>(() => [
    { key: 'requestCode', header: this.i18n.t('requests.request'), width: '9rem' },
    { key: 'employee', header: this.i18n.t('common.employee') },
    { key: 'subject', header: this.i18n.t('requests.courseTitle') },
    { key: 'cost', header: this.i18n.t('common.cost'), align: 'end', hideBelow: 'sm' },
    { key: 'stages', header: this.i18n.t('requests.approvalStages'), hideBelow: 'md' },
    { key: 'state', header: this.i18n.t('common.state') },
  ]);

  // Detail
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
  protected readonly comment = signal('');
  protected readonly deciding = signal<ApprovalDecision | null>(null);

  // New request
  protected readonly newOpen = signal(false);
  protected readonly form = signal<NewRequestForm>({ ...EMPTY_FORM });
  protected readonly submitting = signal(false);
  protected readonly courses = rxResource({
    params: () => (this.newOpen() ? true : undefined),
    stream: ({ params }) => (params ? this.catalogue.courses({ page: 0, size: 200 }) : of(null)),
  });
  protected readonly courseOptions = computed(() => {
    const page = this.courses.hasValue() ? this.courses.value() : null;
    return page ? page.content : [];
  });

  // Approver configuration
  protected readonly approvers = rxResource({
    params: () => (this.isApprover() ? { r: this.refresh() } : undefined),
    stream: ({ params }) => (params ? this.api.approvers() : of([] as ApproverRoleDto[])),
  });
  protected readonly approverRows = computed(() =>
    this.approvers.hasValue() ? this.approvers.value() : [],
  );
  protected readonly candidateRole = signal<ApprovalRole | null>(null);
  protected readonly candidates = rxResource({
    params: () => {
      const role = this.candidateRole();
      return role && this.isTraining() ? { role } : undefined;
    },
    stream: ({ params }) => this.api.approverCandidates(params.role),
  });
  protected readonly candidateRows = computed(() =>
    this.candidates.hasValue() ? this.candidates.value() : [],
  );
  protected readonly approverEmail = signal('');
  protected readonly savingApprover = signal(false);

  protected setTab(tab: RequestsTab): void {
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

  protected onStateFilter(event: Event): void {
    const value = (event.target as HTMLSelectElement).value as RequestQuery['state'];
    this.query.update((q) => ({ ...q, page: 0, state: value || undefined }));
  }

  protected onPaidFilter(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.query.update((q) => ({
      ...q,
      page: 0,
      paid: value === '' ? undefined : value === 'true',
    }));
  }

  protected togglePendingMine(): void {
    this.query.update((q) => ({
      ...q,
      page: 0,
      pendingMyApproval: q.pendingMyApproval ? undefined : true,
    }));
  }

  protected open(row: RequestDto): void {
    this.comment.set('');
    this.selectedId.set(row.id);
  }

  protected close(): void {
    this.selectedId.set(null);
  }

  protected inputValue(event: Event): string {
    return (event.target as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement).value;
  }

  protected decide(decision: ApprovalDecision): void {
    const r = this.selected();
    if (!r) {
      return;
    }
    this.deciding.set(decision);
    this.api.decide(r.id, { decision, comment: this.comment().trim() || null }).subscribe({
      next: (updated) => {
        this.deciding.set(null);
        this.toasts.success(
          this.i18n.t(decision === 'APPROVED' ? 'requests.approvedToast' : 'requests.rejectedToast'),
          this.i18n.t('requests.decidedDetail', {
            code: updated.requestCode,
            state: this.i18n.tEnum('status', updated.state),
          }) +
            (updated.currentStage
              ? this.i18n.t('requests.decidedNext', {
                  stage: this.i18n.t('roles.' + updated.currentStage),
                })
              : ''),
        );
        this.refresh.update((v) => v + 1);
      },
      error: () => this.deciding.set(null),
    });
  }

  protected openNew(): void {
    this.form.set({ ...EMPTY_FORM });
    this.newOpen.set(true);
  }

  protected patchForm(key: keyof NewRequestForm, event: Event): void {
    const value = this.inputValue(event);
    this.form.update((f) => {
      const next = { ...f, [key]: value };
      if (key === 'courseId' && value) {
        const course = this.courseOptions().find((c) => c.id === value);
        if (course) {
          next.costEur = course.costEur != null ? String(course.costEur) : next.costEur;
          next.durationHours =
            course.durationHours != null ? String(course.durationHours) : next.durationHours;
        }
      }
      return next;
    });
  }

  protected readonly formValid = computed(() => {
    const f = this.form();
    const cost = Number(f.costEur);
    return (
      (f.courseId !== '' || f.title.trim() !== '') &&
      f.costEur.trim() !== '' &&
      !Number.isNaN(cost) &&
      cost >= 0 &&
      f.justification.trim().length > 0
    );
  });

  protected submit(): void {
    if (!this.formValid()) {
      return;
    }
    const f = this.form();
    this.submitting.set(true);
    this.api
      .submit({
        courseId: f.courseId || null,
        title: f.title.trim() || null,
        costEur: Number(f.costEur),
        durationHours: f.durationHours.trim() === '' ? null : Number(f.durationHours),
        costCentre: f.costCentre.trim() || null,
        justification: f.justification.trim(),
      })
      .subscribe({
        next: (created) => {
          this.submitting.set(false);
          this.newOpen.set(false);
          this.toasts.success(
            this.i18n.t('requests.submittedToast'),
            this.i18n.t('requests.submittedDetail', {
              code: created.requestCode,
              stage: created.currentStage
                ? this.i18n.t('roles.' + created.currentStage)
                : this.i18n.t('requests.approval'),
            }),
          );
          this.refresh.update((v) => v + 1);
        },
        error: () => this.submitting.set(false),
      });
  }

  protected pickRole(role: ApprovalRole): void {
    this.approverEmail.set('');
    this.candidateRole.set(role);
  }

  protected saveApprover(): void {
    const role = this.candidateRole();
    const email = this.approverEmail().trim();
    if (!role || !email) {
      return;
    }
    this.savingApprover.set(true);
    this.api.updateApprover(role, { email }).subscribe({
      next: () => {
        this.savingApprover.set(false);
        this.toasts.success(
          this.i18n.t('requests.approverUpdated'),
          this.i18n.t('requests.approverUpdatedDetail', {
            role: this.i18n.t('roles.' + role),
            email,
          }),
        );
        this.candidateRole.set(null);
        this.refresh.update((v) => v + 1);
      },
      error: () => this.savingApprover.set(false),
    });
  }
}
