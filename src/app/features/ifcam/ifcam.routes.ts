import { Routes } from '@angular/router';
import { comingSoonRoutes } from '../../shared/pages/coming-soon-page.component';

/** Placeholder until this feature is implemented (Phase 3). Replace with the real pages. */
export const IFCAM_ROUTES: Routes = comingSoonRoutes({
  title: 'IFCAM sync',
  icon: 'sync',
  description:
    'Movement processor for the 9 IFCAM scenarios, 28-column directory CSV generation and field-level change report.',
  highlights: [
    'Joiners, leavers, transfers and internalisations',
    'Directory CSV export',
    'Field-level change report vs previous directory',
  ],
});
