import { Routes } from '@angular/router';

export const CERTIFICATIONS_ROUTES: Routes = [
  {
    path: '',
    title: 'Certifications',
    loadComponent: () =>
      import('./pages/certifications-page.component').then((m) => m.CertificationsPageComponent),
  },
];
