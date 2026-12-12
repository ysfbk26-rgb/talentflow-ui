import type { Uuid } from '../../../core/api/api.models';

/** ai.service.AiAssistantService.Citation */
export interface AiCitation {
  readonly type: string;
  readonly id: string | null;
  readonly label: string | null;
  readonly value: string | null;
}

/** ai.service.GroundedAnswerer.Fact: one fact the model was given (F1… records, S1… summaries). */
export interface AiFact {
  readonly id: string;
  readonly type: string;
  readonly recordId: string | null;
  readonly label: string | null;
  readonly value: string | null;
}

/** ai.service.GroundedAnswerer.Grounding: how the answer was produced ("How I know"). */
export interface AiGrounding {
  /** CLAUDE when the model wrote the answer, RULES for the rule-based assistant. */
  readonly engine: string;
  readonly model: string | null;
  readonly facts: AiFact[];
  readonly citedFactIds: string[];
  readonly unverifiedNumbers: string[];
  /** Why the rule-based answer was used, when it was. */
  readonly fallbackReason: string | null;
}

/** ai.service.AiAssistantService.AiAnswerDto */
export interface AiAnswerDto {
  readonly interactionId: Uuid;
  readonly question: string;
  readonly answer: string;
  readonly refused: boolean;
  readonly refusalReason: string | null;
  readonly intent: string;
  readonly scope: string;
  readonly referenceDate: string;
  readonly missingDataNoted: boolean;
  readonly citations: AiCitation[];
  readonly askedAt: string;
  /** Null for answers saved before grounding was recorded. */
  readonly grounding: AiGrounding | null;
}

export interface AskBody {
  readonly question: string;
}
