import { Routes } from '@angular/router';
import { comingSoonRoutes } from '../../shared/pages/coming-soon-page.component';

/** Placeholder until this feature is implemented (Phase 3). Replace with the real pages. */
export const AUDIT_ROUTES: Routes = comingSoonRoutes({
  title: 'Audit trail',
  icon: 'history',
  description: 'Immutable audit events and editable business parameters.',
  highlights: [
    'Who changed what and when',
    'Before/after state for every change',
    'Business parameter history',
  ],
});
