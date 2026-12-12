import { APP_ROLES, AppRole } from '../auth/auth.models';
import type { IconName } from '../../shared/ui/icon/icons';

export type FeatureKey =
  | 'dashboard'
  | 'employees'
  | 'catalogue'
  | 'compliance'
  | 'certifications'
  | 'requests'
  | 'imports'
  | 'ifcam'
  | 'audit'
  | 'aiAssistant'
  | 'mySkills'
  | 'skillsDirectory';

export type NavSectionId = 'overview' | 'people' | 'workflows' | 'governance';

export interface AppFeature {
  readonly key: FeatureKey;
  readonly path: string;
  readonly label: string;
  readonly icon: IconName;
  readonly section: NavSectionId;
  /** Session roles allowed to open the feature (used by both the sidebar and roleGuard). */
  readonly roles: readonly AppRole[];
  readonly status: 'available' | 'planned';
}

/** Single source of truth for feature paths, labels, icons and role access. */
export const APP_FEATURES: Readonly<Record<FeatureKey, AppFeature>> = {
  dashboard: {
    key: 'dashboard',
    path: 'dashboard',
    label: 'Dashboard',
    icon: 'dashboard',
    section: 'overview',
    roles: APP_ROLES,
    status: 'available',
  },
  aiAssistant: {
    key: 'aiAssistant',
    path: 'ai-assistant',
    label: 'AI assistant',
    icon: 'sparkles',
    section: 'overview',
    roles: APP_ROLES,
    status: 'available',
  },
  employees: {
    key: 'employees',
    path: 'employees',
    label: 'Employees',
    icon: 'users',
    section: 'people',
    roles: ['MANAGER', 'TRAINING', 'FINANCE'],
    status: 'available',
  },
  catalogue: {
    key: 'catalogue',
    path: 'catalogue',
    label: 'Catalogue',
    icon: 'book-open',
    section: 'people',
    roles: APP_ROLES,
    status: 'available',
  },
  compliance: {
    key: 'compliance',
    path: 'compliance',
    label: 'Compliance',
    icon: 'shield-check',
    section: 'people',
    roles: APP_ROLES,
    status: 'available',
  },
  certifications: {
    key: 'certifications',
    path: 'certifications',
    label: 'Certifications',
    icon: 'award',
    section: 'people',
    roles: APP_ROLES,
    status: 'available',
  },
  mySkills: {
    key: 'mySkills',
    path: 'my-skills',
    label: 'My skills',
    icon: 'layers',
    section: 'people',
    roles: APP_ROLES,
    status: 'available',
  },
  skillsDirectory: {
    key: 'skillsDirectory',
    path: 'skills-directory',
    label: 'Skills directory',
    icon: 'trending-up',
    section: 'people',
    roles: ['MANAGER', 'TRAINING'],
    status: 'available',
  },
  requests: {
    key: 'requests',
    path: 'requests',
    label: 'Training requests',
    icon: 'clipboard',
    section: 'workflows',
    roles: APP_ROLES,
    status: 'available',
  },
  imports: {
    key: 'imports',
    path: 'imports',
    label: 'Data imports',
    icon: 'upload',
    section: 'workflows',
    roles: ['TRAINING'],
    status: 'available',
  },
  ifcam: {
    key: 'ifcam',
    path: 'ifcam',
    label: 'IFCAM sync',
    icon: 'sync',
    section: 'workflows',
    roles: ['TRAINING'],
    status: 'available',
  },
  audit: {
    key: 'audit',
    path: 'audit',
    label: 'Audit trail',
    icon: 'history',
    section: 'governance',
    roles: ['TRAINING', 'FINANCE'],
    status: 'available',
  },
};

export const NAV_SECTIONS: readonly { readonly id: NavSectionId; readonly label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'people', label: 'People & learning' },
  { id: 'workflows', label: 'Workflows' },
  { id: 'governance', label: 'Governance' },
];
