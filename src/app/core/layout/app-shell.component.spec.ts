import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { vi } from 'vitest';
import { AuthService } from '../auth/auth.service';
import { STORAGE_KEYS } from '../storage/storage-keys';
import { AppShellComponent } from './app-shell.component';

describe('AppShellComponent', () => {
  const authStub = {
    activeRole: () => 'TRAINING' as const,
    displayName: () => 'Ada Lovelace',
    logout: vi.fn(),
  };

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: authStub },
      ],
    });
  });

  it('filters nav sections for the active role', () => {
    const fixture = TestBed.createComponent(AppShellComponent);
    fixture.detectChanges();
    const sections = (
      fixture.componentInstance as unknown as { navSections(): { items: unknown[] }[] }
    ).navSections();
    expect(sections.length).toBeGreaterThan(0);
    expect(sections.every((s) => s.items.length > 0)).toBe(true);
  });

  it('computes initials from the display name', () => {
    const fixture = TestBed.createComponent(AppShellComponent);
    fixture.detectChanges();
    expect((fixture.componentInstance as unknown as { initials(): string }).initials()).toBe('AL');
  });

  it('toggles the collapsed sidebar and persists the choice', () => {
    const fixture = TestBed.createComponent(AppShellComponent);
    fixture.detectChanges();
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    (fixture.componentInstance as unknown as { toggleSidebar(): void }).toggleSidebar();
    expect(localStorage.getItem(STORAGE_KEYS.sidebarCollapsed)).toBe('true');
    vi.unstubAllGlobals();
  });

  it('closes the mobile drawer on navigation end', async () => {
    const fixture = TestBed.createComponent(AppShellComponent);
    fixture.detectChanges();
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