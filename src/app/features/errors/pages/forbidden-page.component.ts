import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { RouterLink } from '@angular/router';
import { AppButtonComponent } from '../../../shared/ui/button/button.component';
import { AppIconComponent } from '../../../shared/ui/icon/icon.component';

@Component({
  selector: 'app-forbidden-page',
  imports: [RouterLink, TranslatePipe, AppButtonComponent, AppIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template:
    '<div class="page"><div class="empty-state"><span class="empty-state__icon"><app-icon name="lock" [size]="22" /></span><h2 class="empty-state__title">{{ \'errors.forbiddenTitle\' | t }}</h2><p class="empty-state__message">{{ \'errors.forbiddenMessage\' | t }}</p><a appButton variant="secondary" routerLink="/dashboard">{{ \'errors.backToDashboard\' | t }}</a></div></div>',
})
export class ForbiddenPageComponent {}
