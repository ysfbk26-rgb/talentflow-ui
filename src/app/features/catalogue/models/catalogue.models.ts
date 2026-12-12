import type { PageQuery, Uuid } from '../../../core/api/api.models';
import type { BadgeTone } from '../../../shared/ui/badge/badge.component';

/** catalogue.domain ProviderCode */
export type ProviderCode = 'IFCAM' | 'LINKEDIN' | 'PLURALSIGHT';

export const PROVIDER_LABELS: Readonly<Record<ProviderCode, string>> = {
  IFCAM: 'IFCAM',
  LINKEDIN: 'LinkedIn Learning',
  PLURALSIGHT: 'Pluralsight',
};

export const PROVIDER_TONES: Readonly<Record<ProviderCode, BadgeTone>> = {
  IFCAM: 'primary',
  LINKEDIN: 'info',
  PLURALSIGHT: 'warning',
};

/** CourseImpactService.CourseImpactDto: what stays in flight if a course is deactivated. */
export interface CourseImpactDto {
  readonly courseId: Uuid;
  readonly assignedEmployees: number;
  readonly openObligations: number;
  readonly pendingRequests: number;
  readonly learningPaths: number;
}

/** CatalogueDtos.CourseDto (BigDecimal -> number). */
export interface CourseDto {
  readonly id: Uuid;
  readonly courseCode: string;
  readonly provider: ProviderCode;
  readonly providerName: string;
  readonly providerContentId: string | null;
  readonly title: string;
  readonly description: string | null;
  readonly category: string | null;
  readonly durationHours: number | null;
  readonly costEur: number | null;
  readonly paid: boolean;
  readonly active: boolean;
  readonly externalUrl: string | null;
  readonly urlProvenance: string | null;
}

/** CatalogueDtos.LearningPathModuleDto */
export interface LearningPathModuleDto {
  readonly id: Uuid;
  readonly moduleCode: string;
  readonly sequenceNo: number;
  readonly mandatory: boolean;
  readonly course: CourseDto;
}

/** CatalogueDtos.LearningPathDto - GET /api/v1/catalogue/learning-paths. */
export interface LearningPathDto {
  readonly id: Uuid;
  readonly pathCode: string;
  readonly name: string;
  readonly mandatoryModuleCount: number;
  readonly modules: LearningPathModuleDto[];
}

/** Query params of GET /api/v1/catalogue/courses. */
export interface CourseQuery extends PageQuery {
  search?: string;
  provider?: ProviderCode;
  category?: string;
  active?: boolean;
  paid?: boolean;
}
