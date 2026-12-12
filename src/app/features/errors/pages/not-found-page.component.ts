import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppButtonComponent } from '../../../shared/ui/button/button.component';
import { AppIconComponent } from '../../../shared/ui/icon/icon.component';

@Component({
  selector: 'app-not-found-page',
  imports: [RouterLink, AppButtonComponent, AppIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template:
    '<div class="page"><div class="empty-state"><span class="empty-state__icon"><app-icon name="alert-circle" [size]="22" /></span><h2 class="empty-state__title">Page not found</h2><p class="empty-state__message">The page you are looking for does not exist or has moved.</p><a appButton variant="secondary" routerLink="/dashboard">Back to dashboard</a></div></div>',
})
export class NotFoundPageComponent {}
