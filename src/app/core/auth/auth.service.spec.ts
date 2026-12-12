import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { vi } from 'vitest';
import { API_BASE_URL } from '../config/api.config';
import { STORAGE_KEYS } from '../storage/storage-keys';
import type { CurrentUserResponse, TokenResponse } from './auth.models';
import { AuthService } from './auth.service';

const FAR_FUTURE = '2099-06-01T12:00:00.000Z';

const USER: CurrentUserResponse = {
  id: 'u1',
  email: 'ada@example.invalid',
  role: 'EMPLOYEE',
  assignedRoles: ['EMPLOYEE'],
  employee: {
    id: 'e1',
    fullName: 'Ada Lovelace',
    jobTitle: 'Engineer',
    businessUnit: 'Analytics',
    managerId: null,
    managerName: null,
    active: true,
  },
};

const TOKEN: TokenResponse = {
  accessToken: 'jwt-abc',
  tokenType: 'Bearer',
  expiresIn: 3600,
  expiresAt: FAR_FUTURE,
  role: 'EMPLOYEE',
  user: USER,
};

describe('AuthService', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
  });

  afterEach(() => {
    TestBed.inject(HttpTestingController).verify();
  });

  it('drops an expired stored session on startup', () => {
    localStorage.setItem(
      STORAGE_KEYS.session,
      JSON.stringify({
        accessToken: 'old',
        tokenType: 'Bearer',
        expiresAt: '2000-01-01T00:00:00.000Z',
        role: 'EMPLOYEE',
      }),
    );
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    const service = TestBed.inject(AuthService);
    expect(service.accessToken()).toBeNull();
    expect(localStorage.getItem(STORAGE_KEYS.session)).toBeNull();
  });

  it('login stores the session and exposes the user', async () => {
    const service = TestBed.inject(AuthService);
    const http = TestBed.inject(HttpTestingController);
    const base = TestBed.inject(API_BASE_URL);

    const userPromise = firstValueFrom(
      service.login({ email: 'ada@example.invalid', password: 'x', role: 'EMPLOYEE' }),
    );
    http.expectOne((r) => r.url === base + '/auth/login').flush(TOKEN);

    const user = await userPromise;
    expect(user).toEqual(USER);
    expect(service.accessToken()).toBe('jwt-abc');
    expect(service.isAuthenticated()).toBe(true);
    expect(service.hasRole('EMPLOYEE')).toBe(true);
    expect(service.hasRole('MANAGER')).toBe(false);
    expect(service.displayName()).toBe('Ada Lovelace');
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEYS.session)!);
    expect(stored.accessToken).toBe('jwt-abc');
  });

  it('ensureUser returns the cached profile without a second HTTP call', async () => {
    const service = TestBed.inject(AuthService);
    const http = TestBed.inject(HttpTestingController);
    const base = TestBed.inject(API_BASE_URL);

    const loginPromise = firstValueFrom(
      service.login({ email: 'ada@example.invalid', password: 'x', role: 'EMPLOYEE' }),
    );
    http.expectOne((r) => r.url === base + '/auth/login').flush(TOKEN);
    await loginPromise;

    const user = await firstValueFrom(service.ensureUser());
    expect(user).toEqual(USER);
    http.expectNone((r) => r.url.includes('/auth/me'));
  });

  it('ensureUser loads /auth/me when the profile is not cached', async () => {
    localStorage.setItem(
      STORAGE_KEYS.session,
      JSON.stringify({
        accessToken: 'jwt-abc',
        tokenType: 'Bearer',
        expiresAt: FAR_FUTURE,
        role: 'EMPLOYEE',
      }),
    );
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });

    const service = TestBed.inject(AuthService);
    const http = TestBed.inject(HttpTestingController);
    const base = TestBed.inject(API_BASE_URL);

    const promise = firstValueFrom(service.ensureUser());
    http.expectOne((r) => r.url === base + '/auth/me').flush(USER);
    await expect(promise).resolves.toEqual(USER);
    expect(service.displayName()).toBe('Ada Lovelace');
  });

  it('logout clears the session and navigates to login', () => {
    localStorage.setItem(STORAGE_KEYS.session, JSON.stringify(TOKEN));
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    const service = TestBed.inject(AuthService);
    const router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);

    service.logout();
    expect(service.accessToken()).toBeNull();
    expect(localStorage.getItem(STORAGE_KEYS.session)).toBeNull();
    expect(router.navigate).toHaveBeenCalledWith(['/login']);
  });

  it('handleUnauthorized clears the session and preserves returnUrl', () => {
    localStorage.setItem(
      STORAGE_KEYS.session,
      JSON.stringify({
        accessToken: 'jwt-abc',
        tokenType: 'Bearer',
        expiresAt: FAR_FUTURE,
        role: 'EMPLOYEE',
      }),
    );
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    const service = TestBed.inject(AuthService);
    const router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    Object.defineProperty(router, 'url', { value: '/compliance' });

    service.handleUnauthorized();
    expect(service.accessToken()).toBeNull();
    expect(router.navigate).toHaveBeenCalledWith([
      '/login',
      { queryParams: { reason: 'expired', returnUrl: '/compliance' } },
    ]);
  });

  it('handleUnauthorized is a no-op when there is no session', () => {
    const service = TestBed.inject(AuthService);
    const router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    service.handleUnauthorized();
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('hasRole is true for any role when no roles are passed', () => {
    localStorage.setItem(
      STORAGE_KEYS.session,
      JSON.stringify({
        accessToken: 'jwt-abc',
        tokenType: 'Bearer',
        expiresAt: FAR_FUTURE,
        role: 'MANAGER',
      }),
    );
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    const service = TestBed.inject(AuthService);
    expect(service.hasRole()).toBe(true);
  });
});