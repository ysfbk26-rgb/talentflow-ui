import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { AppButtonComponent } from '../button/button.component';
import { AppIconComponent } from '../icon/icon.component';
import { IconName } from '../icon/icons';
import { ToastService, ToastTone } from './toast.service';

const TONE_ICONS: Readonly<Record<ToastTone, IconName>> = {
  success: 'check-circle',
  info: 'info',
  warning: 'alert-triangle',
  danger: 'alert-circle',
};

@Component({
  selector: 'app-toast-container',
  imports: [AppButtonComponent, AppIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { role: 'region', 'aria-label': 'Notifications' },
  templateUrl: './toast-container.component.html',
  styleUrl: './toast-container.component.scss',
})
export class AppToastContainerComponent {
  protected readonly toastService = inject(ToastService);
  protected readonly icons = TONE_ICONS;
}
