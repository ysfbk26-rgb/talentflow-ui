import { Routes } from '@angular/router';
import { comingSoonRoutes } from '../../shared/pages/coming-soon-page.component';

/** Placeholder until this feature is implemented (Phase 3). Replace with the real pages. */
export const REQUESTS_ROUTES: Routes = comingSoonRoutes({
  title: 'Training requests',
  icon: 'clipboard',
  description:
    'Paid training requests with the sequential Manager, then Training, then Finance approval workflow.',
  highlights: [
    'Request creation from the catalogue',
    'PENDING_MANAGER, PENDING_TRAINING, PENDING_FINANCE, APPROVED and REJECTED',
    'Notifications and audit events at every step',
  ],
});
