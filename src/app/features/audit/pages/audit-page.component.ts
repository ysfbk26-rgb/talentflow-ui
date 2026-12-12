import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { of } from 'rxjs';
import type { Uuid } from '../../../core/api/api.models';
import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import {
  AppBadgeComponent,
  AppCellDirective,
  AppDataTableComponent,
  AppModalComponent,
  TableColumn,
  TableQuery,
} from '../../../shared/ui';
import { prettyJson } from '../../../shared/utils/download';
import type { AuditEventDto, AuditQuery } from '../models/audit.models';
import { AuditApiService } from '../services/audit-api.service';

@Component({
  selector: 'app-audit-page',
  imports: [
    DatePipe,
    AppBadgeComponent,
    AppCellDirective,
    AppDataTableComponent,
    AppModalComponent,
    TranslatePipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './audit-page.component.html',
  styleUrl: './audit-page.component.scss',
})
export class AuditPageComponent {
  private readonly api = inject(AuditApiService);
  protected readonly i18n = inject(I18nService);

  protected readonly query = signal<AuditQuery>({ page: 0, size: 20 });
  protected readonly selectedId = signal<Uuid | null>(null);

  protected readonly facets = rxResource({ stream: () => this.api.facets() });
  protected readonly events = rxResource({
    params: () => this.query(),
    stream: ({ params }) => this.api.events(params),
  });
  protected readonly rows = computed(() => this.events.value()?.content ?? []);
  protected readonly total = computed(() => this.events.value()?.totalElements ?? 0);
  protected readonly detail = rxResource({
    params: () => ({ id: this.selectedId() }),
    stream: ({ params }) => (params.id ? this.api.event(params.id) : of(null)),
  });

  protected readonly columns = computed<readonly TableColumn<AuditEventDto>[]>(() => [
    { key: 'occurredAt', header: this.i18n.t('audit.when'), width: '11rem' },
    { key: 'eventType', header: this.i18n.t('audit.eventCol') },
    { key: 'entity', header: this.i18n.t('audit.entity'), value: (e) => e.entityType + ' ' + (e.entityId ?? '') },
    { key: 'actor', header: this.i18n.t('audit.actor'), value: (e) => e.actorEmail ?? 'system', hideBelow: 'md' },
    { key: 'message', header: this.i18n.t('common.details'), hideBelow: 'lg' },
  ]);

  protected onQueryChange(q: TableQuery): void {
    this.query.update((cur) => ({ ...cur, page: q.pageIndex, size: q.pageSize, search: q.search }));
  }

  protected filter(
    key: 'eventType' | 'entityType' | 'actorRole' | 'from' | 'to',
    event: Event,
  ): void {
    const value = (event.target as HTMLInputElement | HTMLSelectElement).value;
    this.query.update((q) => ({ ...q, [key]: value, page: 0 }));
  }

  protected pretty(value: string | null | undefined): string {
    return prettyJson(value) || '—';
  }
}
