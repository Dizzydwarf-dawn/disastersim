import type {
  BehaviouralTheme,
  DecisionOption,
  DecisionRecord,
  PendingAssessmentEvent,
  ScenarioNode,
} from '../types/simulation';

export const THEME_LABELS: Record<BehaviouralTheme, string> = {
  bystander_effect: 'Bystander Effect',
  authority_bias: 'Authority Bias',
  normalcy_bias: 'Normalcy Bias',
  decision_paralysis: 'Decision Paralysis',
  social_conformity: 'Social Conformity',
  personal_responsibility: 'Personal Responsibility',
};

export interface DecisionEvaluationResult {
  record: DecisionRecord;
  pendingEvent: PendingAssessmentEvent;
}

/**
 * Pure function that converts a user's selection into an internal decision record
 * and a pending delayed-assessment event without exposing immediate judgment.
 */
export function evaluateDecisionSelection(params: {
  node: ScenarioNode;
  option: DecisionOption;
  elapsedScenarioSeconds: number;
  responseLatencySeconds: number;
  timedOut: boolean;
  timestampMs: number;
  sequenceNumber: number;
}): DecisionEvaluationResult {
  const {
    node,
    option,
    elapsedScenarioSeconds,
    responseLatencySeconds,
    timedOut,
    timestampMs,
    sequenceNumber,
  } = params;

  const decisionId = `dec-${sequenceNumber.toString().padStart(2, '0')}-${option.id}`;
  const roundedLatency = Math.round(Math.max(0, responseLatencySeconds) * 10) / 10;
  const roundedElapsed = Math.round(Math.max(0, elapsedScenarioSeconds) * 10) / 10;

  const record: DecisionRecord = {
    decisionId,
    nodeId: node.id,
    phase: node.phase,
    timestampMs,
    elapsedScenarioSeconds: roundedElapsed,
    selectedOptionId: option.id,
    selectedOptionLabel: option.label,
    whatUserKnew: node.whatUserKnew,
    responseLatencySeconds: roundedLatency,
    behaviouralTheme: option.behaviouralTheme,
    isProactiveSafetyAction: option.isProactiveSafetyAction,
    isProtocolDeviation: option.isProtocolDeviation,
    authorityCompliance: option.authorityCompliance,
    timedOut,
    finalEducationalExplanation: option.educationalExplanation,
    consequenceSummary: option.consequenceSummary,
    recommendedPrinciple: option.recommendedPrinciple,
  };

  const severity: PendingAssessmentEvent['severity'] = option.isProtocolDeviation
    ? 'critical'
    : option.isProactiveSafetyAction
      ? 'info'
      : 'caution';

  const pendingEvent: PendingAssessmentEvent = {
    id: `evt-${decisionId}`,
    sourceDecisionId: decisionId,
    theme: option.behaviouralTheme,
    severity,
    headline: `${THEME_LABELS[option.behaviouralTheme]} — ${option.label}`,
    conditionalConsequence: option.consequenceSummary,
    missedOpportunity: option.missedOpportunityNote,
    resolvedPrinciple: option.recommendedPrinciple,
  };

  return { record, pendingEvent };
}
