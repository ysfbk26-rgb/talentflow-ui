import { TestBed } from '@angular/core/testing';
import { Router, UrlTree, provideRouter } from '@angular/router';
import { Observable, firstValueFrom, isObservable, of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { authGuard, guestGuard } from './auth.guard';
import { AuthService } from './auth.service';
import type { CurrentUserResponse } from './auth.models';

const USER: CurrentUserResponse = {
  id: 'u1',
  email: 'ada@example.invalid',
  role: 'EMPLOYEE',
  assignedRoles: ['EMPLOYEE'],
  employee: null,
};

async function runAuthGuard(authenticated: boolean, ensureUser: Observable<CurrentUserResponse>) {
  const ensureUserFn = vi.fn(() => ensureUser);
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      {
        provide: AuthService,
        useValue: {
          isAuthenticated: () => authenticated,
          ensureUser: ensureUserFn,
        },
      },
    ],
  });
  const state = { url: '/employees/list' } as Parameters<typeof authGuard>[1];
  const result = TestBed.runInInjectionContext(() => authGuard({} as never, state));
  if (isObservable(result)) {
    return { value: await firstValueFrom(result), ensureUserFn };
  }
  return { value: result, ensureUserFn };
}

describe('authGuard', () => {
  it('redirects unauthenticated users to login with returnUrl', async () => {
    const { value } = await runAuthGuard(false, of(USER));
    expect(value).toBeInstanceOf(UrlTree);
    const tree = value as UrlTree;
    expect(tree.toString()).toContain('/login');
    expect(tree.queryParams['returnUrl']).toBe('/employees/list');
  });

  it('allows navigation when ensureUser succeeds', async () => {
    const { value, ensureUserFn } = await runAuthGuard(true, of(USER));
    expect(value).toBe(true);
    expect(ensureUserFn).toHaveBeenCalledOnce();
  });

  it('redirects to login when ensureUser fails', async () => {
    const { value } = await runAuthGuard(true, throwError(() => new Error('401')));
    expect(value).toBeInstanceOf(UrlTree);
    expect((value as UrlTree).toString()).toContain('/login');
  });
});

describe('guestGuard', () => {
  it('sends authenticated users to the dashboard', () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { isAuthenticated: () => true } },
      ],
    });
    const result = TestBed.runInInjectionContext(() => guestGuard({} as never, {} as never));
    expect(result).toBeInstanceOf(UrlTree);
    expect((result as UrlTree).toString()).toContain('/dashboard');
  });

  it('allows guests to continue', () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { isAuthenticated: () => false } },
      ],
    });
    const result = TestBed.runInInjectionContext(() => guestGuard({} as never, {} as never));
    expect(result).toBe(true);
  });
});