import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AuthService } from './core/auth/auth.service';
import { FutureModeService } from './core/future/future-mode.service';
import { AppWarpOverlayComponent } from './core/future/warp-overlay.component';
import { AppToastContainerComponent } from './shared/ui/toast/toast-container.component';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, AppToastContainerComponent, AppWarpOverlayComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './app.html',
  styleUrl: './app.scss',
  host: { '(document:keydown)': 'onKey($event)' },
})
export class App {
  private readonly future = inject(FutureModeService);
  private readonly auth = inject(AuthService);

  /** Alt+Shift+F travels between the present and the future (signed-in users only). */
  protected onKey(event: KeyboardEvent): void {
    if (this.auth.isAuthenticated() && this.future.isShortcut(event)) {
      event.preventDefault();
      this.future.toggle();
    }
  }
}
