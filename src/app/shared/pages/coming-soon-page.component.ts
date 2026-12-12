import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { Routes } from '@angular/router';
import { AppBadgeComponent } from '../ui/badge/badge.component';
import { AppCardComponent } from '../ui/card/card.component';
import { AppIconComponent } from '../ui/icon/icon.component';
import { IconName } from '../ui/icon/icons';

/** Placeholder for features scheduled in a later phase. Inputs come from route data. */
@Component({
  selector: 'app-coming-soon-page',
  imports: [AppBadgeComponent, AppCardComponent, AppIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './coming-soon-page.component.html',
  styleUrl: './coming-soon-page.component.scss',
})
export class ComingSoonPageComponent {
  readonly heading = input('Coming soon');
  readonly description = input('');
  readonly icon = input<IconName>('sparkles');
  readonly phase = input('Phase 3');
  readonly highlights = input<readonly string[]>([]);
}

export interface ComingSoonConfig {
  readonly title: string;
  readonly description: string;
  readonly icon: IconName;
  readonly highlights: readonly string[];
  readonly phase?: string;
}

/** Route table for a feature that is not built yet; replace with real routes when implementing it. */
export function comingSoonRoutes(config: ComingSoonConfig): Routes {
  return [
    {
      path: '',
      title: config.title,
      component: ComingSoonPageComponent,
      data: {
        heading: config.title,
        description: config.description,
        icon: config.icon,
        highlights: config.highlights,
        phase: config.phase ?? 'Phase 3',
      },
    },
  ];
}
