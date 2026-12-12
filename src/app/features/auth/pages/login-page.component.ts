import { isPlatformBrowser } from '@angular/common';
import { HttpClient, HttpContext } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  PLATFORM_ID,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';
import { ApiError } from '../../../core/api/api-error';
import { SKIP_AUTH, SKIP_ERROR_TOAST } from '../../../core/api/http-context';
import { APP_ROLES, AppRole } from '../../../core/auth/auth.models';
import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { LanguageSwitcherComponent } from '../../../shared/components/language-switcher/language-switcher.component';
import { AuthService } from '../../../core/auth/auth.service';
import { API_BASE_URL, APP_ENVIRONMENT } from '../../../core/config/api.config';
import { ThemeService } from '../../../core/theme/theme.service';
import { AppButtonComponent } from '../../../shared/ui/button/button.component';
import { AppIconComponent } from '../../../shared/ui/icon/icon.component';
import { DEMO_ACCOUNTS, DemoAccount } from '../demo-accounts';

@Component({
  selector: 'app-login-page',
  imports: [
    ReactiveFormsModule,
    AppButtonComponent,
    AppIconComponent,
    LanguageSwitcherComponent,
    TranslatePipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './login-page.component.html',
  styleUrl: './login-page.component.scss',
})
export class LoginPageComponent {
  /** Query params (withComponentInputBinding). */
  readonly returnUrl = input<string | undefined>(undefined);
  readonly reason = input<string | undefined>(undefined);

  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  protected readonly theme = inject(ThemeService);
  private readonly i18n = inject(I18nService);

  protected readonly roles = APP_ROLES;
  /** Dev builds always show the demo picker; production asks the API (hackathon demo mode). */
  protected readonly devDemo = inject(APP_ENVIRONMENT).showDemoAccounts;
  private readonly demoEnabled = signal(this.devDemo);
  protected readonly demoAccounts = computed(() => (this.demoEnabled() ? DEMO_ACCOUNTS : []));

  protected readonly form = inject(NonNullableFormBuilder).group({
    email: ['', [Validators.required, Validators.email, Validators.maxLength(320)]],
    password: ['', [Validators.required, Validators.maxLength(200)]],
    role: ['EMPLOYEE' as AppRole, Validators.required],
  });

  protected readonly submitting = signal(false);
  private readonly loginError = signal<'failed' | string | null>(null);
  /** Server-provided message, or the translated generic failure message. */
  protected readonly errorMessage = computed(() => {
    const error = this.loginError();
    return error === 'failed' ? this.i18n.t('login.failed') : error;
  });
  protected readonly sessionExpired = computed(() => this.reason() === 'expired');

  constructor() {
    if (!this.devDemo && isPlatformBrowser(inject(PLATFORM_ID))) {
      const context = new HttpContext().set(SKIP_AUTH, true).set(SKIP_ERROR_TOAST, true);
      inject(HttpClient)
        .get<{ enabled: boolean }>(inject(API_BASE_URL) + '/auth/demo', { context })
        .subscribe({ next: (res) => this.demoEnabled.set(res.enabled === true), error: () => undefined });
    }
  }

  protected showError(name: 'email' | 'password'): boolean {
    const control = this.form.controls[name];
    return control.invalid && control.touched;
  }

  protected fillDemo(account: DemoAccount, role: AppRole): void {
    this.form.patchValue({ email: account.email, role });
    this.loginError.set(null);
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.submitting.set(true);
    this.loginError.set(null);
    this.auth
      .login(this.form.getRawValue())
      .pipe(finalize(() => this.submitting.set(false)))
      .subscribe({
        next: () => void this.router.navigateByUrl(this.safeReturnUrl()),
        error: (error: unknown) =>
          this.loginError.set(error instanceof ApiError ? error.message : 'failed'),
      });
  }

  /** Only same-app paths, to avoid open redirects. */
  private safeReturnUrl(): string {
    const url = this.returnUrl();
    return url && url.startsWith('/') && !url.startsWith('//') ? url : '/';
  }
}
