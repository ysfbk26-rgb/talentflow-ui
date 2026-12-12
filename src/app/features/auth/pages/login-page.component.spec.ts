import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { ApiError } from '../../../core/api/api-error';
import { AuthService } from '../../../core/auth/auth.service';
import { APP_ENVIRONMENT } from '../../../core/config/api.config';
import { DEMO_ACCOUNTS } from '../demo-accounts';
import { LoginPageComponent } from './login-page.component';

type Wide = Record<string, unknown>;

describe('LoginPageComponent', () => {
  let login: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    localStorage.setItem('talentflow.locale', 'en');
    login = vi.fn(() =>
      of({ employee: { id: 'e1', fullName: 'Ada Lovelace' }, email: 'ada@example.invalid' }),
    );
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: { login } },
        {
          provide: APP_ENVIRONMENT,
          useValue: { production: false, apiBaseUrl: 'http://localhost/api/v1', showDemoAccounts: true },
        },
      ],
    });
  });

  it('shows demo accounts and fills the form', () => {
    const fixture = TestBed.createComponent(LoginPageComponent);
    const cmp = fixture.componentInstance as unknown as Wide;
    fixture.detectChanges();
    expect((cmp['demoAccounts'] as unknown[]).length).toBe(DEMO_ACCOUNTS.length);
    cmp['fillDemo'](DEMO_ACCOUNTS[0], 'EMPLOYEE');
    expect(cmp['form'].value.email).toBe(DEMO_ACCOUNTS[0].email);
  });

  it('submits a valid login and navigates to a safe return URL', async () => {
    const fixture = TestBed.createComponent(LoginPageComponent);
    fixture.componentRef.setInput('returnUrl', '/dashboard');
    const router = TestBed.inject(Router);
    vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    const cmp = fixture.componentInstance as unknown as Wide;
    cmp['form'].patchValue({
      email: 'ada@example.invalid',
      password: 'secret',
      role: 'TRAINING',
    });
    cmp['submit']();
    await fixture.whenStable();
    expect(login).toHaveBeenCalled();
    expect(router.navigateByUrl).toHaveBeenCalledWith('/dashboard');
  });

  it('rejects invalid forms and shows API errors', async () => {
    const fixture = TestBed.createComponent(LoginPageComponent);
    const cmp = fixture.componentInstance as unknown as Wide;
    cmp['submit']();
    expect(cmp['form'].touched).toBe(true);

    login.mockReturnValue(
      throwError(() => new ApiError(401, 'Unauthorized', 'Bad credentials', null)),
    );
    cmp['form'].patchValue({
      email: 'ada@example.invalid',
      password: 'wrong',
      role: 'TRAINING',
    });
    cmp['submit']();
    await fixture.whenStable();
    expect(cmp['errorMessage']()).toBe('Bad credentials');

    login.mockReturnValue(throwError(() => new Error('network')));
    cmp['submit']();
    await fixture.whenStable();
    expect(cmp['errorMessage']()).toContain('Sign-in failed. Please try again.');

    fixture.componentRef.setInput('reason', 'expired');
    fixture.detectChanges();
    expect(cmp['sessionExpired']()).toBe(true);
    expect(cmp['showError']('email')).toBe(false);
  });
});