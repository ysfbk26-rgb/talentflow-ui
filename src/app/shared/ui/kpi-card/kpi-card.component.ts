import { DecimalPipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  inject,
  booleanAttribute,
  computed,
  input,
} from '@angular/core';
import { AppIconComponent } from '../icon/icon.component';
import { I18nService } from '../../../core/i18n/i18n.service';
import { IconName } from '../icon/icons';

export type KpiTone = 'primary' | 'success' | 'warning' | 'danger' | 'neutral';

/** <app-kpi-card label="Compliance rate" [value]="92.4" suffix="%" [delta]="3.1" icon="shield-check" /> */
@Component({
  selector: 'app-kpi-card',
  imports: [AppIconComponent, DecimalPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': '"kpi--" + tone()' },
  templateUrl: './kpi-card.component.html',
  styleUrl: './kpi-card.component.scss',
})
export class AppKpiCardComponent {
  readonly label = input.required<string>();
  readonly value = input<string | number | null | undefined>(null);
  readonly suffix = input<string>('');
  readonly hint = input<string>('');
  /** Change vs previous period, e.g. 3.2 or -1.5 (shown as +3.2 / -1.5). */
  readonly delta = input<number | null>(null);
  readonly deltaSuffix = input<string>('%');
  /** Set false for metrics where a decrease is good (e.g. overdue items). */
  readonly positiveIsGood = input(true, { transform: booleanAttribute });
  readonly tone = input<KpiTone>('primary');
  readonly icon = input<IconName | null>(null);
  readonly loading = input(false, { transform: booleanAttribute });

  protected readonly i18n = inject(I18nService);

  protected readonly isNumber = computed(() => typeof this.value() === 'number');
  protected readonly trend = computed(() => {
    const delta = this.delta() ?? 0;
    return delta > 0 ? 'up' : delta < 0 ? 'down' : 'flat';
  });
  protected readonly deltaTone = computed(() => {
    const trend = this.trend();
    if (trend === 'flat') return 'neutral';
    return (trend === 'up') === this.positiveIsGood() ? 'good' : 'bad';
  });
}
