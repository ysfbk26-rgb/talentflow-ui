import { SUGGESTED_PROMPT_KEYS, SUGGESTED_PROMPTS } from './suggested-prompts';

describe('suggested-prompts', () => {
  it('maps every role prompt to a translation key', () => {
    const all = Object.values(SUGGESTED_PROMPTS).flat();
    const unique = [...new Set(all)];
    for (const prompt of unique) {
      expect(SUGGESTED_PROMPT_KEYS[prompt]).toBeTruthy();
    }
  });

  it('covers finance-only and shared prompts', () => {
    expect(SUGGESTED_PROMPT_KEYS['What is the company compliance rate?']).toBe(
      'ai.prompts.finance.3',
    );
    expect(SUGGESTED_PROMPT_KEYS['How many requests are pending approval?']).toBe(
      'ai.prompts.pendingApproval',
    );
  });
});