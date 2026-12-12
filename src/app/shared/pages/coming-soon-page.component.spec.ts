import { TestBed } from '@angular/core/testing';
import { ComingSoonPageComponent, comingSoonRoutes } from './coming-soon-page.component';

describe('ComingSoonPageComponent', () => {
  it('accepts route inputs', () => {
    const fixture = TestBed.createComponent(ComingSoonPageComponent);
    fixture.componentRef.setInput('heading', 'Reports');
    fixture.componentRef.setInput('description', 'Later');
    fixture.componentRef.setInput('highlights', ['KPI export']);
    fixture.detectChanges();
    expect(fixture.componentInstance.heading()).toBe('Reports');
    expect(fixture.componentInstance.highlights()).toEqual(['KPI export']);
  });
});

describe('comingSoonRoutes', () => {
  it('builds a single placeholder route from config', () => {
    const routes = comingSoonRoutes({
      title: 'Finance',
      description: 'Soon',
      icon: 'sparkles',
      highlights: ['Budgets'],
      phase: 'Phase 4',
    });
    expect(routes).toHaveLength(1);
    expect(routes[0].title).toBe('Finance');
    expect(routes[0].data?.['phase']).toBe('Phase 4');
    expect(routes[0].component).toBe(ComingSoonPageComponent);
  });
});