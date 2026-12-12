import { describe, expect, it } from 'vitest';
import { stageStates } from './requests.models';

describe('stageStates', () => {
  it('marks the current stage of a pending paid request', () => {
    const s = stageStates({
      requiredStages: ['MANAGER', 'TRAINING', 'FINANCE'],
      approvedStages: 1,
      state: 'PENDING',
    });
    expect(s.map((x) => x.visual)).toEqual(['done', 'current', 'todo']);
  });

  it('marks the rejecting stage and skips the rest', () => {
    const s = stageStates({
      requiredStages: ['MANAGER', 'TRAINING', 'FINANCE'],
      approvedStages: 0,
      state: 'REJECTED',
    });
    expect(s.map((x) => x.visual)).toEqual(['rejected', 'skipped', 'skipped']);
  });

  it('marks every stage done when approved', () => {
    const s = stageStates({
      requiredStages: ['MANAGER', 'TRAINING'],
      approvedStages: 2,
      state: 'APPROVED',
    });
    expect(s.every((x) => x.visual === 'done')).toBe(true);
  });
});
