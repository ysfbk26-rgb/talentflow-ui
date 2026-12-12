import { HttpErrorResponse } from '@angular/common/http';
import { ApiError, isProblemDetail, toApiError } from './api-error';

describe('isProblemDetail', () => {
  it('accepts objects with detail, title or status', () => {
    expect(isProblemDetail({ detail: 'x' })).toBe(true);
    expect(isProblemDetail({ title: 'Bad' })).toBe(true);
    expect(isProblemDetail({ status: 400 })).toBe(true);
  });

  it('rejects non-objects and plain bodies', () => {
    expect(isProblemDetail(null)).toBe(false);
    expect(isProblemDetail('error')).toBe(false);
    expect(isProblemDetail({ code: 'X' })).toBe(false);
  });
});

describe('toApiError', () => {
  it('maps status 0 to a server unreachable error', () => {
    const err = toApiError(new HttpErrorResponse({ status: 0 }));
    expect(err.status).toBe(0);
    expect(err.title).toBe('Server unreachable');
    expect(err.problem).toBeNull();
    expect(err.message).toContain('talentflow-api');
  });

  it('maps 400 with problem detail and field errors', () => {
    const problem = {
      title: 'Validation',
      detail: 'Fix the fields',
      code: 'VALIDATION',
      errors: [{ field: 'email', message: 'invalid' }],
    };
    const api = toApiError(
      new HttpErrorResponse({ status: 400, error: problem, statusText: 'Bad Request' }),
    );
    expect(api).toBeInstanceOf(ApiError);
    expect(api.status).toBe(400);
    expect(api.title).toBe('Invalid request');
    expect(api.code).toBe('VALIDATION');
    expect(api.fieldErrors).toEqual([{ field: 'email', message: 'invalid' }]);
    expect(api.message).toContain('Fix the fields');
    expect(api.message).toContain('email: invalid');
  });

  it('maps 500 with friendly title and try-again detail', () => {
    const api = toApiError(new HttpErrorResponse({ status: 500, statusText: 'Error' }));
    expect(api.title).toBe('Server error');
    expect(api.message).toContain('Please try again later.');
    expect(api.problem).toBeNull();
  });

  it('uses problem title for unknown client errors when present', () => {
    const api = toApiError(
      new HttpErrorResponse({
        status: 418,
        error: { title: 'Teapot' },
        statusText: 'I am a teapot',
      }),
    );
    expect(api.title).toBe('Teapot');
    expect(api.problem?.title).toBe('Teapot');
  });

  it('falls back when the body is not a problem detail', () => {
    const api = toApiError(
      new HttpErrorResponse({ status: 404, error: { message: 'nope' }, statusText: 'Not Found' }),
    );
    expect(api.title).toBe('Not found');
    expect(api.problem).toBeNull();
    expect(api.fieldErrors).toEqual([]);
  });
});