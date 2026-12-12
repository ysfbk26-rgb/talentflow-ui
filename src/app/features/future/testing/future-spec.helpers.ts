import { computed, signal } from '@angular/core';
import { vi } from 'vitest';
import type { AppRole, CurrentUserResponse } from '../../../core/auth/auth.models';
import { AuthService } from '../../../core/auth/auth.service';
import type {
  CareerPathDto,
  CareerStartDto,
  ConstellationDto,
  ForesightDto,
  TimelineDto,
} from '../models/future.models';

export async function settle(fixture: { detectChanges: () => void }): Promise<void> {
  for (let i = 0; i < 4; i++) {
    fixture.detectChanges();
    await new Promise((r) => setTimeout(r, 0));
  }
}

const TEST_USER: CurrentUserResponse = {
  id: 'u1',
  email: 'ada@example.invalid',
  role: 'MANAGER',
  assignedRoles: ['MANAGER'],
  employee: {
    id: 'e1',
    fullName: 'Ada Lovelace',
    jobTitle: 'Engineer',
    businessUnit: 'Eng',
    managerId: null,
    managerName: null,
    active: true,
  },
};

export function authServiceStub(): AuthService {
  return {
    hasRole: (..._roles: readonly AppRole[]) => true,
    user: signal(TEST_USER),
    displayName: computed(() => 'Ada Lovelace'),
    activeRole: computed(() => 'MANAGER' as AppRole),
  } as unknown as AuthService;
}

export const MOCK_FORESIGHT: ForesightDto = {
  scope: 'TEAM',
  role: 'MANAGER',
  referenceDate: '2026-12-12',
  nextAction: {
    headline: 'Remind your team',
    detail: 'Two people are likely to miss deadlines.',
    tone: 'warn',
    actionKind: 'NUDGE',
    actionLabel: 'Send reminders',
    actionRoute: '/compliance',
    showLabel: 'Show forecast',
    showRoute: null,
    affectedEmployees: 2,
  },
  pulse: {
    activeHeadcount: 40,
    complianceRate: 82,
    compliant: 30,
    atRisk: 5,
    nonCompliant: 5,
    observedHours: 120,
    averageHours: 3,
    weakestBusinessUnit: 'Ops',
    weakestBusinessUnitRate: 70,
  },
  riskLevels: { OVERDUE: 0, HIGH: 2, MEDIUM: 1, LOW: 5 },
  risks: [
    {
      employeeId: 'e2',
      fullName: 'Grace Hopper',
      businessUnit: 'Eng',
      score: 88,
      level: 'HIGH',
      reasons: ['No activity'],
      daysSinceActivity: 14,
      lastActivityDate: '2026-11-01',
      openObligations: 1,
      driver: {
        obligationId: 'o1',
        title: 'Ethics / Ethics training',
        source: 'PIFOR',
        targetDate: '2026-12-20',
        daysLeft: 8,
        progressPercent: 10,
        complianceStatus: 'AT_RISK',
      },
    },
  ],
  brief: ['Your team has two at-risk learners.', 'A reminder today could help.'],
  method: 'unit-test',
  calculatedAt: '2026-12-12T10:00:00Z',
};

export const MOCK_TIMELINE: TimelineDto = {
  scope: 'TEAM',
  referenceDate: '2026-12-12',
  concernedEmployees: 8,
  points: [
    {
      day: 0,
      date: '2026-12-12',
      complianceRate: 82,
      complianceRateNudged: 82,
      nonCompliant: 8,
      nonCompliantNudged: 8,
      deadlinesDue: 0,
    },
    {
      day: 30,
      date: '2027-01-11',
      complianceRate: 78,
      complianceRateNudged: 84,
      nonCompliant: 12,
      nonCompliantNudged: 6,
      deadlinesDue: 3,
    },
    {
      day: 90,
      date: '2027-03-12',
      complianceRate: 70,
      complianceRateNudged: 80,
      nonCompliant: 18,
      nonCompliantNudged: 10,
      deadlinesDue: 9,
    },
  ],
  method: 'unit-test',
  assumptions: 'linear',
};

