import { Routes } from '@angular/router';
import { comingSoonRoutes } from '../../shared/pages/coming-soon-page.component';

/** Placeholder until this feature is implemented (Phase 3). Replace with the real pages. */
export const AI_ASSISTANT_ROUTES: Routes = comingSoonRoutes({
  title: 'AI assistant',
  icon: 'sparkles',
  description:
    'Role-scoped assistant answering from the same compliance and KPI services as the dashboards.',
  highlights: [
    'Scoped by your session role',
    'Answers cite the underlying data',
    'Same numbers as dashboards and exports',
  ],
});
