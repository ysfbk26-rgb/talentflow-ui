import { inject } from '@angular/core';
import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/auth/auth.guard';
import { roleGuard } from './core/auth/role.guard';
import { FUTURE_PATH, FutureModeService } from './core/future/future-mode.service';
import { AppShellComponent } from './core/layout/app-shell.component';
import { APP_FEATURES as F } from './core/layout/navigation';

export const routes: Routes = [
  {
    path: 'login',
    title: 'Sign in',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./features/auth/pages/login-page.component').then((m) => m.LoginPageComponent),
  },
  {
    // Future mode: an AI-first, full-screen layout outside the classic shell. The classic pages are untouched.
    path: 'future',
    title: 'The future',
    canActivate: [authGuard],
    loadChildren: () => import('./features/future/future.routes').then((m) => m.FUTURE_ROUTES),
  },
  {
    path: '',
    component: AppShellComponent,
    canActivate: [authGuard],
    children: [
      {
        path: '',
        pathMatch: 'full',
        // Lands in the future when that was the last choice; "Back to the present" resets it.
        redirectTo: () => (inject(FutureModeService).prefersFuture() ? FUTURE_PATH : F.dashboard.path),
      },
      {
        path: F.dashboard.path,
        canActivate: [roleGuard(F.dashboard.roles)],
        loadChildren: () =>
          import('./features/dashboard/dashboard.routes').then((m) => m.DASHBOARD_ROUTES),
      },
      {
        path: F.employees.path,
        canActivate: [roleGuard(F.employees.roles)],
        loadChildren: () =>
          import('./features/employees/employees.routes').then((m) => m.EMPLOYEES_ROUTES),
      },
      {
        path: F.mySkills.path,
        title: 'MySkills',
        canActivate: [roleGuard(F.mySkills.roles)],
        loadComponent: () =>
          import('./features/skills/pages/my-skills-page.component').then(
            (m) => m.MySkillsPageComponent,
          ),
      },
      {
        path: F.skillsDirectory.path,
        title: 'Skills directory',
        canActivate: [roleGuard(F.skillsDirectory.roles)],
        loadComponent: () =>
          import('./features/skills/pages/skills-directory-page.component').then(
            (m) => m.SkillsDirectoryPageComponent,
          ),
      },
      {
        path: F.catalogue.path,
        canActivate: [roleGuard(F.catalogue.roles)],
        loadChildren: () =>
          import('./features/catalogue/catalogue.routes').then((m) => m.CATALOGUE_ROUTES),
      },
      {
        path: F.imports.path,
        canActivate: [roleGuard(F.imports.roles)],
        loadChildren: () =>
          import('./features/imports/imports.routes').then((m) => m.IMPORTS_ROUTES),
      },
      {
        path: F.compliance.path,
        canActivate: [roleGuard(F.compliance.roles)],
        loadChildren: () =>
          import('./features/compliance/compliance.routes').then((m) => m.COMPLIANCE_ROUTES),
      },
      {
        path: F.requests.path,
        canActivate: [roleGuard(F.requests.roles)],
        loadChildren: () =>
          import('./features/requests/requests.routes').then((m) => m.REQUESTS_ROUTES),
      },
      {
        path: F.certifications.path,
        canActivate: [roleGuard(F.certifications.roles)],
        loadChildren: () =>
          import('./features/certifications/certifications.routes').then(
            (m) => m.CERTIFICATIONS_ROUTES,
          ),
      },
      {
        path: F.ifcam.path,
        canActivate: [roleGuard(F.ifcam.roles)],
        loadChildren: () => import('./features/ifcam/ifcam.routes').then((m) => m.IFCAM_ROUTES),
      },
      {
        path: F.audit.path,
        canActivate: [roleGuard(F.audit.roles)],
        loadChildren: () => import('./features/audit/audit.routes').then((m) => m.AUDIT_ROUTES),
      },
      {
        path: F.aiAssistant.path,
        canActivate: [roleGuard(F.aiAssistant.roles)],
        loadChildren: () =>
          import('./features/ai-assistant/ai-assistant.routes').then((m) => m.AI_ASSISTANT_ROUTES),
      },
      {
        path: 'forbidden',
        title: 'Access denied',
        loadComponent: () =>
          import('./features/errors/pages/forbidden-page.component').then(
            (m) => m.ForbiddenPageComponent,
          ),
      },
      {
        path: '**',
        title: 'Page not found',
        loadComponent: () =>
          import('./features/errors/pages/not-found-page.component').then(
            (m) => m.NotFoundPageComponent,
          ),
      },
    ],
  },
];
