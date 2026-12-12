import { Routes } from '@angular/router';

export const REQUESTS_ROUTES: Routes = [
  {
    path: '',
    title: 'Training requests',
    loadComponent: () =>
      import('./pages/requests-page.component').then((m) => m.RequestsPageComponent),
  },
];
