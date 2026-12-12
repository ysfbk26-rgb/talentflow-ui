import type { Uuid } from '../../../core/api/api.models';

/** ai.service.AiAssistantService.Citation */
export interface AiCitation {
  readonly type: string;
  readonly id: string | null;
  readonly label: string | null;
  readonly value: string | null;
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
}

export interface AskBody {
  readonly question: string;
}
