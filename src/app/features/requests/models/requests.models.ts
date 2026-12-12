import type { IsoDate, IsoInstant, PageQuery, Uuid } from '../../../core/api/api.models';

/** Mirrors com.talentflow_api.requests.service.RequestDtos. */
export type RequestState = 'PENDING' | 'APPROVED' | 'REJECTED';
export type ApprovalRole = 'MANAGER' | 'TRAINING' | 'FINANCE';
export type ApprovalDecision = 'APPROVED' | 'REJECTED';
export type RequestSubjectType = 'COURSE' | 'CERTIFICATION' | 'TITLE';

export const REQUEST_STATES: readonly RequestState[] = ['PENDING', 'APPROVED', 'REJECTED'];
export const APPROVAL_ROLES: readonly ApprovalRole[] = ['MANAGER', 'TRAINING', 'FINANCE'];

export interface RequestEmployeeRef {
  readonly id: Uuid;
  readonly fullName: string;
  readonly email: string | null;
  readonly businessUnitId: Uuid | null;
  readonly businessUnitName: string | null;
}

export interface DecisionDto {
  readonly id: Uuid;
  readonly approvalCode: string;
  readonly sequenceNo: number;
  readonly role: ApprovalRole;
  readonly decision: ApprovalDecision;
  readonly decisionDate: IsoDate;
  readonly decidedAt: IsoInstant | null;
  readonly approverEmail: string | null;
  readonly approverName: string | null;
  readonly comment: string | null;
  /** Seeded from Training_Approvals.csv: role-level only, no individual approver. */
  readonly seeded: boolean;
}

export interface RequestDto {
  readonly id: Uuid;
  readonly requestCode: string;
  readonly employee: RequestEmployeeRef;
  readonly subjectType: RequestSubjectType;
  readonly courseId: Uuid | null;
  readonly courseCode: string | null;
  readonly title: string | null;
  readonly certificationId: Uuid | null;
  readonly requestDate: IsoDate;
  readonly costEur: number;
  readonly currency: string;
  readonly durationHours: number | null;
  readonly costCentre: string | null;
  readonly justification: string;
  readonly paid: boolean;
  readonly state: RequestState;
  readonly currentStage: ApprovalRole | null;
  readonly requiredStages: ApprovalRole[];
  readonly approvedStages: number;
  readonly canDecide: boolean;
  readonly provenance: string | null;
  readonly createdAt: IsoInstant;
  /** Only populated by GET /requests/{id}. */
  readonly decisions: DecisionDto[] | null;
}

export interface RequestQuery extends PageQuery {
  state?: RequestState | '';
  pendingMyApproval?: boolean;
  paid?: boolean;
  businessUnitId?: Uuid;
  search?: string;
}

export interface SubmitRequestBody {
  employeeId?: Uuid | null;
  courseId?: Uuid | null;
  title?: string | null;
  costEur?: number | null;
  durationHours?: number | null;
  costCentre?: string | null;
  justification: string;
}

export interface DecisionBody {
  decision: ApprovalDecision;
  comment?: string | null;
}

export interface ApproverDto {
  readonly userId: Uuid;
  readonly email: string;
  readonly employeeId: Uuid | null;
  readonly fullName: string | null;
  readonly active: boolean;
}

export interface ApproverRoleDto {
  readonly role: ApprovalRole;
  readonly sequenceNo: number;
  readonly paidOnly: boolean;
  readonly defaultRule: string;
  readonly approvers: ApproverDto[];
}

export interface ApproverUpdateBody {
  userId?: Uuid | null;
  employeeId?: Uuid | null;
  email?: string | null;
}

export type StageVisual = 'done' | 'current' | 'rejected' | 'todo' | 'skipped';

/** Visual state of each required stage for the stage indicator. */
export function stageStates(r: Pick<RequestDto, 'requiredStages' | 'approvedStages' | 'state'>): {
  role: ApprovalRole;
  visual: StageVisual;
}[] {
  return r.requiredStages.map((role, i) => {
    let visual: StageVisual = 'todo';
    if (i < r.approvedStages) {
      visual = 'done';
    } else if (i === r.approvedStages) {
      visual = r.state === 'REJECTED' ? 'rejected' : r.state === 'PENDING' ? 'current' : 'todo';
    } else if (r.state === 'REJECTED') {
      visual = 'skipped';
    }
    return { role, visual };
  });
}
