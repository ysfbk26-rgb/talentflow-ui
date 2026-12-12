import { Routes } from '@angular/router';

export const AI_ASSISTANT_ROUTES: Routes = [
  {
    path: '',
    title: 'AI assistant',
    loadComponent: () =>
      import('./pages/ai-assistant-page.component').then((m) => m.AiAssistantPageComponent),
  },
];
