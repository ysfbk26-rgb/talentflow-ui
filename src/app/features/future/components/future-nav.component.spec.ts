import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { settle } from '../testing/future-spec.helpers';
import { AppFutureNavComponent } from './future-nav.component';

describe('AppFutureNavComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AppFutureNavComponent],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it('renders the three future routes', async () => {
    const fixture = TestBed.createComponent(AppFutureNavComponent);
    await settle(fixture);
    const links = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLAnchorElement>('a'),
    ).map((a) => [a.textContent?.trim(), a.getAttribute('href')]);
    expect(links).toEqual([
      ['Foresight', '/future'],
      ['Constellation', '/future/constellation'],
      ['Career path', '/future/path'],
    ]);
  });
});