/** UUID as serialised by Spring (java.util.UUID). */
export type Uuid = string;
/** ISO-8601 instant, e.g. 2026-12-11T23:03:00Z (java.time.Instant). */
export type IsoInstant = string;
/** ISO-8601 date, e.g. 2026-12-11 (java.time.LocalDate). */
export type IsoDate = string;

/** Mirrors com.talentflow_api.common.web.PageResponse<T>. page is 0-based. */
export interface PageResponse<T> {
  readonly content: T[];
  readonly page: number;
  readonly size: number;
  readonly totalElements: number;
  readonly totalPages: number;
}

/** Query params accepted by every paged endpoint (PageRequests: default size 20, max 200). */
export interface PageQuery {
  page?: number;
  size?: number;
}

/** Mirrors GlobalExceptionHandler.FieldErrorBody. */
export interface FieldErrorBody {
  readonly field: string;
  readonly message: string;
}

/** RFC 7807 problem detail produced by ProblemResponses.of(...). */
export interface ProblemDetail {
  readonly type?: string;
  readonly title?: string;
  readonly status?: number;
  readonly detail?: string;
  readonly instance?: string;
  readonly code?: string;
  readonly correlationId?: string;
  readonly errors?: FieldErrorBody[];
}
