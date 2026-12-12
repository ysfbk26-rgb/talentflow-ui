import { AppNotificationBellComponent } from '../notifications/notification-bell.component';
import { isPlatformBrowser } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  PLATFORM_ID,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { AppBadgeComponent } from '../../shared/ui/badge/badge.component';
import { AppButtonComponent } from '../../shared/ui/button/button.component';
import { AppIconComponent } from '../../shared/ui/icon/icon.component';
import { ROLE_LABELS } from '../auth/auth.models';
import { AuthService } from '../auth/auth.service';
import { FutureModeService } from '../future/future-mode.service';
import { BrowserStorage } from '../storage/browser-storage.service';
import { STORAGE_KEYS } from '../storage/storage-keys';
import { ThemeService } from '../theme/theme.service';
import { APP_FEATURES, NAV_SECTIONS } from './navigation';

const MOBILE_QUERY = '(max-width: 959.98px)';

/** Authenticated layout: collapsible sidebar (role-filtered), topbar and router outlet. */
@Component({
  selector: 'app-shell',
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    AppIconComponent,
    AppBadgeComponent,
    AppButtonComponent,
    AppNotificationBellComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './app-shell.component.html',
  styleUrl: './app-shell.component.scss',
})
export class AppShellComponent {
  protected readonly auth = inject(AuthService);
  protected readonly theme = inject(ThemeService);
  private readonly router = inject(Router);
  private readonly future = inject(FutureModeService);
  private readonly storage = inject(BrowserStorage);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  protected readonly collapsed = signal(this.storage.get(STORAGE_KEYS.sidebarCollapsed) === 'true');
  protected readonly mobileOpen = signal(false);

  protected readonly navSections = computed(() => {
    const role = this.auth.activeRole();
    const features = Object.values(APP_FEATURES).filter(
      (f) => role !== null && f.roles.includes(role),
    );
    return NAV_SECTIONS.map((section) => ({
      ...section,
      items: features.filter((f) => f.section === section.id),
    })).filter((section) => section.items.length > 0);
  });

  protected readonly pageTitle = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map(() => this.resolveTitle()),
    ),
    { initialValue: this.resolveTitle() },
  );

  protected readonly roleLabel = computed(() => {
    const role = this.auth.activeRole();
    return role ? ROLE_LABELS[role] : '';
  });

  protected readonly initials = computed(() =>
    this.auth
      .displayName()
      .split(/[\s.@]+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join(''),
  );

  constructor() {
    this.router.events
      .pipe(
        filter((event) => event instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.mobileOpen.set(false));
  }

  protected toggleSidebar(): void {
    if (this.isBrowser && window.matchMedia(MOBILE_QUERY).matches) {
      this.mobileOpen.update((open) => !open);
      return;
    }
    const next = !this.collapsed();
    this.collapsed.set(next);
    this.storage.set(STORAGE_KEYS.sidebarCollapsed, String(next));
  }

  protected travelToFuture(): void {
    void this.future.travel('future');
  }

  protected logout(): void {
    this.auth.logout();
  }

  private resolveTitle(): string {
    let snapshot = this.router.routerState.snapshot.root;
    while (snapshot.firstChild) snapshot = snapshot.firstChild;
    return snapshot.title ?? '';
  }
}
