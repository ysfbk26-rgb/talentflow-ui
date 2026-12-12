import type { IsoDate, IsoInstant, PageQuery, Uuid } from '../../../core/api/api.models';

/** Mirrors com.talentflow_api.compliance.domain.ComplianceStatus (obligation level). */
export type ObligationComplianceState = 'COMPLIANT' | 'AT_RISK' | 'NON_COMPLIANT';
/** Mirrors EmployeeComplianceState (employee roll-up). */
export type EmployeeComplianceState = ObligationComplianceState | 'UNRESOLVED' | 'NOT_APPLICABLE';
export type TrainingStatus = 'COMPLETED' | 'NOT_COMPLETED' | 'IN_PROGRESS' | 'NOT_STARTED';
export type ObligationSource = 'PIFOR' | 'MANDATORY_ASSIGNMENT' | 'CERTIFICATION';
export type LearningPathStatus = 'COMPLETED' | 'IN_PROGRESS' | 'NOT_STARTED' | 'NOT_APPLICABLE';

export const OBLIGATION_SOURCE_LABELS: Readonly<Record<ObligationSource, string>> = {
  PIFOR: 'PIFOR',
  MANDATORY_ASSIGNMENT: 'Mandatory assignment',
  CERTIFICATION: 'Certification',
};

/** ComplianceDtos.EmployeeRef */
export interface ComplianceEmployeeRef {
  readonly id: Uuid;
  readonly fullName: string;
  readonly email: string | null;
  readonly businessUnitId: Uuid | null;
  readonly businessUnitName: string | null;
}

/** ComplianceDtos.CourseRef */
export interface ComplianceCourseRef {
  readonly id: Uuid;
  readonly courseCode: string;
  readonly title: string;
  readonly provider: string;
  readonly durationHours: number | null;
}

/** ComplianceDtos.CertificationRef */
export interface ComplianceCertificationRef {
  readonly id: Uuid;
  readonly certificationCode: string;
  readonly name: string;
  readonly issuer: string;
  readonly expiryDate: IsoDate;
}

/** ComplianceDtos.ObligationDto */
export interface ObligationDto {
  readonly id: Uuid;
  readonly employee: ComplianceEmployeeRef;
  readonly kind: 'TRAINING' | 'CERTIFICATION';
  readonly sources: ObligationSource[];
  readonly course: ComplianceCourseRef | null;
  readonly certification: ComplianceCertificationRef | null;
  readonly piforCode: string | null;
  readonly targetGroup: string | null;
  readonly targetDate: IsoDate | null;
  readonly warningWindowDays: number | null;
  readonly trainingStatus: TrainingStatus | null;
  readonly complianceStatus: ObligationComplianceState;
  readonly progressPercent: number | null;
  readonly completionDate: IsoDate | null;
  readonly completedLate: boolean | null;
  readonly referenceDate: IsoDate;
  readonly calculatedAt: IsoInstant;
}

export interface ObligationQuery extends PageQuery {
  complianceState?: ObligationComplianceState;
  source?: ObligationSource;
  businessUnitId?: Uuid;
  employeeId?: Uuid;
  search?: string;
}

/** ComplianceDtos.ModuleProgressDto */
export interface ModuleProgressDto {
  readonly moduleCode: string;
  readonly sequenceNo: number;
  readonly mandatory: boolean;
  readonly course: ComplianceCourseRef;
  readonly completed: boolean;
  readonly completionDate: IsoDate | null;
  readonly progressPercent: number | null;
}

/** ComplianceDtos.LearningPathProgressDto */
export interface LearningPathProgressDto {
  readonly assignmentId: Uuid;
  readonly assignmentCode: string;
  readonly employee: ComplianceEmployeeRef;
  readonly learningPathId: Uuid;
  readonly pathCode: string;
  readonly pathName: string;
  readonly assignedDate: IsoDate;
  readonly targetDate: IsoDate | null;
  readonly mandatoryTotal: number;
  readonly mandatoryCompleted: number;
  /** null = N/A (zero mandatory modules). */
  readonly progressPercent: number | null;
  readonly status: LearningPathStatus;
  readonly overdue: boolean;
  readonly diagnostic: string | null;
  readonly modules: ModuleProgressDto[];
}

