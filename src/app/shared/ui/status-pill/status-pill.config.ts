/** Semantic tone -> --status-<tone>-bg / --status-<tone>-fg tokens. */
export type StatusTone =
  'compliant' | 'at-risk' | 'non-compliant' | 'unresolved' | 'info' | 'neutral';

export interface StatusPreset {
  readonly tone: StatusTone;
  readonly label: string;
}

/**
 * Single mapping of every KLX status value to a tone and label
 * (compliance, request workflow, imports, certifications, employees).
 * Add new backend enum values here - never colour a status in a feature stylesheet.
 */
export const STATUS_PRESETS: Readonly<Record<string, StatusPreset>> = {
  // Compliance
  COMPLIANT: { tone: 'compliant', label: 'Compliant' },
  AT_RISK: { tone: 'at-risk', label: 'At risk' },
  NON_COMPLIANT: { tone: 'non-compliant', label: 'Non-compliant' },
  UNRESOLVED: { tone: 'unresolved', label: 'Unresolved' },
  NOT_APPLICABLE: { tone: 'neutral', label: 'Not applicable' },
  EXEMPT: { tone: 'neutral', label: 'Exempt' },
  // Training status (obligations, learning path modules)
  IN_PROGRESS: { tone: 'info', label: 'In progress' },
  NOT_STARTED: { tone: 'neutral', label: 'Not started' },
  NOT_COMPLETED: { tone: 'non-compliant', label: 'Not completed' },
  // Request workflow (Manager -> Training -> Finance)
  DRAFT: { tone: 'neutral', label: 'Draft' },
  SUBMITTED: { tone: 'info', label: 'Submitted' },
  PENDING_MANAGER: { tone: 'info', label: 'Pending manager' },
  PENDING_TRAINING: { tone: 'info', label: 'Pending training' },
  PENDING_FINANCE: { tone: 'info', label: 'Pending finance' },
  APPROVED: { tone: 'compliant', label: 'Approved' },
  REJECTED: { tone: 'non-compliant', label: 'Rejected' },
  CANCELLED: { tone: 'neutral', label: 'Cancelled' },
  // Imports
  PENDING: { tone: 'info', label: 'Pending' },
  APPLIED: { tone: 'compliant', label: 'Applied' },
  ADDED: { tone: 'compliant', label: 'Added' },
  REMOVED: { tone: 'non-compliant', label: 'Removed' },
  MODIFIED: { tone: 'at-risk', label: 'Modified' },
  COMPLETED: { tone: 'compliant', label: 'Completed' },
  COMPLETED_WITH_DIAGNOSTICS: { tone: 'at-risk', label: 'With diagnostics' },
  FAILED: { tone: 'non-compliant', label: 'Failed' },
  IMPORTED: { tone: 'compliant', label: 'Imported' },
  DUPLICATE: { tone: 'neutral', label: 'Duplicate' },
  UNMATCHED: { tone: 'unresolved', label: 'Unmatched' },
  AMBIGUOUS: { tone: 'unresolved', label: 'Ambiguous' },
  INFO: { tone: 'info', label: 'Info' },
  WARNING: { tone: 'at-risk', label: 'Warning' },
  ERROR: { tone: 'non-compliant', label: 'Error' },
  // Certifications
  VALID: { tone: 'compliant', label: 'Valid' },
  EXPIRING_SOON: { tone: 'at-risk', label: 'Expiring soon' },
  EXPIRING: { tone: 'at-risk', label: 'Expiring' },
  VALIDATED: { tone: 'compliant', label: 'Validated' },
  EXPIRED: { tone: 'non-compliant', label: 'Expired' },
  // Employees / catalogue
  ACTIVE: { tone: 'compliant', label: 'Active' },
  INACTIVE: { tone: 'neutral', label: 'Inactive' },
};

export function humanizeEnum(value: string): string {
  const text = value.toLowerCase().replace(/_/g, ' ').trim();
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Resolves any status string; unknown PENDING_* values become info, everything else neutral. */
export function resolveStatus(status: string | null | undefined): StatusPreset {
  if (!status) {
    return { tone: 'neutral', label: '-' };
  }
  const key = status.toUpperCase();
  return (
    STATUS_PRESETS[key] ?? {
      tone: key.startsWith('PENDING_') ? 'info' : 'neutral',
      label: humanizeEnum(key),
    }
  );
}
