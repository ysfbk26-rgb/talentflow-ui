import { Routes } from '@angular/router';

export const CATALOGUE_ROUTES: Routes = [
  {
    path: '',
    title: 'Catalogue',
    loadComponent: () =>
      import('./pages/catalogue-page.component').then((m) => m.CataloguePageComponent),
  },
];
