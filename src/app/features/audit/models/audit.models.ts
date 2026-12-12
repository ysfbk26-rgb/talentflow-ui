import type { Uuid } from '../../../core/api/api.models';

/** audit.service.AuditQueryService.AuditEventDto */
export interface AuditEventDto {
  readonly id: Uuid;
  readonly occurredAt: string;
  readonly actorEmail: string | null;
  readonly actorRole: string | null;
  readonly eventType: string;
  readonly entityType: string;
  readonly entityId: string | null;
  readonly sourceFile: string | null;
  readonly sourceRow: number | null;
  readonly message: string | null;
  readonly correlationId: string | null;
}

export interface AuditEventDetailDto {
  readonly event: AuditEventDto;
  readonly beforeJson: string | null;
  readonly afterJson: string | null;
}

export interface AuditFacetsDto {
  readonly eventTypes: string[];
  readonly entityTypes: string[];
  readonly actorRoles: string[];
}

export interface AuditQuery {
  readonly eventType?: string;
  readonly entityType?: string;
  readonly actorRole?: string;
  readonly from?: string;
  readonly to?: string;
  readonly search?: string;
  readonly page?: number;
  readonly size?: number;
}
