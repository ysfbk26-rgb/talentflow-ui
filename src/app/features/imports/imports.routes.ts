import { Routes } from '@angular/router';

export const IMPORTS_ROUTES: Routes = [
  {
    path: '',
    title: 'Data imports',
    loadComponent: () =>
      import('./pages/imports-page.component').then((m) => m.ImportsPageComponent),
  },
  {
    path: 'batches/:id',
    title: 'Import batch',
    loadComponent: () =>
      import('./pages/import-batch-page.component').then((m) => m.ImportBatchPageComponent),
  },
];
