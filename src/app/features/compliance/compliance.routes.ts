import { Routes } from '@angular/router';
import { comingSoonRoutes } from '../../shared/pages/coming-soon-page.component';

/** Placeholder until this feature is implemented (Phase 3). Replace with the real pages. */
export const COMPLIANCE_ROUTES: Routes = comingSoonRoutes({
  title: 'Compliance',
  icon: 'shield-check',
  description:
    'PIFOR obligations and compliance status per employee, computed by the single ComplianceService and KpiService shared by dashboards, CSV exports and the AI assistant.',
  highlights: [
    'Statuses: COMPLIANT, AT_RISK, NON_COMPLIANT, UNRESOLVED',
    'PIFOR rules per business unit and job profile',
    'Team and business-unit KPIs with CSV export',
  ],
});
