import type { IsoDate, IsoInstant, Uuid } from '../../../core/api/api.models';
import type { AiGrounding } from '../../ai-assistant/models/ai.models';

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
  /** Spoken morning brief, one sentence per entry. */
  readonly brief: string[];
  readonly method: string;
  readonly calculatedAt: IsoInstant;
}

/**
 * GET /api/v1/ai/foresight/brief (ai.service.BriefWriter.BriefDto): the spoken brief written by Claude from the
 * foresight facts, or the rule-based sentences when the model is off or its text fails the checks.
 */
export interface BriefDto {
  readonly sentences: string[];
  readonly grounding: AiGrounding;
}

/** POST /api/v1/ai/foresight/nudge (ai.service.ForesightService.ActResultDto) */
export interface ActResultDto {
  readonly notified: number;
  readonly alreadyNotified: number;
  readonly targeted: number;
  readonly message: string;
}

/** ai.service.ForesightTimelineService.TimelinePointDto */
export interface TimelinePointDto {
  readonly day: number;
  readonly date: IsoDate;
  readonly complianceRate: number | null;
  readonly complianceRateNudged: number | null;
  readonly nonCompliant: number;
  readonly nonCompliantNudged: number;
  readonly deadlinesDue: number;
}

/** GET /api/v1/ai/foresight/timeline (ai.service.ForesightTimelineService.TimelineDto) */
export interface TimelineDto {
  readonly scope: string;
  readonly referenceDate: IsoDate;
  readonly concernedEmployees: number;
  readonly points: TimelinePointDto[];
  readonly method: string;
  readonly assumptions: string;
}

// ---------------------------------------------------------------- skill constellation

export interface SkillDto {
  id: string;
  label: string;
  hue: number;
  learners: number;
  coverage: number;
  catalogueCourses: number;
}

/** One person. Anonymous stars (outside your scope) have no id, name, job title or levels. */
export interface StarDto {
  id?: string;
  name?: string;
  jobTitle?: string;
  family: string;
  brightness: number;
  topSkill?: string;
  levels?: Record<string, number>;
  completedCourses?: number;
  certifications?: number;
  hours?: number;
  lastActivity?: string;
  self: boolean;
  named: boolean;
}

export interface GapDto {
  family: string;
  familyLabel: string;
  skill: string;
  skillLabel: string;
  coverage: number;
  learners: number;
  people: number;
  catalogueCourses: number;
  sentence: string;
}

export interface FamilyDto {
  id: string;
  label: string;
  people: number;
  brightness: number;
  required: string[];
  gaps: GapDto[];
}

export interface ConstellationDto {
  scope: 'ORGANIZATION' | 'TEAM' | 'SELF' | 'NONE';
  referenceDate: string;
  skills: SkillDto[];
  families: FamilyDto[];
  stars: StarDto[];
  gaps: GapDto[];
  insights: string[];
  method: string;
  calculatedAt: string;
}

// ---------------------------------------------------------------- career path

export interface CareerPathRequest {
  goal: string;
  employeeId?: string | null;
  hoursPerWeek?: number;
}

export interface CareerStartDto {
  employeeId: string;
  employeeName: string;
  jobTitle: string | null;
  family: string;
  self: boolean;
  suggestions: string[];
}

export interface SkillGapDto {
  skill: string;
  label: string;
  hue: number;
  weight: number;
  current: number;
  after: number;
}

export type PathPhase = 'foundation' | 'practice' | 'prove';

export interface PathStepDto {
  order: number;
  phase: PathPhase;
  courseId: string | null;
  title: string;
  provider: 'IFCAM' | 'LINKEDIN' | 'PLURALSIGHT' | null;
  skill: string | null;
  skillLabel: string | null;
  hours: number;
  hoursEstimated: boolean;
  startWeek: number;
  endWeek: number;
  why: string;
  url: string | null;
}

export interface PathPhaseDto {
  id: PathPhase;
  name: string;
  description: string;
  fromWeek: number;
  toWeek: number;
  hours: number;
}

export interface CareerPathDto {
  employeeId: string;
  employeeName: string;
  currentRole: string | null;
  self: boolean;
  goal: string;
  targetRoleId: string | null;
  targetRole: string;
  headline: string;
  story: string[];
  readinessNow: number;
  readinessAfter: number;
  skills: SkillGapDto[];
  phases: PathPhaseDto[];
  steps: PathStepDto[];
  totalHours: number;
  weeks: number;
  hoursPerWeek: number;
  finishDate: string;
  peers: { jobTitle: string; people: number; averageCourses: number; topSkillLabel: string | null; sentence: string } | null;
  canSend: boolean;
  assumptions: string[];
  method: string;
  /** Who mapped the goal to a role: Claude, keyword matching, or none (skills named in the goal). */
  goalMatchedBy: 'CLAUDE' | 'KEYWORDS' | 'NONE';
  /** How the story was written, for the "How I know" panel. */
  storyGrounding: AiGrounding | null;
}

export interface SendResultDto {
  sent: boolean;
  message: string;
}
