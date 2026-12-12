import { RenderMode } from '@angular/ssr';
import { serverRoutes } from './app.routes.server';

describe('serverRoutes', () => {
  it('prerenders login and client-renders authenticated pages', () => {
    const login = serverRoutes.find((r) => r.path === 'login');
    const fallback = serverRoutes.find((r) => r.path === '**');
    expect(login?.renderMode).toBe(RenderMode.Prerender);
    expect(fallback?.renderMode).toBe(RenderMode.Client);
  });
});