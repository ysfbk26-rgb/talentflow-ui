import { TestBed } from '@angular/core/testing';
import { UrlTree, provideRouter } from '@angular/router';
import { roleGuard } from './role.guard';
import { AuthService } from './auth.service';

describe('roleGuard', () => {
  function runGuard(hasRole: boolean) {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: { hasRole: (...roles: readonly string[]) => hasRole && roles.includes('TRAINING') },
        },
      ],
    });
    return TestBed.runInInjectionContext(() => roleGuard(['TRAINING'])({} as never, {} as never));
  }

  it('allows users with an allowed role', () => {
    expect(runGuard(true)).toBe(true);
  });

  it('redirects to forbidden when the role does not match', () => {
    const result = runGuard(false);
    expect(result).toBeInstanceOf(UrlTree);
    expect((result as UrlTree).toString()).toContain('/forbidden');
  });
});