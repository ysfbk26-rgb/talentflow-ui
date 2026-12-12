import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { of } from 'rxjs';
import type { Uuid } from '../../../core/api/api.models';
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
  AppModalComponent,
  AppStatusPillComponent,
  TableColumn,
  TableQuery,
  ToastService,
} from '../../../shared/ui';
import { prettyJson, saveBlob } from '../../../shared/utils/download';
import {
  CHANGE_ACTIONS,
  ChangeAction,
  ChangeLineDto,
  ChangeQuery,
  MovementDto,
} from '../models/ifcam.models';
import { IfcamApiService } from '../services/ifcam-api.service';

type Tab = 'sync' | 'movements';

@Component({
  selector: 'app-ifcam-page',
  imports: [
    DatePipe,
    AppBadgeComponent,
    AppButtonComponent,
    AppCardComponent,
    AppCellDirective,
    AppDataTableComponent,
    AppIconComponent,
    AppKpiCardComponent,
    AppModalComponent,
    AppStatusPillComponent,
    TranslatePipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './ifcam-page.component.html',
  styleUrl: './ifcam-page.component.scss',
})
export class IfcamPageComponent {
  private readonly api = inject(IfcamApiService);
  private readonly toasts = inject(ToastService);
  protected readonly i18n = inject(I18nService);

  protected readonly actions = CHANGE_ACTIONS;
  protected readonly tab = signal<Tab>('sync');
  protected readonly refresh = signal(0);
  protected readonly selectedRunId = signal<Uuid | null>(null);
  protected readonly query = signal<ChangeQuery>({ page: 0, size: 20 });
  protected readonly running = signal(false);
  protected readonly applying = signal(false);
  protected readonly downloading = signal<string | null>(null);
  protected readonly selectedChange = signal<ChangeLineDto | null>(null);
  protected readonly selectedMovement = signal<MovementDto | null>(null);

  protected readonly runs = rxResource({
    params: () => ({ r: this.refresh() }),
    stream: () => this.api.listRuns(0, 50),
  });
  protected readonly runList = computed(() => this.runs.value()?.content ?? []);
  protected readonly activeRunId = computed(
    () => this.selectedRunId() ?? this.runList()[0]?.id ?? null,
  );

  protected readonly detail = rxResource({
    params: () => ({ id: this.activeRunId(), r: this.refresh() }),
    stream: ({ params }) => (params.id ? this.api.run(params.id) : of(null)),
  });
  protected readonly run = computed(() => this.detail.value()?.run ?? null);
  protected readonly exceptionCodes = computed(() =>
    Object.entries(this.detail.value()?.exceptionsByCode ?? {}),
  );

  protected readonly changes = rxResource({
    params: () => ({ id: this.activeRunId(), q: this.query(), r: this.refresh() }),
    stream: ({ params }) => (params.id ? this.api.changes(params.id, params.q) : of(null)),
  });
  protected readonly changeRows = computed(() => this.changes.value()?.content ?? []);
  protected readonly changeTotal = computed(() => this.changes.value()?.totalElements ?? 0);

  protected readonly movements = rxResource({
    params: () => ({ r: this.refresh() }),
    stream: () => this.api.movements(),
  });
  protected readonly movementRows = computed(() => this.movements.value() ?? []);
  protected readonly pendingDue = computed(
    () => this.movementRows().filter((m) => m.status === 'PENDING' && m.due).length,
  );

  protected readonly changeColumns = computed<readonly TableColumn<ChangeLineDto>[]>(() => [
    { key: 'externalId', header: 'ExternalId', width: '10rem' },
    { key: 'action', header: this.i18n.t('ifcam.action'), width: '8rem' },
    { key: 'field', header: this.i18n.t('ifcam.field'), width: '14rem' },
    { key: 'before', header: this.i18n.t('common.before'), hideBelow: 'md' },
    { key: 'after', header: this.i18n.t('common.after'), hideBelow: 'md' },
  ]);

  protected readonly movementColumns = computed<readonly TableColumn<MovementDto>[]>(() => [
    { key: 'movementId', header: this.i18n.t('ifcam.movement'), width: '7rem' },
    { key: 'scenario', header: this.i18n.t('ifcam.scenario') },
    { key: 'employee', header: this.i18n.t('common.employee'), value: (m) => m.employeeName ?? m.employeeEmailBefore },
    {
      key: 'externalId',
      header: 'ExternalId',
      value: (m) => m.currentExternalId ?? m.externalIdBefore,
    },
    { key: 'effectiveDate', header: this.i18n.t('ifcam.effective'), width: '8rem' },
    { key: 'status', header: this.i18n.t('common.status'), width: '8rem' },
  ]);

  protected setTab(tab: Tab): void {
    this.tab.set(tab);
  }

  protected selectRun(event: Event): void {
    const id = (event.target as HTMLSelectElement).value;
    this.selectedRunId.set(id || null);
    this.query.update((q) => ({ ...q, page: 0 }));
  }

  protected onChangeQuery(q: TableQuery): void {
    this.query.update((cur) => ({ ...cur, page: q.pageIndex, size: q.pageSize, search: q.search }));
  }

  protected onActionFilter(event: Event): void {
    const action = (event.target as HTMLSelectElement).value as ChangeAction | '';
    this.query.update((q) => ({ ...q, action, page: 0 }));
  }

  protected runSync(): void {
    this.running.set(true);
    this.api.runSync().subscribe({
      next: (run) => {
        this.running.set(false);
        this.selectedRunId.set(run.id);
        this.refresh.update((v) => v + 1);
        this.toasts.success(
          this.i18n.t('ifcam.syncCompleted'),
          this.i18n.t('ifcam.syncCompletedDetail', {
            rows: run.totalRows,
            added: run.addedCount,
            removed: run.removedCount,
            modified: run.modifiedCount,
          }),
        );
      },
      error: () => this.running.set(false),
    });
  }

  protected applyMovements(): void {
    this.applying.set(true);
    this.api.applyMovements().subscribe({
      next: (res) => {
        this.applying.set(false);
        this.refresh.update((v) => v + 1);
        const msg = this.i18n.t('ifcam.movementsDetail', {
          applied: res.applied,
          already: res.alreadyApplied,
          notDue: res.notDue,
        });
        if (res.failed > 0) {
          this.toasts.warning(
            this.i18n.t('ifcam.movementsFailed'),
            msg + this.i18n.t('ifcam.failedSuffix', { count: res.failed }),
          );
        } else if (res.applied === 0) {
          this.toasts.info(this.i18n.t('ifcam.noDue'), msg);
        } else {
          this.toasts.success(this.i18n.t('ifcam.movementsApplied'), msg);
        }
      },
      error: () => this.applying.set(false),
    });
  }

  protected download(kind: 'directory' | 'change-report'): void {
    const run = this.run();
    if (!run) {
      return;
    }
    this.downloading.set(kind);
    this.api.download(run.id, kind).subscribe({
      next: (blob) => {
        this.downloading.set(null);
        const name = kind === 'directory' ? 'IFCAM_Directory_' : 'IFCAM_Change_Report_';
        saveBlob(blob, name + run.referenceDate + '.csv');
      },
      error: () => this.downloading.set(null),
    });
  }

  protected tone(action: ChangeAction): 'success' | 'danger' | 'warning' {
    return action === 'ADDED' ? 'success' : action === 'REMOVED' ? 'danger' : 'warning';
  }

  protected pretty(value: string | null | undefined): string {
    return prettyJson(value);
  }

  protected short(value: string | null | undefined): string {
    if (!value) {
      return '—';
    }
    return value.length > 80 ? value.slice(0, 80) + '…' : value;
  }
}
