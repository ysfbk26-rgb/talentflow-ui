import type { IsoInstant, Uuid } from '../api/api.models';

/**
 * Mirrors com.talentflow_api.common.security.AppRole.
 * A session carries exactly one role; roles never combine.
 */
export type AppRole = 'EMPLOYEE' | 'MANAGER' | 'TRAINING' | 'FINANCE';

export const APP_ROLES: readonly AppRole[] = ['EMPLOYEE', 'MANAGER', 'TRAINING', 'FINANCE'];

export const ROLE_LABELS: Readonly<Record<AppRole, string>> = {
  EMPLOYEE: 'Employee',
  MANAGER: 'Manager',
  TRAINING: 'Training',
  FINANCE: 'Finance',
};

/** POST /api/v1/auth/login body (auth.web.LoginRequest). */
export interface LoginRequest {
  email: string;
  password: string;
  role: AppRole;
}

/** auth.web.CurrentUserResponse.LinkedEmployee */
export interface LinkedEmployee {
  readonly id: Uuid;
  readonly fullName: string;
  readonly jobTitle: string | null;
  readonly businessUnit: string | null;
  readonly managerId: Uuid | null;
  readonly managerName: string | null;
  readonly active: boolean;
}

/** GET /api/v1/auth/me (auth.web.CurrentUserResponse). */
export interface CurrentUserResponse {
  readonly id: Uuid;
  readonly email: string;
  /** The single role selected at login: the only one whose permissions apply. */
  readonly role: AppRole;
  /** Every role the account may select at login (informational). */
  readonly assignedRoles: AppRole[];
  readonly employee: LinkedEmployee | null;
}

/** POST /api/v1/auth/login response (auth.web.TokenResponse). */
export interface TokenResponse {
  readonly accessToken: string;
  readonly tokenType: string;
  /** Lifetime in seconds. */
  readonly expiresIn: number;
  readonly expiresAt: IsoInstant;
  readonly role: AppRole;
  readonly user: CurrentUserResponse;
}
