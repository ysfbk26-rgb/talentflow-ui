import type { IsoInstant, PageQuery, Uuid } from '../../../core/api/api.models';

/** imports.domain ImportSourceType */
export type ImportSourceType =
  | 'IFCAM_ACTIVITY'
  | 'LINKEDIN'
  | 'PLURALSIGHT'
  | 'HR_REGISTER'
  | 'CONTRACT_HISTORY'
  | 'MOVEMENTS'
  | 'CATALOGUE'
  | 'ASSIGNMENTS'
  | 'REQUESTS'
  | 'APPROVALS'
  | 'CERTIFICATIONS'
  | 'PLATFORM_ACCESS'
  | 'LEARNING_PATHS'
  | 'LEARNING_PATH_ASSIGNMENTS'
  | 'SUPPLEMENTARY_ACTIVITY'
  | 'PIFOR_MAPPING'
  | 'PREVIOUS_DIRECTORY';

export const IMPORT_SOURCE_LABELS: Readonly<Record<ImportSourceType, string>> = {
  IFCAM_ACTIVITY: 'IFCAM activity',
  LINKEDIN: 'LinkedIn Learning',
  PLURALSIGHT: 'Pluralsight',
  HR_REGISTER: 'HR register',
  CONTRACT_HISTORY: 'Contract history',
  MOVEMENTS: 'Employee movements',
  CATALOGUE: 'Course catalogue',
  ASSIGNMENTS: 'Training assignments',
  REQUESTS: 'Training requests',
  APPROVALS: 'Approvals',
  CERTIFICATIONS: 'Certifications',
  PLATFORM_ACCESS: 'Platform access',
  LEARNING_PATHS: 'Learning paths',
  LEARNING_PATH_ASSIGNMENTS: 'Learning path assignments',
  SUPPLEMENTARY_ACTIVITY: 'Supplementary activity',
  PIFOR_MAPPING: 'PIFOR mapping',
  PREVIOUS_DIRECTORY: 'Previous IFCAM directory',
};

export type ImportBatchStatus = 'PENDING' | 'COMPLETED' | 'COMPLETED_WITH_DIAGNOSTICS' | 'FAILED';
export type ImportDisposition = 'IMPORTED' | 'DUPLICATE' | 'UNMATCHED' | 'AMBIGUOUS' | 'REJECTED';
export type DiagnosticSeverity = 'INFO' | 'WARNING' | 'ERROR';
export type ImportDiagnosticCode =
  | 'DUPLICATE_SKIPPED'
  | 'DUPLICATE_IN_FILE'
  | 'COURSE_NOT_IN_CATALOGUE'
  | 'REQUEST_NOT_FOUND'
  | 'UNKNOWN_BUSINESS_UNIT'
  | 'MANAGER_UNRESOLVED'
  | 'MANAGER_SELF_REFERENCE'
  | 'MANAGER_CYCLE'
  | 'EMAIL_ALIAS_CONFLICT'
  | 'INVALID_ROW'
  | 'OUT_OF_RANGE'
  | 'UNMATCHED_EMAIL'
  | 'AMBIGUOUS_EMAIL'
  | 'UNKNOWN_COURSE'
  | 'UNKNOWN_LEARNING_PATH'
  | 'UNKNOWN_PROVIDER'
  | 'ACCESS_CONFLICT';

/** imports.service.ImportBatchSummary */
export interface ImportBatchSummary {
  readonly id: Uuid;
  readonly sourceType: ImportSourceType;
  readonly fileName: string;
  readonly contentSha256: string;
  readonly periodLabel: string | null;
  readonly status: ImportBatchStatus;
  readonly rowCount: number;
  readonly importedCount: number;
  readonly diagnosticCount: number;
  readonly importedBy: string | null;
  readonly startedAt: IsoInstant;
  readonly finishedAt: IsoInstant | null;
}

/** ImportQueryService.ImportBatchDetail - GET /api/v1/imports/batches/{id}. */
export interface ImportBatchDetail {
  readonly batch: ImportBatchSummary;
  readonly dispositionCounts: Readonly<Record<ImportDisposition, number>>;
  readonly diagnosticCodeCounts: Readonly<Record<string, number>>;
  readonly otherBatchesWithSameContent: ImportBatchSummary[];
}

/** ImportQueryService.ImportDiagnostic - GET /api/v1/imports/batches/{id}/diagnostics. */
export interface ImportDiagnostic {
  readonly id: Uuid;
  readonly sourceRowNumber: number;
  readonly disposition: ImportDisposition;
  readonly code: string | null;
  readonly severity: DiagnosticSeverity | null;
  readonly message: string | null;
  readonly rawPayload: string | null;
  readonly learningActivityId: Uuid | null;
  readonly createdAt: IsoInstant;
}

export interface BatchQuery extends PageQuery {
  sourceType?: ImportSourceType;
}

export interface DiagnosticQuery extends PageQuery {
  severity?: DiagnosticSeverity;
  disposition?: ImportDisposition;
  code?: ImportDiagnosticCode;
}