/** ComplianceDtos.EmployeeComplianceSummaryDto */
export interface EmployeeComplianceSummaryDto {
  readonly employee: ComplianceEmployeeRef;
  readonly state: EmployeeComplianceState | 'INACTIVE';
  readonly eligibilityDiagnostic: string | null;
  readonly piforTargetGroup: string | null;
  readonly piforRulePriority: number | null;
  readonly referenceDate: IsoDate;
  readonly calculatedAt: IsoInstant | null;
  readonly obligationCount: number;
  readonly obligationsByStatus: Record<ObligationComplianceState, number>;
  readonly obligations: ObligationDto[];
  readonly learningPaths: LearningPathProgressDto[];
}

/** ComplianceDtos.PiforCodeDto */
export interface PiforCodeDto {
  readonly code: string;
  readonly courseCode: string | null;
  readonly courseTitle: string | null;
  readonly initialDeadlineDays: number | null;
}

/** ComplianceDtos.PiforRuleDto */
export interface PiforRuleDto {
  readonly priority: number;
  readonly category: 'KLx_Int' | 'KLx_Ext';
  readonly businessUnit: string;
  readonly roleRegex: string;
  readonly targetGroup: string;
  readonly codes: PiforCodeDto[];
  readonly matchedActiveEmployees: number;
}

/** ComplianceDtos.RateDto. value is a full-precision percentage, null = N/A. */
export interface RateDto {
  readonly numerator: number;
  readonly denominator: number;
  readonly value: number | null;
}

/** ComplianceDtos.KpiOverviewDto */
export interface KpiOverviewDto {
  readonly scope: 'ORGANIZATION' | 'TEAM' | 'SELF' | 'NONE';
  readonly referenceDate: IsoDate;
  readonly intervalStart: IsoDate;
  readonly intervalEnd: IsoDate;
  readonly activeHeadcount: number;
  readonly employeesByState: Record<EmployeeComplianceState, number>;
  readonly employeeComplianceRate: RateDto;
  readonly obligationsByStatus: Record<ObligationComplianceState, number>;
  readonly obligationComplianceRate: RateDto;
  readonly trainingObligationComplianceRate: RateDto;
  readonly observedHours: number;
  readonly missingHoursRecords: number;
  readonly averageHours: number | null;
  readonly distinctCourses: number;
  readonly participations: number;
  readonly completedActivities: number;
  readonly activityStatusCounts: Record<'COMPLETED' | 'IN_PROGRESS' | 'NOT_STARTED', number>;
  readonly learningPathAssignments: number;
  readonly learningPathsCompleted: number;
  readonly learningPathAverageProgress: number | null;
  readonly calculatedAt: IsoInstant;
}

/** ComplianceDtos.BusinessUnitKpiDto */
export interface BusinessUnitKpiDto {
  readonly businessUnitId: Uuid | null;
  readonly businessUnitName: string;
  readonly unknown: boolean;
  readonly headcount: number;
  readonly employeesByState: Record<EmployeeComplianceState, number>;
  readonly employeeComplianceRate: RateDto;
  readonly nonCompliantEmployees: number;
  readonly atRiskEmployees: number;
  readonly obligationComplianceRate: RateDto;
  readonly observedHours: number;
  readonly averageHours: number | null;
}

/** ComplianceDtos.BusinessUnitKpiReportDto */
export interface BusinessUnitKpiReportDto {
  readonly referenceDate: IsoDate;
  readonly intervalStart: IsoDate;
  readonly intervalEnd: IsoDate;
  readonly rows: BusinessUnitKpiDto[];
  readonly total: BusinessUnitKpiDto;
}

/** ComplianceEngineService.RecomputeResult */
export interface RecomputeResult {
  readonly referenceDate: IsoDate;
  readonly activeEmployees: number;
  readonly obligations: number;
  readonly obligationsBySource: Partial<Record<ObligationSource, number>>;
  readonly obligationsByStatus: Partial<Record<ObligationComplianceState, number>>;
  readonly employeesByState: Partial<Record<EmployeeComplianceState, number>>;
  readonly diagnostics: number;
  readonly calculatedAt: IsoInstant;
  readonly durationMs: number;
}

/** BusinessParameterService.ParameterDto */
export interface BusinessParameterDto {
  readonly key: string;
  readonly value: string;
  readonly defaultValue: string;
  readonly valueType: 'DATE' | 'INTEGER' | 'DECIMAL' | 'TEXT' | 'BOOLEAN';
  readonly description: string;
  readonly category: string;
  readonly minValue: number | null;
  readonly maxValue: number | null;
  readonly editable: boolean;
  readonly modified: boolean;
  readonly updatedAt: IsoInstant | null;
  readonly updatedBy: string | null;
}
