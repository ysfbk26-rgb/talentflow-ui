import { Routes } from '@angular/router';

export const COMPLIANCE_ROUTES: Routes = [
  {
    path: '',
    title: 'Compliance',
    loadComponent: () =>
      import('./pages/compliance-page.component').then((m) => m.CompliancePageComponent),
  },
];
