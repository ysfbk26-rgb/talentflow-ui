import { isPlatformBrowser } from '@angular/common';
import { HttpClient, HttpContext } from '@angular/common/http';
import { Injectable, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, map, of, tap } from 'rxjs';
import type { IsoInstant } from '../api/api.models';
import { SKIP_AUTH, SKIP_ERROR_TOAST } from '../api/http-context';
import { API_BASE_URL } from '../config/api.config';
import { BrowserStorage } from '../storage/browser-storage.service';
import { STORAGE_KEYS } from '../storage/storage-keys';
import type { AppRole, CurrentUserResponse, LoginRequest, TokenResponse } from './auth.models';

interface StoredSession {
  readonly accessToken: string;
  readonly tokenType: string;
  readonly expiresAt: IsoInstant;
  readonly role: AppRole;
}

const MAX_TIMEOUT_MS = 2_147_483_647;

function isExpired(expiresAt: IsoInstant): boolean {
  const time = Date.parse(expiresAt);
  return Number.isNaN(time) || time <= Date.now();
}

/**
 * Signal-based authentication state for the single-role JWT issued by talentflow-api.
 * The token is kept in localStorage and dropped automatically when it expires.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly storage = inject(BrowserStorage);
  private readonly baseUrl = inject(API_BASE_URL);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  private readonly session = signal<StoredSession | null>(this.restoreSession());
  private readonly currentUser = signal<CurrentUserResponse | null>(null);
  private expiryTimer: ReturnType<typeof setTimeout> | null = null;

  /** Profile from GET /auth/me (null until loaded). */
  readonly user = this.currentUser.asReadonly();
  /** Role selected for this session. */
  readonly activeRole = computed<AppRole | null>(() => this.session()?.role ?? null);
  readonly isAuthenticated = computed(() => {
    const session = this.session();
    return session !== null && !isExpired(session.expiresAt);
  });
  readonly displayName = computed(() => {
    const user = this.currentUser();
    return user?.employee?.fullName ?? user?.email ?? '';
  });

  constructor() {
    const session = this.session();
    if (session) {
      this.scheduleExpiry(session.expiresAt);
    }
  }

  accessToken(): string | null {
    const session = this.session();
    return session && !isExpired(session.expiresAt) ? session.accessToken : null;
  }

  login(request: LoginRequest): Observable<CurrentUserResponse> {
    const context = new HttpContext().set(SKIP_AUTH, true).set(SKIP_ERROR_TOAST, true);
    return this.http.post<TokenResponse>(this.baseUrl + '/auth/login', request, { context }).pipe(
      tap((response) => this.startSession(response)),
      map((response) => response.user),
    );
  }

  loadMe(): Observable<CurrentUserResponse> {
    return this.http
      .get<CurrentUserResponse>(this.baseUrl + '/auth/me')
      .pipe(tap((user) => this.currentUser.set(user)));
  }

  /** Returns the cached profile, loading it once after a page refresh. */
  ensureUser(): Observable<CurrentUserResponse> {
    const user = this.currentUser();
    return user ? of(user) : this.loadMe();
  }

  /** True when the session role is one of the given roles (or any role when none is given). */
  hasRole(...roles: readonly AppRole[]): boolean {
    const role = this.activeRole();
    return role !== null && (roles.length === 0 || roles.includes(role));
  }

  logout(): void {
    this.clearSession();
    void this.router.navigate(['/login']);
  }

  /** Called on HTTP 401 or token expiry: ends the session and asks for a new sign-in. */
  handleUnauthorized(): void {
    if (!this.session()) {
      return;
    }
    const returnUrl = this.router.url;
    this.clearSession();
    void this.router.navigate(['/login'], {
      queryParams: {
        reason: 'expired',
        returnUrl: returnUrl.startsWith('/login') ? null : returnUrl,
      },
    });
  }

  private startSession(response: TokenResponse): void {
    const session: StoredSession = {
      accessToken: response.accessToken,
      tokenType: response.tokenType,
      expiresAt: response.expiresAt,
      role: response.role,
    };
    this.storage.setJson(STORAGE_KEYS.session, session);
    this.session.set(session);
    this.currentUser.set(response.user);
    this.scheduleExpiry(session.expiresAt);
  }

  private clearSession(): void {
    this.storage.remove(STORAGE_KEYS.session);
    this.session.set(null);
    this.currentUser.set(null);
    if (this.expiryTimer !== null) {
      clearTimeout(this.expiryTimer);
      this.expiryTimer = null;
    }
  }

  private restoreSession(): StoredSession | null {
    const stored = this.storage.getJson<StoredSession>(STORAGE_KEYS.session);
    if (!stored?.accessToken || !stored.role || isExpired(stored.expiresAt)) {
      this.storage.remove(STORAGE_KEYS.session);
      return null;
    }
    return stored;
  }

  private scheduleExpiry(expiresAt: IsoInstant): void {
    if (!this.isBrowser) {
      return;
    }
    if (this.expiryTimer !== null) {
      clearTimeout(this.expiryTimer);
    }
    const remaining = Date.parse(expiresAt) - Date.now();
    this.expiryTimer = setTimeout(
      () => this.handleUnauthorized(),
      Math.max(0, Math.min(remaining, MAX_TIMEOUT_MS)),
    );
  }
}
