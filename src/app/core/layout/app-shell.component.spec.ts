import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { vi } from 'vitest';
import { AuthService } from '../auth/auth.service';
import { STORAGE_KEYS } from '../storage/storage-keys';
import { AppShellComponent } from './app-shell.component';

@Component({ template: '', standalone: true })
class BlankPageComponent {}

describe('AppShellComponent', () => {
  const authStub = {
    activeRole: () => 'TRAINING' as const,
    displayName: () => 'Ada Lovelace',
    user: () => ({ email: 'ada@example.invalid' }),
    logout: vi.fn(),
  };

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'dashboard', component: BlankPageComponent }]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: authStub },
      ],
    });
  });

  function createAndSettle() {
    const fixture = TestBed.createComponent(AppShellComponent);
    fixture.detectChanges();
    const http = TestBed.inject(HttpTestingController);
    for (const req of http.match(() => true)) {
      if (req.request.url.includes('unread-count')) {
        req.flush({ unreadCount: 0 });
      } else {
        req.flush({ content: [], page: 0, size: 20, totalElements: 0, totalPages: 0 });
      }
    }
    fixture.detectChanges();
    return fixture;
  }

  it('filters nav sections for the active role', () => {
    const fixture = createAndSettle();
    const sections = (
      fixture.componentInstance as unknown as { navSections(): { items: unknown[] }[] }
    ).navSections();
    expect(sections.length).toBeGreaterThan(0);
    expect(sections.every((s) => s.items.length > 0)).toBe(true);
  });

  it('computes initials from the display name', () => {
    const fixture = createAndSettle();
    expect((fixture.componentInstance as unknown as { initials(): string }).initials()).toBe('AL');
  });

  it('toggles the collapsed sidebar and persists the choice', () => {
    const fixture = createAndSettle();
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    (fixture.componentInstance as unknown as { toggleSidebar(): void }).toggleSidebar();
    expect(localStorage.getItem(STORAGE_KEYS.sidebarCollapsed)).toBe('true');
    vi.unstubAllGlobals();
  });

  it('closes the mobile drawer on navigation end', async () => {
    const fixture = createAndSettle();
    (fixture.componentInstance as unknown as { mobileOpen: { set(v: boolean): void } }).mobileOpen.set(
      true,
    );
    await TestBed.inject(Router).navigateByUrl('/dashboard');
    fixture.detectChanges();
    expect((fixture.componentInstance as unknown as { mobileOpen(): boolean }).mobileOpen()).toBe(
      false,
    );
  });
});