import type {
  BehaviouralTheme,
  DecisionRecord,
  IncidentAssessment,
  PendingAssessmentEvent,
  ScenarioConfig,
  ThemeAnalysis,
  TrainingOutcomeStatus,
} from '../types/simulation';
import { THEME_LABELS } from './decisionEngine';

const ALL_THEMES: BehaviouralTheme[] = [
  'personal_responsibility',
  'authority_bias',
  'bystander_effect',
  'normalcy_bias',
  'social_conformity',
  'decision_paralysis',
];

const THEME_DESCRIPTIONS: Record<BehaviouralTheme, string> = {
  bystander_effect:
    'Relying on surrounding coworkers to initiate verification or reporting during ambiguous early cues.',
  authority_bias:
    'Deferring to unverified reassurance from a perceived authority figure over physical cues or posted procedures.',
  normalcy_bias:
    'Interpreting early anomalies as routine building activity and delaying protective action.',
  decision_paralysis:
    'Deferring action at a critical juncture while waiting for absolute certainty.',
  social_conformity:
    'Matching group movement or inaction even when it conflicts with posted emergency egress rules.',
  personal_responsibility:
    'Taking independent, verifiable safety action without waiting for social consensus or permission.',
};

/**
 * Generates the final delayed-consequence Incident Assessment after the scenario finishes.
 * Strictly honors the 15-second inactivity rule and avoids graphic or diagnostic claims.
 */
