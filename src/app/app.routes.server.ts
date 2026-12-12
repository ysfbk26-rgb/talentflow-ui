import { RenderMode, ServerRoute } from '@angular/ssr';

/**
 * The login page is prerendered (fast first paint). Everything behind authentication renders
 * in the browser, because the session token lives in localStorage.
 */
export const serverRoutes: ServerRoute[] = [
  { path: 'login', renderMode: RenderMode.Prerender },
  { path: '**', renderMode: RenderMode.Client },
];
