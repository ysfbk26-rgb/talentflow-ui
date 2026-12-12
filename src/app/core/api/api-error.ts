import { HttpErrorResponse } from '@angular/common/http';
import type { FieldErrorBody, ProblemDetail } from './api.models';

const FRIENDLY_TITLES: Readonly<Record<number, string>> = {
  400: 'Invalid request',
  401: 'Session expired',
  403: 'Access denied',
  404: 'Not found',
  409: 'Conflict',
  413: 'File too large',
  422: 'Validation failed',
  429: 'Too many requests',
};

/** Normalised error thrown by every HTTP call (see errorInterceptor). */
export class ApiError extends Error {
  readonly status: number;
  readonly title: string;
  readonly problem: ProblemDetail | null;

  constructor(status: number, title: string, message: string, problem: ProblemDetail | null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.title = title;
    this.problem = problem;
  }

  get code(): string | undefined {
    return this.problem?.code;
  }

  get fieldErrors(): readonly FieldErrorBody[] {
    return this.problem?.errors ?? [];
  }
}

export function isProblemDetail(value: unknown): value is ProblemDetail {
  return (
    typeof value === 'object' &&
    value !== null &&
    ('detail' in value || 'title' in value || 'status' in value)
  );
}

export function toApiError(error: HttpErrorResponse): ApiError {
  if (error.status === 0) {
    return new ApiError(
      0,
      'Server unreachable',
      'The TalentFlow API could not be reached. Check that talentflow-api is running.',
      null,
    );
  }
  const problem = isProblemDetail(error.error) ? error.error : null;
  const title =
    FRIENDLY_TITLES[error.status] ??
    problem?.title ??
    (error.status >= 500 ? 'Server error' : 'Request failed');
  const fieldMessages = (problem?.errors ?? []).map((e) => e.field + ': ' + e.message);
  const detail =
    problem?.detail ?? (error.status >= 500 ? 'Please try again later.' : error.message);
  return new ApiError(error.status, title, [detail, ...fieldMessages].join('\n'), problem);
}
