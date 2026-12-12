import type { PageQuery, Uuid } from '../../../core/api/api.models';

/** requests.domain.AssignmentType */
export type AssignmentType = 'MANDATORY' | 'RECOMMENDATION' | 'VOLUNTARY';
/** Derived status from AssignmentDtos.AssignmentDto. */
export type AssignmentStatus = 'ASSIGNED' | 'PENDING' | 'ACCEPTED' | 'DECLINED' | 'ENROLLED';

export const ASSIGNMENT_TYPE_LABELS: Readonly<Record<AssignmentType, string>> = {
  MANDATORY: 'Mandatory',
  RECOMMENDATION: 'Recommended',
  VOLUNTARY: 'Voluntary',
};

/** AssignmentDtos.AssignmentDto - GET /api/v1/assignments. */
export interface AssignmentDto {
  readonly id: Uuid;
  readonly assignmentCode: string;
  readonly employee: {
    readonly id: Uuid;
    readonly fullName: string;
    readonly email: string | null;
    readonly businessUnitName: string | null;
  };
  readonly course: {
    readonly id: Uuid;
    readonly courseCode: string;
    readonly title: string;
    readonly provider: string;
    readonly costEur: number | null;
    readonly paid: boolean;
    readonly active: boolean;
  };
  readonly assignmentType: AssignmentType;
  readonly status: AssignmentStatus;
  readonly recommendationResponse: string | null;
  readonly assignedDate: string;
  readonly targetDate: string | null;
  readonly assignedByEmail: string | null;
  readonly provenance: string | null;
  readonly countsForCompliance: boolean;
  readonly createdAt: string | null;
}

export interface AssignmentQuery extends PageQuery {
  employeeId?: Uuid;
  courseId?: Uuid;
  assignmentType?: AssignmentType;
  status?: AssignmentStatus;
  search?: string;
}

/** POST /api/v1/assignments/bulk */
export interface BulkAssignRequest {
  courseId: Uuid;
  employeeIds: Uuid[];
  dueDate: string;
  notes?: string;
}

export interface BulkAssignResult {
  readonly courseId: Uuid;
  readonly courseCode: string;
  readonly requested: number;
  readonly created: number;
  readonly skippedDuplicates: number;
  readonly skippedNotFound: number;
  readonly dueDate: string;
}

/** POST /api/v1/assignments */
export interface CreateAssignmentRequest {
  employeeId: Uuid;
  courseId: Uuid;
  assignmentType: 'MANDATORY' | 'RECOMMENDED';
  dueDate?: string;
  notes?: string;
}

export interface AcceptAllResult {
  readonly accepted: number;
}
