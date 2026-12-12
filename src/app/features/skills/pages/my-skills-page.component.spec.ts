import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { MySkillsPageComponent } from './my-skills-page.component';

const CATALOG = {
  categories: [
    {
      id: 'c-back',
      name: 'Backend Development',
      slug: 'backend-development',
      displayOrder: 40,
      skills: [
        { id: 's-java', name: 'Java >= 8', categoryId: 'c-back', custom: false },
        { id: 's-boot', name: 'Java Spring Boot', categoryId: 'c-back', custom: false },
      ],
    },
    {
      id: 'c-front',
      name: 'Frontend Development',
      slug: 'frontend-development',
      displayOrder: 110,
      skills: [{ id: 's-ng', name: 'Angular', categoryId: 'c-front', custom: false }],
    },
  ],
};

const MINE = {
  employeeId: 'e1',
  employeeName: 'Ada Lovelace',
  skillsReviewedAt: null,
  skills: [
    {
      skillId: 's-ng',
      skillName: 'Angular',
      categoryId: 'c-front',
      categoryName: 'Frontend Development',
      proficiencyLevel: 'TRAINING',
      updatedAt: '2026-12-01T10:00:00Z',
    },
  ],
};

type Fixture = ReturnType<typeof TestBed.createComponent<MySkillsPageComponent>>;

async function settle(fixture: Fixture): Promise<void> {
  for (let i = 0; i < 3; i++) {
    fixture.detectChanges();
    await new Promise((resolve) => setTimeout(resolve));
  }
}

function el(fixture: Fixture): HTMLElement {
  return fixture.nativeElement as HTMLElement;
}

function button(fixture: Fixture, label: string): HTMLButtonElement {
  const found = Array.from(el(fixture).querySelectorAll<HTMLButtonElement>('button')).find(
    (b) => (b.textContent ?? '').trim() === label,
  );
  if (!found) throw new Error('No button ' + label);
  return found;
}

async function loaded(): Promise<{ fixture: Fixture; http: HttpTestingController }> {
  const fixture = TestBed.createComponent(MySkillsPageComponent);
  const http = TestBed.inject(HttpTestingController);
  await settle(fixture);
  http.expectOne((r) => r.url.endsWith('/skills/catalog')).flush(CATALOG);
  http.expectOne((r) => r.url.endsWith('/me/skills')).flush(MINE);
  await settle(fixture);
  return { fixture, http };
}

describe('MySkillsPageComponent', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
  });

  it('renders the categories, the staged skills and the four level columns', async () => {
    const { fixture, http } = await loaded();
    const text = el(fixture).textContent ?? '';
    expect(text).toContain('MySkills');
    expect(text).toContain('Backend Development');
    expect(text).toContain('Drag skills to assign proficiency level:');
    const columns = Array.from(el(fixture).querySelectorAll('.column')).map((c) =>
      c.getAttribute('data-level'),
    );
    expect(columns).toEqual(['TRAINING', 'PRACTICAL', 'MASTER', 'EXPERT']);
    const staged = Array.from(el(fixture).querySelectorAll('.chip--staged')).map((c) =>
      (c.textContent ?? '').trim(),
    );
    expect(staged).toEqual(['Java >= 8', 'Java Spring Boot']);
    expect(el(fixture).querySelector('[data-level="TRAINING"] .chip--placed')?.textContent).toContain(
      'Angular',
    );
    expect(button(fixture, 'Submit').disabled).toBe(true);
    expect(button(fixture, 'Reset').disabled).toBe(true);
    http.verify();
  });

  it('assigns a skill with the tap picker, resets, and submits the whole board', async () => {
    const { fixture, http } = await loaded();
    (el(fixture).querySelector('.chip--staged') as HTMLButtonElement).click();
    await settle(fixture);
    const expert = Array.from(el(fixture).querySelectorAll<HTMLButtonElement>('.picker__option')).find(
      (b) => (b.textContent ?? '').trim() === 'Expert',
    );
    expert!.click();
    await settle(fixture);
    expect(el(fixture).querySelector('[data-level="EXPERT"] .chip--placed')?.textContent).toContain(
      'Java >= 8',
    );
    expect(button(fixture, 'Submit').disabled).toBe(false);

    button(fixture, 'Reset').click();
    await settle(fixture);
    expect(el(fixture).querySelector('[data-level="EXPERT"] .chip--placed')).toBeNull();

    (el(fixture).querySelector('.chip--staged') as HTMLButtonElement).click();
    await settle(fixture);
    Array.from(el(fixture).querySelectorAll<HTMLButtonElement>('.picker__option'))
      .find((b) => (b.textContent ?? '').trim() === 'Master')!
      .click();
    await settle(fixture);
    button(fixture, 'Submit').click();
    const save = http.expectOne((r) => r.method === 'PUT' && r.url.endsWith('/me/skills'));
    expect(save.request.body.skills).toEqual(
      expect.arrayContaining([
        { skillId: 's-ng', proficiencyLevel: 'TRAINING' },
        { skillId: 's-java', proficiencyLevel: 'MASTER' },
      ]),
    );
    save.flush({
      ...MINE,
      skills: [
        ...MINE.skills,
        {
          skillId: 's-java',
          skillName: 'Java >= 8',
          categoryId: 'c-back',
          categoryName: 'Backend Development',
          proficiencyLevel: 'MASTER',
          updatedAt: null,
        },
      ],
    });
    await settle(fixture);
    expect(button(fixture, 'Submit').disabled).toBe(true);
    http.verify();
  });

  it('marks the profile as reviewed', async () => {
    const { fixture, http } = await loaded();
    expect(el(fixture).textContent).toContain('Not reviewed yet');
    button(fixture, 'Mark Profile as Reviewed').click();
    http
      .expectOne((r) => r.method === 'POST' && r.url.endsWith('/me/skills/review'))
      .flush({ ...MINE, skillsReviewedAt: '2026-12-12T10:00:00Z' });
    await settle(fixture);
    expect(el(fixture).textContent).toContain('Reviewed');
    expect(el(fixture).textContent).not.toContain('Not reviewed yet');
    http.verify();
  });
});
