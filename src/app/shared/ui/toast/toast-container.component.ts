import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { I18nService } from '../../../core/i18n/i18n.service';
import { AppButtonComponent } from '../button/button.component';
import { AppIconComponent } from '../icon/icon.component';
import { IconName } from '../icon/icons';
import { ToastService, ToastTone } from './toast.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';

const TONE_ICONS: Readonly<Record<ToastTone, IconName>> = {
  success: 'check-circle',
  info: 'info',
  warning: 'alert-triangle',
  danger: 'alert-circle',
};

@Component({
  selector: 'app-toast-container',
  imports: [AppButtonComponent, AppIconComponent, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'region',
    '[attr.aria-label]': 'regionLabel()',
  },
  templateUrl: './toast-container.component.html',
  styleUrl: './toast-container.component.scss',
})
export class AppToastContainerComponent {
  protected readonly toastService = inject(ToastService);
  protected readonly icons = TONE_ICONS;
  private readonly i18n = inject(I18nService);
  protected readonly regionLabel = computed(() => this.i18n.t('notifications.title'));
}
