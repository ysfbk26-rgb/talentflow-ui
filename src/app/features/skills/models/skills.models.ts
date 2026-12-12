import type { IsoInstant, Uuid } from '../../../core/api/api.models';

/** Mirrors skills.domain.SkillProficiencyLevel, from learning to go-to reference. */
export type SkillLevel = 'TRAINING' | 'PRACTICAL' | 'MASTER' | 'EXPERT';

/** Board columns, left to right. */
export const SKILL_LEVELS: readonly SkillLevel[] = ['TRAINING', 'PRACTICAL', 'MASTER', 'EXPERT'];

/** skills.dto.SkillDto */
export interface SkillDto {
  readonly id: Uuid;
  readonly name: string;
  readonly categoryId: Uuid;
  readonly custom: boolean;
}

/** skills.dto.SkillCategoryDto */
export interface SkillCategoryDto {
  readonly id: Uuid;
  readonly name: string;
  readonly slug: string;
  readonly displayOrder: number;
  readonly skills: SkillDto[];
}

/** GET /api/v1/skills/catalog */
export interface SkillCatalogResponse {
  readonly categories: SkillCategoryDto[];
}

/** skills.dto.EmployeeSkillDto */
export interface EmployeeSkillDto {
  readonly skillId: Uuid;
  readonly skillName: string;
  readonly categoryId: Uuid;
  readonly categoryName: string;
  readonly proficiencyLevel: SkillLevel;
  readonly updatedAt: IsoInstant | null;
}

/** GET/PUT /api/v1/me/skills, GET /api/v1/employees/{id}/skills */
export interface EmployeeSkillsResponse {
  readonly employeeId: Uuid;
  readonly employeeName: string;
  readonly skillsReviewedAt: IsoInstant | null;
  readonly skills: EmployeeSkillDto[];
}

/** PUT /api/v1/me/skills body: the whole board. */
export interface UpdateMySkillsRequest {
  readonly skills: { readonly skillId: Uuid; readonly proficiencyLevel: SkillLevel }[];
}

/** POST /api/v1/skills/custom body. */
export interface CreateCustomSkillRequest {
  readonly categoryId: Uuid;
  readonly name: string;
}

/** skills.dto.SkillDirectoryEntryDto */
export interface SkillDirectoryEntry {
  readonly employeeId: Uuid;
  readonly fullName: string;
  readonly jobTitle: string | null;
  readonly businessUnit: string | null;
  readonly skillsReviewedAt: IsoInstant | null;
  readonly skills: EmployeeSkillDto[];
}

/** GET /api/v1/skills/directory */
export interface SkillDirectoryResponse {
  readonly scope: 'TEAM' | 'ALL';
  readonly totalEmployees: number;
  readonly employees: SkillDirectoryEntry[];
}

export interface SkillDirectoryQuery {
  categoryId?: Uuid;
  skillId?: Uuid;
  level?: SkillLevel;
  q?: string;
}
