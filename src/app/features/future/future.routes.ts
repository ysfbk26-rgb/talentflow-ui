import { Routes } from '@angular/router';

export const FUTURE_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/future-page.component').then((m) => m.FuturePageComponent),
  },
  {
    path: 'constellation',
    title: 'Skill constellation',
    loadComponent: () =>
      import('./pages/constellation-page.component').then((m) => m.ConstellationPageComponent),
  },
  {
    path: 'path',
    title: 'Career path',
    loadComponent: () =>
      import('./pages/career-path-page.component').then((m) => m.CareerPathPageComponent),
  },
];
