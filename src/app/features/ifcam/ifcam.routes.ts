import { Routes } from '@angular/router';

export const IFCAM_ROUTES: Routes = [
  {
    path: '',
    title: 'IFCAM sync',
    loadComponent: () => import('./pages/ifcam-page.component').then((m) => m.IfcamPageComponent),
  },
];
