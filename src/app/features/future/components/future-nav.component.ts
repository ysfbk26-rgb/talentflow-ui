import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

/** The three places of future mode. */
@Component({
  selector: 'app-future-nav',
  imports: [RouterLink, RouterLinkActive],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <nav class="fnav" aria-label="Future mode">
      <a routerLink="/future" routerLinkActive="on" [routerLinkActiveOptions]="{ exact: true }">Foresight</a>
      <a routerLink="/future/constellation" routerLinkActive="on">Constellation</a>
      <a routerLink="/future/path" routerLinkActive="on">Career path</a>
    </nav>
  `,
  styles: `
    .fnav {
      display: inline-flex;
      gap: 0.2rem;
      padding: 0.22rem;
      border-radius: 999px;
      border: 1px solid rgba(160, 180, 255, 0.16);
      background: rgba(20, 26, 58, 0.48);
      backdrop-filter: blur(12px);
    }
    a {
      padding: 0.35rem 0.85rem;
      border-radius: 999px;
      font-size: 0.85rem;
      font-weight: 600;
      color: rgba(226, 232, 255, 0.74);
      text-decoration: none;
      transition: background 160ms ease, color 160ms ease;
    }
    a:hover {
      color: #eef2ff;
      background: rgba(129, 140, 248, 0.14);
    }
    a.on {
      color: #050816;
      background: linear-gradient(120deg, #a5b4fc, #c4b5fd 50%, #67e8f9);
    }
    a:focus-visible {
      outline: 2px solid #67e8f9;
      outline-offset: 2px;
    }
    @media (max-width: 720px) {
      a {
        padding: 0.3rem 0.6rem;
        font-size: 0.78rem;
      }
    }
  `,
})
export class AppFutureNavComponent {}
