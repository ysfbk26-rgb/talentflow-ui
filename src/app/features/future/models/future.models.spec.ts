import { describe, expect, it } from 'vitest';
import type { ForesightDto, RiskLevel } from './future.models';

/** Types-only module: importing shapes keeps the contract wired to consumers. */
describe('future.models', () => {
  it('allows constructing a minimal foresight DTO shape', () => {
    const levels: Record<RiskLevel, number> = { OVERDUE: 0, HIGH: 1, MEDIUM: 0, LOW: 0 };
    const dto: ForesightDto = {
      scope: 'SELF',
      role: 'EMPLOYEE',
      referenceDate: '2026-01-01',
      nextAction: {
        headline: '',
        detail: '',
        tone: 'neutral',
        actionKind: 'NONE',
        actionLabel: null,
        actionRoute: null,
        showLabel: null,
        showRoute: null,
        affectedEmployees: 0,
      },
      pulse: {
        activeHeadcount: 1,
        complianceRate: null,
        compliant: 0,
        atRisk: 0,
        nonCompliant: 0,
        observedHours: null,
        averageHours: null,
        weakestBusinessUnit: null,
        weakestBusinessUnitRate: null,
      },
      riskLevels: levels,
      risks: [],
      brief: [],
      method: '',
      calculatedAt: '2026-01-01T00:00:00Z',
    };
    expect(dto.scope).toBe('SELF');
  });
});