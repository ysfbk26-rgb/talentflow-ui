import type { IsoDate, IsoInstant, PageQuery, Uuid } from '../../../core/api/api.models';

/** Mirrors organization.domain EmployeeType. */
export type EmployeeType = 'INTERNAL' | 'EXTERNAL';
export type EmployeeStatusFilter = 'ACTIVE' | 'INACTIVE';

/** EmployeeDtos.BusinessUnitRef - also GET /api/v1/business-units. */
export interface BusinessUnitRef {
  readonly id: Uuid;
  readonly name: string;
  readonly ifcamStructureExternalId: string | null;
  readonly supported: boolean;
}

/** EmployeeDtos.EmployeeRef */
export interface EmployeeRef {
  readonly id: Uuid;
  readonly fullName: string;
  readonly email: string | null;
}

/** EmployeeDtos.EmployeeSummary - items of GET /api/v1/employees. */
export interface EmployeeSummary {
  readonly id: Uuid;
  readonly fullName: string;
  readonly email: string | null;
  readonly employeeType: EmployeeType | null;
  readonly internalKlxCode: string | null;
  readonly externalKlxCode: string | null;
  readonly businessUnit: BusinessUnitRef | null;
  readonly teamName: string | null;
  readonly jobTitle: string | null;
  readonly hrRole: string | null;
  readonly manager: EmployeeRef | null;
  readonly active: boolean;
}

/** EmployeeDtos.ContractHistoryEntry */
export interface ContractHistoryEntry {
  readonly id: Uuid;
  readonly sourceRow: number;
  readonly employeeType: EmployeeType | null;
  readonly internalKlxCode: string | null;
  readonly externalKlxCode: string | null;
  readonly organization: string | null;
  readonly businessUnitName: string | null;
  readonly teamName: string | null;
  readonly email: string | null;
  readonly jobTitle: string | null;
  readonly hrRole: string | null;
  readonly entryDate: IsoDate | null;
  readonly internalizationDate: IsoDate | null;
  readonly leaveDate: IsoDate | null;
}

/** EmployeeDtos.EmployeeDetail - GET /api/v1/employees/{id}. */
export interface EmployeeDetail {
  readonly id: Uuid;
  readonly personReference: string | null;
  readonly fullName: string;
  readonly shortName: string | null;
  readonly employeeType: EmployeeType | null;
  readonly internalKlxCode: string | null;
  readonly externalKlxCode: string | null;
  readonly organization: string | null;
  readonly businessUnit: BusinessUnitRef | null;
  readonly secondaryBusinessUnits: BusinessUnitRef[];
  readonly teamName: string | null;
  readonly otherTeam: string | null;
  readonly emailKlx: string | null;
  readonly email: string | null;
  readonly clientEmail: string | null;
  readonly profile: string | null;
  readonly seniority: string | null;
  readonly jobTitle: string | null;
  readonly hrRole: string | null;
  readonly entryDate: IsoDate | null;
  readonly internalizationDate: IsoDate | null;
  readonly leaveDate: IsoDate | null;
  readonly manager: EmployeeRef | null;
  readonly managerEmail: string | null;
  readonly directReportCount: number;
  readonly active: boolean;
  readonly invited: boolean;
  readonly contractHistory: ContractHistoryEntry[];
  /** Self-declared MySkills entries (optional so older payloads and fixtures stay valid). */
  readonly skills?: EmployeeSkillRef[];
  /** Last time the employee confirmed their skills; null until reviewed. */
  readonly skillsReviewedAt?: IsoInstant | null;
}

/** EmployeeDtos.SkillRef - one declared skill on Employee 360. */
export interface EmployeeSkillRef {
  readonly skillId: Uuid;
  readonly name: string;
  readonly categoryId: Uuid;
  readonly categoryName: string;
  readonly proficiencyLevel: 'TRAINING' | 'PRACTICAL' | 'MASTER' | 'EXPERT';
}

/** Query params of GET /api/v1/employees. */
export interface EmployeeQuery extends PageQuery {
  search?: string;
  email?: string;
  businessUnitId?: Uuid;
  status?: EmployeeStatusFilter;
}

/** Mirrors imports.service.EmployeeActivityDtos.ActivityStatus (derived from progress / time spent / completion). */
export type ActivityStatus = 'COMPLETED' | 'IN_PROGRESS' | 'NOT_STARTED';

/** EmployeeActivityDtos.EmployeeActivityDto - items of GET /api/v1/employees/{id}/activities. */
export interface EmployeeActivity {
  readonly id: Uuid;
  readonly courseId: Uuid | null;
  readonly courseCode: string | null;
  readonly courseTitle: string | null;
  readonly courseCategory: string | null;
  readonly contentType: string | null;
  readonly status: ActivityStatus;
  readonly completionDate: IsoDate | null;
  readonly startDate: IsoDate | null;
  readonly progressPercent: number | null;
  readonly hours: number | null;
  readonly estimatedHours: number | null;
  readonly successFlag: string | null;
  readonly provider: string | null;
  readonly sourceSystem: 'PROVIDER_EXTRACT' | 'SUPPLEMENTARY';
}

/** Query params of GET /api/v1/employees/{id}/activities. */
export interface ActivityQuery extends PageQuery {
  status?: ActivityStatus;
}
