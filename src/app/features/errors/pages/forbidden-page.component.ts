import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppButtonComponent } from '../../../shared/ui/button/button.component';
import { AppIconComponent } from '../../../shared/ui/icon/icon.component';

@Component({
  selector: 'app-forbidden-page',
  imports: [RouterLink, AppButtonComponent, AppIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template:
    '<div class="page"><div class="empty-state"><span class="empty-state__icon"><app-icon name="lock" [size]="22" /></span><h2 class="empty-state__title">Access denied</h2><p class="empty-state__message">Your current session role does not have access to this page. Sign in with another role if you hold one.</p><a appButton variant="secondary" routerLink="/dashboard">Back to dashboard</a></div></div>',
})
export class ForbiddenPageComponent {}
