import { Routes } from '@angular/router';
import { comingSoonRoutes } from '../../shared/pages/coming-soon-page.component';

/** Placeholder until this feature is implemented (Phase 3). Replace with the real pages. */
export const CERTIFICATIONS_ROUTES: Routes = comingSoonRoutes({
  title: 'Certifications',
  icon: 'award',
  description: 'Certification tracking with renewals and expiry alerts.',
  highlights: [
    'VALID, EXPIRING_SOON and EXPIRED statuses',
    'Renewal chains',
    'Expiry notifications',
  ],
});
