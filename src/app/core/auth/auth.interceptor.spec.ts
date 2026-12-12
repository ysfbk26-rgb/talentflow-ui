import {
  HttpClient,
  HttpContext,
  HttpRequest,
  HttpResponse,
  provideHttpClient,
  withInterceptors,
} from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom, of } from 'rxjs';
import { vi } from 'vitest';
import { SKIP_AUTH } from '../api/http-context';
import { API_BASE_URL } from '../config/api.config';
import { authInterceptor } from './auth.interceptor';
import { AuthService } from './auth.service';

describe('authInterceptor', () => {
  const accessToken = vi.fn<() => string | null>();

  beforeEach(() => {
    accessToken.mockReturnValue(null);
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: { accessToken } },
      ],
    });
  });

  function run(req: HttpRequest<unknown>): HttpRequest<unknown> {
    let cloned: HttpRequest<unknown> | undefined;
    TestBed.runInInjectionContext(() => {
      authInterceptor(req, (next) => {
        cloned = next;
        return of(new HttpResponse({ body: null }));
      }).subscribe();
    });
    return cloned!;
  }

  it('adds Authorization when the token exists and the url targets the API', async () => {
    accessToken.mockReturnValue('secret-token');
    const base = TestBed.inject(API_BASE_URL);
    const http = TestBed.inject(HttpClient);
    const ctrl = TestBed.inject(HttpTestingController);

    const promise = firstValueFrom(http.get(base + '/employees'));
    const req = ctrl.expectOne((r) => r.url.startsWith(base));
    expect(req.request.headers.get('Authorization')).toBe('Bearer secret-token');
    req.flush([]);
    await promise;
    ctrl.verify();
  });

  it('does not add a header when there is no token', async () => {
    const base = TestBed.inject(API_BASE_URL);
    const http = TestBed.inject(HttpClient);
    const ctrl = TestBed.inject(HttpTestingController);

    const promise = firstValueFrom(http.get(base + '/employees'));
    const req = ctrl.expectOne((r) => r.url.startsWith(base));
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush([]);
    await promise;
    ctrl.verify();
  });

  it('skips foreign URLs', () => {
    accessToken.mockReturnValue('secret-token');
    const next = run(new HttpRequest('GET', 'https://cdn.example/assets'));
    expect(next.headers.has('Authorization')).toBe(false);
  });

  it('skips requests marked with SKIP_AUTH', () => {
    accessToken.mockReturnValue('secret-token');
    const base = TestBed.inject(API_BASE_URL);
    const ctx = new HttpContext().set(SKIP_AUTH, true);
    const next = run(new HttpRequest('GET', base + '/auth/login', { context: ctx }));
    expect(next.headers.has('Authorization')).toBe(false);
  });
});