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
