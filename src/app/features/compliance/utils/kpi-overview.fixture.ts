import type { KpiOverviewDto } from '../models/compliance.models';

const RATE = { numerator: 8, denominator: 10, value: 80 };

/** Minimal KPI overview for page/dashboard specs (template reads rate numerators). */
export const KPI_OVERVIEW_FIXTURE: KpiOverviewDto = {
  scope: 'ORGANIZATION',
  referenceDate: '2026-01-01',
  intervalStart: '2026-01-01',
  intervalEnd: '2026-12-31',
  activeHeadcount: 10,
  employeesByState: {
    COMPLIANT: 8,
    AT_RISK: 1,
    NON_COMPLIANT: 1,
    UNRESOLVED: 0,
    NOT_APPLICABLE: 0,
  },
  employeeComplianceRate: RATE,
  obligationsByStatus: { COMPLIANT: 8, AT_RISK: 1, NON_COMPLIANT: 1 },
  obligationComplianceRate: RATE,
  trainingObligationComplianceRate: RATE,
  observedHours: 100,
  missingHoursRecords: 0,
  averageHours: 10,
  distinctCourses: 5,
  participations: 20,
  completedActivities: 15,
  activityStatusCounts: { COMPLETED: 15, IN_PROGRESS: 2, NOT_STARTED: 3 },
  learningPathAssignments: 4,
  learningPathsCompleted: 2,
  learningPathAverageProgress: 50,
  calculatedAt: '2026-01-01T00:00:00Z',
};