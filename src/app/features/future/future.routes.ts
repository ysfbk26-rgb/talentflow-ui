import { Routes } from '@angular/router';

export const FUTURE_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/future-page.component').then((m) => m.FuturePageComponent),
  },
];
