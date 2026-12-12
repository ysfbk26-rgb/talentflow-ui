import type { Uuid } from '../../../core/api/api.models';

/** ifcam.service.IfcamDtos.SyncRunDto */
export interface SyncRunDto {
  readonly id: Uuid;
  readonly referenceDate: string;
  readonly status: string;
  readonly baselineSnapshotId: Uuid;
  readonly baselineLabel: string;
  readonly outputSnapshotId: Uuid | null;
  readonly actorEmail: string | null;
  readonly startedAt: string;
  readonly finishedAt: string | null;
  readonly totalRows: number;
  readonly addedCount: number;
  readonly removedCount: number;
  readonly modifiedCount: number;
  readonly modifiedRecords: number;
  readonly unchangedCount: number;
  readonly exceptionCount: number;
  readonly message: string | null;
}

export interface IfcamExceptionDto {
  readonly id: Uuid;
  readonly externalId: string | null;
  readonly employeeId: Uuid | null;
  readonly code: string;
  readonly message: string;
}

export interface SyncRunDetailDto {
  readonly run: SyncRunDto;
  readonly changesByField: Record<string, number>;
  readonly exceptionsByCode: Record<string, number>;
  readonly exceptions: IfcamExceptionDto[];
  readonly headers: string[];
}

export type ChangeAction = 'ADDED' | 'REMOVED' | 'MODIFIED';
export const CHANGE_ACTIONS: readonly ChangeAction[] = ['ADDED', 'REMOVED', 'MODIFIED'];

export interface ChangeLineDto {
  readonly id: Uuid;
  readonly externalId: string;
  readonly action: ChangeAction;
  readonly field: string;
  readonly before: string | null;
  readonly after: string | null;
  readonly sortOrder: number;
}

export interface ChangeQuery {
  readonly action?: ChangeAction | '';
  readonly field?: string;
  readonly search?: string;
  readonly page?: number;
  readonly size?: number;
}

/** organization.service.MovementService.MovementDto */
export interface MovementDto {
  readonly id: Uuid;
  readonly movementId: string;
  readonly scenario: string;
  readonly effectiveDate: string;
  readonly status: 'APPLIED' | 'PENDING';
  readonly due: boolean;
  readonly employeeId: Uuid | null;
  readonly employeeName: string | null;
  readonly employeeEmailBefore: string | null;
  readonly externalIdBefore: string | null;
  readonly currentExternalId: string | null;
  readonly beforeJson: string;
  readonly afterJson: string;
  readonly processedAt: string | null;
  readonly message: string | null;
  readonly provenance: string | null;
}

export interface ApplyMovementsResult {
  readonly referenceDate: string;
  readonly applied: number;
  readonly alreadyApplied: number;
  readonly notDue: number;
  readonly failed: number;
  readonly complianceRecalculated: boolean;
  readonly movements: MovementDto[];
}
