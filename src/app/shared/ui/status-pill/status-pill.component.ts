import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { I18nService } from '../../../core/i18n/i18n.service';
import { resolveStatus } from './status-pill.config';

/** <app-status-pill status="AT_RISK" /> - colours come from --status-* tokens. */
@Component({
  selector: 'app-status-pill',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': '"pill--" + preset().tone', role: 'status' },
  template: '<span class="dot" aria-hidden="true"></span>{{ label() ?? translatedLabel() }}',
  styleUrl: './status-pill.component.scss',
})
export class AppStatusPillComponent {
  readonly status = input<string | null | undefined>(null);
  /** Optional label override. */
  readonly label = input<string | undefined>(undefined);
  protected readonly preset = computed(() => resolveStatus(this.status()));
  private readonly i18n = inject(I18nService);
  /** Preset label translated via status.<ENUM>; unknown statuses keep the humanized English label. */
  protected readonly translatedLabel = computed(() => {
    const preset = this.preset();
    const status = this.status();
    if (!status) return preset.label;
    const key = 'status.' + status.toUpperCase();
    return this.i18n.has(key) ? this.i18n.t(key) : preset.label;
  });
}
