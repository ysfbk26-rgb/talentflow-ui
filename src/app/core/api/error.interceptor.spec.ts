import {
  HttpClient,
  HttpContext,
  HttpErrorResponse,
  provideHttpClient,
  withInterceptors,
} from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { vi } from 'vitest';
import { ToastService } from '../../shared/ui/toast/toast.service';
import { AuthService } from '../auth/auth.service';
import { ApiError } from './api-error';
import { errorInterceptor } from './error.interceptor';
import { SKIP_AUTH, SKIP_ERROR_TOAST } from './http-context';

describe('errorInterceptor', () => {
  const handleUnauthorized = vi.fn();

  beforeEach(() => {
    handleUnauthorized.mockReset();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([errorInterceptor])),
        provideHttpClientTesting(),
        ToastService,
        {
          provide: AuthService,
          useValue: { handleUnauthorized, accessToken: () => null },
        },
      ],
    });
  });

  it('passes successful responses through', async () => {
    const http = TestBed.inject(HttpClient);
    const ctrl = TestBed.inject(HttpTestingController);
    const promise = firstValueFrom(http.get('/ok'));
    ctrl.expectOne('/ok').flush({ ok: true });
    await expect(promise).resolves.toEqual({ ok: true });
    ctrl.verify();
  });

  it('converts HttpErrorResponse to ApiError, toasts, and logs out on 401', async () => {
    const http = TestBed.inject(HttpClient);
    const ctrl = TestBed.inject(HttpTestingController);
    const toasts = TestBed.inject(ToastService);
    vi.spyOn(toasts, 'error');

    const promise = firstValueFrom(http.get('/protected'));
    ctrl.expectOne('/protected').flush(null, { status: 401, statusText: 'Unauthorized' });

    await expect(promise).rejects.toBeInstanceOf(ApiError);
    expect(handleUnauthorized).toHaveBeenCalledOnce();
    expect(toasts.error).toHaveBeenCalled();
    ctrl.verify();
  });

  it('skips logout when SKIP_AUTH is set on the request', async () => {
    const http = TestBed.inject(HttpClient);
    const ctrl = TestBed.inject(HttpTestingController);
    const ctx = new HttpContext().set(SKIP_AUTH, true);

    const promise = firstValueFrom(http.get('/login', { context: ctx }));
    ctrl.expectOne('/login').flush(null, { status: 401, statusText: 'Unauthorized' });

    await expect(promise).rejects.toBeInstanceOf(ApiError);
    expect(handleUnauthorized).not.toHaveBeenCalled();
    ctrl.verify();
  });

  it('skips the toast when SKIP_ERROR_TOAST is set', async () => {
    const http = TestBed.inject(HttpClient);
    const ctrl = TestBed.inject(HttpTestingController);
    const toasts = TestBed.inject(ToastService);
    vi.spyOn(toasts, 'error');
    const ctx = new HttpContext().set(SKIP_ERROR_TOAST, true);

    const promise = firstValueFrom(http.get('/quiet', { context: ctx }));
    ctrl.expectOne('/quiet').flush(null, { status: 500, statusText: 'Error' });

    await expect(promise).rejects.toBeInstanceOf(ApiError);
    expect(toasts.error).not.toHaveBeenCalled();
    ctrl.verify();
  });

  it('shows a toast for 500 errors', async () => {
    const http = TestBed.inject(HttpClient);
    const ctrl = TestBed.inject(HttpTestingController);
    const toasts = TestBed.inject(ToastService);
    vi.spyOn(toasts, 'error');

    const promise = firstValueFrom(http.get('/boom'));
    ctrl.expectOne('/boom').flush(null, { status: 500, statusText: 'Server Error' });

    const err = await promise.catch((e) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect((err as ApiError).status).toBe(500);
    expect(toasts.error).toHaveBeenCalledOnce();
    ctrl.verify();
  });

  it('rethrows non-HttpErrorResponse errors unchanged', async () => {
    const { throwError } = await import('rxjs');
    const plain = new Error('network');
    const result = await new Promise<unknown>((resolve, reject) => {
      TestBed.runInInjectionContext(() => {
        errorInterceptor({ context: { get: () => false } } as never, () => throwError(() => plain)).subscribe({
          next: () => reject(new Error('expected error')),
          error: (e) => resolve(e),
        });
      });
    });
    expect(result).toBe(plain);
  });
});