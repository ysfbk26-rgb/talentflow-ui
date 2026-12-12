import type { IsoDate, IsoInstant, Uuid } from '../../../core/api/api.models';

/** ai.service.ForesightService.RiskObligationDto */
export interface RiskObligationDto {
  readonly obligationId: Uuid;
  readonly title: string;
  readonly source: string;
  readonly targetDate: IsoDate | null;
  readonly daysLeft: number | null;
  readonly progressPercent: number | null;
  readonly complianceStatus: string | null;
}

export type RiskLevel = 'OVERDUE' | 'HIGH' | 'MEDIUM' | 'LOW';

/** ai.service.ForesightService.EmployeeRiskDto */
export interface EmployeeRiskDto {
  readonly employeeId: Uuid;
  readonly fullName: string;
  readonly businessUnit: string | null;
  readonly score: number;
  readonly level: RiskLevel;
  readonly reasons: string[];
  readonly daysSinceActivity: number | null;
  readonly lastActivityDate: IsoDate | null;
  readonly openObligations: number;
  readonly driver: RiskObligationDto;
}

export type ActionKind = 'NUDGE' | 'NAVIGATE' | 'NONE';

/** ai.service.ForesightService.NextBestActionDto */
export interface NextBestActionDto {
  readonly headline: string;
  readonly detail: string;
  readonly tone: 'good' | 'neutral' | 'warn' | 'danger';
  readonly actionKind: ActionKind;
  readonly actionLabel: string | null;
  readonly actionRoute: string | null;
  readonly showLabel: string | null;
  readonly showRoute: string | null;
  readonly affectedEmployees: number;
}

/** ai.service.ForesightService.PulseDto */
export interface PulseDto {
  readonly activeHeadcount: number;
  readonly complianceRate: number | null;
  readonly compliant: number;
  readonly atRisk: number;
  readonly nonCompliant: number;
  readonly observedHours: number | null;
  readonly averageHours: number | null;
  readonly weakestBusinessUnit: string | null;
  readonly weakestBusinessUnitRate: number | null;
}

/** GET /api/v1/ai/foresight (ai.service.ForesightService.ForesightDto) */
export interface ForesightDto {
  readonly scope: 'SELF' | 'TEAM' | 'ORGANIZATION' | 'NONE';
  readonly role: string;
  readonly referenceDate: IsoDate;
  readonly nextAction: NextBestActionDto;
  readonly pulse: PulseDto;
  readonly riskLevels: Record<RiskLevel, number>;
  readonly risks: EmployeeRiskDto[];
  readonly method: string;
  readonly calculatedAt: IsoInstant;
}

/** POST /api/v1/ai/foresight/nudge (ai.service.ForesightService.ActResultDto) */
export interface ActResultDto {
  readonly notified: number;
  readonly alreadyNotified: number;
  readonly targeted: number;
  readonly message: string;
}