export function buildIncidentAssessment(params: {
  scenario: ScenarioConfig;
  decisionHistory: DecisionRecord[];
  pendingAssessmentEvents: PendingAssessmentEvent[];
  inspectedObjectIds: string[];
  inactivityFailure: boolean;
  failureToInitiateAction: boolean;
  passiveResponseClassification: string | null;
  initialResponseTimeSeconds: number | null;
  totalElapsedSeconds: number;
}): IncidentAssessment {
  const {
    scenario,
    decisionHistory,
    pendingAssessmentEvents,
    inspectedObjectIds,
    inactivityFailure,
    failureToInitiateAction,
    passiveResponseClassification,
    initialResponseTimeSeconds,
    totalElapsedSeconds,
  } = params;

  const counts = new Map<BehaviouralTheme, { total: number; proactive: number }>();
  for (const theme of ALL_THEMES) {
    counts.set(theme, { total: 0, proactive: 0 });
  }

  for (const decision of decisionHistory) {
    const entry = counts.get(decision.behaviouralTheme);
    if (entry) {
      entry.total += 1;
      if (decision.isProactiveSafetyAction) {
        entry.proactive += 1;
      }
    }
  }

  const themeAnalyses: ThemeAnalysis[] = ALL_THEMES.map((theme) => {
    const entry = counts.get(theme) ?? { total: 0, proactive: 0 };
    return {
      theme,
      label: THEME_LABELS[theme],
      occurrences: entry.total,
      proactiveCount: entry.proactive,
      summary: THEME_DESCRIPTIONS[theme],
    };
  });

  const authorityDecisions = decisionHistory.filter(
    (d) => d.behaviouralTheme === 'authority_bias' || d.authorityCompliance,
  );
  const authorityBiasDetected = authorityDecisions.some((d) => d.authorityCompliance);

  const authorityBiasExplanation = authorityBiasDetected
    ? 'During the corridor briefing, unverified reassurance from the Facilities Duty Manager was accepted over independent verification of posted procedures or hazard sensors. In actual incidents, confident reassurance without verified instrumentation can delay protective egress.'
    : 'When presented with calm, unverified reassurance from the Facilities Duty Manager, you chose independent verification or escalation rather than relying solely on verbal authority.';

  const protocolDeviations = decisionHistory.filter((d) => d.isProtocolDeviation);
  const proactiveCount = decisionHistory.filter((d) => d.isProactiveSafetyAction).length;
  const timedOutCount = decisionHistory.filter((d) => d.timedOut).length;

  let outcomeStatus: TrainingOutcomeStatus;
  let outcomeTitle: string;
  let outcomeSummary: string;
  let attemptSuccessful: boolean;

  if (inactivityFailure) {
    outcomeStatus = 'UNSUCCESSFUL_INACTIVITY';
    outcomeTitle = 'Unsuccessful Attempt — Fifteen-Second Initial Inaction';
    outcomeSummary =
      'No preventive, verification, or reporting action was initiated during the opening fifteen-second observation window. Although the scenario continued so you could practice subsequent choices, the initial fifteen-second silence criteria require proactive engagement before conditions escalate.';
    attemptSuccessful = false;
  } else if (protocolDeviations.length > 0) {
    outcomeStatus = 'UNSUCCESSFUL_PROTOCOL_DEVIATION';
    outcomeTitle = 'Unsuccessful Attempt — Critical Egress Protocol Deviation';
    outcomeSummary =
      'At least one decision introduced a recognized life-safety hazard (such as approaching elevators during smoke conditions or re-entering an unverified hazard zone). Review the chronological breakdown to see how social cues or normalcy bias influenced that step.';
    attemptSuccessful = false;
  } else if (authorityBiasDetected || timedOutCount > 0 || proactiveCount < decisionHistory.length) {
    outcomeStatus = 'COMPLETED_WITH_GAPS';
    outcomeTitle = 'Training Completed — Procedural & Hesitation Gaps Identified';
    outcomeSummary =
      'You avoided critical egress hazards, yet one or more intermediate choices relied on unverified authority, group hesitation, or delayed verification. Earlier independent action would shorten exposure time if smoke or alarm conditions escalated.';
    attemptSuccessful = true;
  } else {
    outcomeStatus = 'EFFECTIVE_RESPONSE';
    outcomeTitle = 'Successful Attempt — Proactive Verification & Timely Egress';
    outcomeSummary =
      'You initiated verification within the opening fifteen-second window, questioned unverified authority reassurance, and selected protected stairwell egress without following unsafe group habits.';
    attemptSuccessful = true;
  }

  // Gather missed opportunities
  const missedOpportunities: string[] = [];
  if (inactivityFailure) {
    missedOpportunities.push(
      'Opening 15s Silence: No safety notice, air-quality panel, stairwell door, or emergency call point was inspected before ambient cues escalated.',
    );
  }
  const uninspectedSafetyResources = scenario.interactiveObjects.filter(
    (obj) => obj.isSafetyResource && !inspectedObjectIds.includes(obj.id),
  );
  if (uninspectedSafetyResources.length > 0 && inspectedObjectIds.length === 0) {
    missedOpportunities.push(
      `Posted environmental safety resources (${uninspectedSafetyResources.map((o) => o.shortLabel).join(', ')}) were never consulted during the simulation.`,
    );
  }
  for (const evt of pendingAssessmentEvents) {
    if (evt.missedOpportunity) {
      missedOpportunities.push(evt.missedOpportunity);
    }
  }

  // Deduplicate recommended safety principles
  const principleSet = new Set<string>();
  for (const evt of pendingAssessmentEvents) {
    if (evt.resolvedPrinciple) {
      principleSet.add(evt.resolvedPrinciple);
    }
  }
  principleSet.add(
    'Treat unconfirmed smoke, electrical odor, or sensor anomalies as actionable safety cues rather than waiting for consensus.',
  );
  principleSet.add(
    'Never use elevators during suspected fire or smoke events; use designated, fire-rated stairwells and close fire doors behind you.',
  );
  principleSet.add(
    'Verify verbal reassurance against official alarm panels, posted floor plans, and emergency dispatch protocols.',
  );

  const avgLatency =
    decisionHistory.length > 0
      ? Math.round(
          (decisionHistory.reduce((acc, d) => acc + d.responseLatencySeconds, 0) /
            decisionHistory.length) *
            10,
        ) / 10
      : 15.0;

  const delayedDecisionAnalysis = inactivityFailure
    ? `Initial action lapsed past the 15.0s silence threshold, leaving subsequent choices (average response ${avgLatency}s) reactive rather than preventive. Conditional analysis indicates that earlier verification of the Floor 07 safety call point could have shortened pre-movement delay before smoke reached the central corridor.`
    : `Initial response occurred at ${initialResponseTimeSeconds?.toFixed(1) ?? '0.0'}s with an average decision latency of ${avgLatency}s across ${decisionHistory.length} recorded decision points. ${
        proactiveCount === decisionHistory.length
          ? 'Consistent proactive verification minimized cumulative pre-movement delay.'
          : 'Intermediate hesitation or deferral extended theoretical pre-movement exposure while conditions deteriorated.'
      }`;

  return {
    outcomeStatus,
    outcomeTitle,
    outcomeSummary,
    attemptSuccessful,
    inactivityFailure,
    failureToInitiateAction,
    passiveResponseClassification,
    initialResponseLatencySeconds: initialResponseTimeSeconds,
    totalElapsedSeconds: Math.round(totalElapsedSeconds * 10) / 10,
    authorityBiasDetected,
    authorityBiasExplanation,
    delayedDecisionAnalysis,
    themeAnalyses,
    missedOpportunities,
    recommendedPrinciples: Array.from(principleSet),
    scientificDisclaimer:
      'Training Notice: This fictional simulation evaluates specific in-scenario decisions and response timings for educational reflection. A single simulated run does not scientifically measure or diagnose real-world personality traits.',
  };
}
