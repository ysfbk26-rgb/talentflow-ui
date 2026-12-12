import { prettyJson } from './download';
import { SUGGESTED_PROMPTS } from '../../features/ai-assistant/pages/suggested-prompts';

describe('prettyJson', () => {
  it('formats valid JSON and keeps invalid text', () => {
    expect(prettyJson('{"a":1}')).toBe('{\n  "a": 1\n}');
    expect(prettyJson('not json')).toBe('not json');
    expect(prettyJson(null)).toBe('');
  });
});

describe('SUGGESTED_PROMPTS', () => {
  it('offers role-tailored prompts for all four roles', () => {
    expect(SUGGESTED_PROMPTS.EMPLOYEE).toContain('What is my compliance status?');
    expect(SUGGESTED_PROMPTS.MANAGER).toContain("Show my team's non-compliant obligations");
    expect(SUGGESTED_PROMPTS.TRAINING).toContain('Summarize org KPIs by BU');
    expect(SUGGESTED_PROMPTS.FINANCE).toContain('How many requests are pending approval?');
  });
});
