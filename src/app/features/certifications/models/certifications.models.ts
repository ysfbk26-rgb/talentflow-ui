import type { IsoDate, IsoInstant, PageQuery, Uuid } from '../../../core/api/api.models';

/** Mirrors com.talentflow_api.certifications.service.CertificationDtos. */
export type CertificationValidationState = 'PENDING' | 'VALIDATED' | 'REJECTED';
export type CertificationExpiryStatus = 'VALID' | 'EXPIRING' | 'EXPIRED';

export const CERTIFICATION_STATES: readonly CertificationValidationState[] = [
  'PENDING',
  'VALIDATED',
  'REJECTED',
];

export interface CertificationEmployeeRef {
  readonly id: Uuid;
  readonly fullName: string;
  readonly email: string | null;
  readonly businessUnitId: Uuid | null;
  readonly businessUnitName: string | null;
}

export interface CertificationRef {
  readonly id: Uuid;
  readonly certificationCode: string;
  readonly name: string;
  readonly validationState: CertificationValidationState;
}

export interface CertificationDto {
  readonly id: Uuid;
  readonly certificationCode: string;
  readonly employee: CertificationEmployeeRef;
  readonly name: string;
  readonly issuer: string;
  readonly obtainedDate: IsoDate;
  readonly expiryDate: IsoDate;
  readonly roleRelevant: boolean;
  readonly validationState: CertificationValidationState;
  readonly validatedAt: IsoInstant | null;
  readonly validatedByEmail: string | null;
  readonly rejectionReason: string | null;
  readonly evidenceReference: string;
  readonly costEur: number;
  readonly currency: string;
  readonly replaces: CertificationRef | null;
  /** Only populated by GET /certifications/{id}. */
  readonly renewals: CertificationRef[] | null;
  readonly expiryStatus: CertificationExpiryStatus;
  readonly countsForCompliance: boolean;
  readonly linkedRequestId: Uuid | null;
  readonly linkedRequestState: string | null;
  readonly provenance: string | null;
  readonly createdAt: IsoInstant;
}

export interface CertificationQuery extends PageQuery {
  validationState?: CertificationValidationState;
  roleRelevant?: boolean;
  employeeId?: Uuid;
  search?: string;
}

export interface SubmitCertificationBody {
  employeeId?: Uuid | null;
  name: string;
  issuer: string;
  obtainedDate: IsoDate;
  expiryDate: IsoDate;
  roleRelevant: boolean;
  evidenceReference: string;
  costEur?: number | null;
  replacesCertificationId?: Uuid | null;
  justification?: string | null;
}

export interface RejectCertificationBody {
  reason?: string | null;
}
