import { Routes } from '@angular/router';

export const EMPLOYEES_ROUTES: Routes = [
  {
    path: '',
    title: 'Employees',
    loadComponent: () =>
      import('./pages/employees-page.component').then((m) => m.EmployeesPageComponent),
  },
  {
    path: ':id',
    title: 'Employees',
    loadComponent: () =>
      import('./pages/employee-detail-page.component').then((m) => m.EmployeeDetailPageComponent),
  },
];
