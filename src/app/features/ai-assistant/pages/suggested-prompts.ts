import type { AppRole } from '../../../core/auth/auth.models';

/** Role-tailored suggested questions, mirroring the FD 2.12 mandatory questions per role. */
export const SUGGESTED_PROMPTS: Readonly<Record<AppRole, readonly string[]>> = {
  EMPLOYEE: [
    'What is my compliance status?',
    'Which mandatory training is pending?',
    'When is my next deadline?',
    'What do you recommend I learn next?',
    'How many of my requests are pending?',
  ],
  MANAGER: [
    'Which direct reports are at risk?',
    "Show my team's non-compliant obligations",
    "What is my team's compliance?",
    'How many requests are pending approval?',
  ],
  TRAINING: [
    'Summarize org KPIs by BU',
    'How many obligations are overdue?',
    'What changed in the last IFCAM sync?',
    'How many requests are pending approval?',
  ],
  FINANCE: [
    'How many requests are pending approval?',
    'Summarize org KPIs by BU',
    'What is the company compliance rate?',
  ],
};

/** Translation key for a suggested prompt (English source text is the lookup). */
export const SUGGESTED_PROMPT_KEYS: Readonly<Record<string, string>> = {
  'What is my compliance status?': 'ai.prompts.employee.1',
  'Which mandatory training is pending?': 'ai.prompts.employee.2',
  'When is my next deadline?': 'ai.prompts.employee.3',
  'What do you recommend I learn next?': 'ai.prompts.employee.4',
  'How many of my requests are pending?': 'ai.prompts.employee.5',
  'Which direct reports are at risk?': 'ai.prompts.manager.1',
  "Show my team's non-compliant obligations": 'ai.prompts.manager.2',
  "What is my team's compliance?": 'ai.prompts.manager.3',
  'How many requests are pending approval?': 'ai.prompts.pendingApproval',
  'Summarize org KPIs by BU': 'ai.prompts.training.1',
  'How many obligations are overdue?': 'ai.prompts.training.2',
  'What changed in the last IFCAM sync?': 'ai.prompts.training.3',
  'What is the company compliance rate?': 'ai.prompts.finance.3',
};