export const MOCK_CONSTELLATION: ConstellationDto = {
  scope: 'TEAM',
  referenceDate: '2026-12-12',
  skills: [
    { id: 'sk1', label: 'TypeScript', hue: 200, learners: 10, coverage: 0.5, catalogueCourses: 3 },
    { id: 'sk2', label: 'Leadership', hue: 40, learners: 4, coverage: 0.2, catalogueCourses: 2 },
  ],
  families: [
    {
      id: 'fam-a',
      label: 'Engineering',
      people: 3,
      brightness: 0.8,
      required: ['sk1'],
      gaps: [
        {
          family: 'fam-a',
          familyLabel: 'Engineering',
          skill: 'sk2',
          skillLabel: 'Leadership',
          coverage: 0.2,
          learners: 1,
          people: 3,
          catalogueCourses: 2,
          sentence: 'Few leaders trained',
        },
      ],
    },
    {
      id: 'fam-b',
      label: 'Operations',
      people: 2,
      brightness: 0.5,
      required: ['sk1'],
      gaps: [],
    },
  ],
  stars: [
    {
      id: 'e1',
      name: 'Ada Lovelace',
      jobTitle: 'Engineer',
      family: 'fam-a',
      brightness: 0.9,
      topSkill: 'sk1',
      levels: { sk1: 4, sk2: 1 },
      self: true,
      named: true,
    },
    {
      id: 'e2',
      name: 'Grace Hopper',
      jobTitle: 'Architect',
      family: 'fam-a',
      brightness: 0.7,
      topSkill: 'sk1',
      levels: { sk1: 3 },
      self: false,
      named: true,
    },
    {
      family: 'fam-b',
      brightness: 0.3,
      self: false,
      named: false,
    },
  ],
  gaps: [],
  insights: ['Teams cluster on TypeScript'],
  method: 'unit-test',
  calculatedAt: '2026-12-12T10:00:00Z',
};

export const MOCK_CAREER_START: CareerStartDto = {
  employeeId: 'e1',
  employeeName: 'Ada Lovelace',
  jobTitle: 'Engineer',
  family: 'fam-a',
  self: true,
  suggestions: ['I want to become a team lead', 'I want to get better at leadership'],
};

export const MOCK_CAREER_PATH: CareerPathDto = {
  employeeId: 'e1',
  employeeName: 'Ada Lovelace',
  currentRole: 'Engineer',
  self: true,
  goal: 'team lead',
  targetRoleId: 'r1',
  targetRole: 'Team lead',
  headline: 'A path to team lead in twelve weeks',
  story: ['Start with people skills'],
  readinessNow: 45,
  readinessAfter: 78,
  skills: [],
  phases: [
    { id: 'foundation', name: 'Foundation', description: '', fromWeek: 1, toWeek: 4, hours: 20 },
    { id: 'practice', name: 'Practice', description: '', fromWeek: 5, toWeek: 8, hours: 24 },
    { id: 'prove', name: 'Prove', description: '', fromWeek: 9, toWeek: 12, hours: 16 },
  ],
  steps: [
    {
      order: 1,
      phase: 'foundation',
      courseId: 'c1',
      title: 'Leading teams',
      provider: 'LINKEDIN',
      skill: 'sk2',
      skillLabel: 'Leadership',
      hours: 2,
      hoursEstimated: true,
      startWeek: 1,
      endWeek: 2,
      why: 'Basics',
      url: null,
    },
    {
      order: 2,
      phase: 'prove',
      courseId: null,
      title: 'Present to leadership',
      provider: null,
      skill: null,
      skillLabel: null,
      hours: 0,
      hoursEstimated: false,
      startWeek: 12,
      endWeek: 12,
      why: 'Milestone',
      url: null,
    },
  ],
  totalHours: 60,
  weeks: 12,
  hoursPerWeek: 2,
  finishDate: '2027-03-12',
  peers: null,
  canSend: true,
  assumptions: [],
  method: 'unit-test',
  goalMatchedBy: 'CLAUDE',
  storyGrounding: {
    engine: 'CLAUDE',
    model: 'claude-sonnet-5-5',
    facts: [],
    citedFactIds: ['F1'],
    unverifiedNumbers: [],
    fallbackReason: null,
  },
};

export function stubMatchMedia(reduced = true): void {
  vi.stubGlobal(
    'matchMedia',
    vi.fn((query: string) => ({
      matches: reduced,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  );
}

export function fakeCanvas2d(): CanvasRenderingContext2D {
  const gradient = { addColorStop: vi.fn() };
  return {
    setTransform: vi.fn(),
    clearRect: vi.fn(),
    lineWidth: 1,
    strokeStyle: '',
    fillStyle: '',
    font: '',
    textAlign: 'center',
    lineDashOffset: 0,
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    stroke: vi.fn(),
    fill: vi.fn(),
    arc: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
    setLineDash: vi.fn(),
    fillText: vi.fn(),
    createRadialGradient: vi.fn(() => gradient),
  } as unknown as CanvasRenderingContext2D;
}

export function stubCanvasAndRaf(): { cancelRaf: ReturnType<typeof vi.fn> } {
  const ctx = fakeCanvas2d();
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => ctx);
  const cancelRaf = vi.fn();
  let rafId = 0;
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
    rafId += 1;
    return rafId;
  });
  vi.stubGlobal('cancelAnimationFrame', cancelRaf);
  return { cancelRaf };
}