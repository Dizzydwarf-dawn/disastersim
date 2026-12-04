import type {
  ScenarioConfig,
  ScenarioNode,
  SessionSummary,
  SimulationState,
} from '../types/simulation';
import { evaluateDecisionSelection } from './decisionEngine';
import { buildIncidentAssessment } from './assessmentEngine';

export const SESSION_HISTORY_STORAGE_KEY = 'aftermath.sessionHistory.v1';
export const ACCESSIBILITY_STORAGE_KEY = 'aftermath.accessibility.v1';

export function createSessionId(): string {
  return `sim-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function createInitialSimulationState(
  scenario: ScenarioConfig,
  accessibility: SimulationState['accessibility'],
  sessionHistory: SessionSummary[],
): SimulationState {
  return {
    sessionId: createSessionId(),
    view: 'landing',
    scenarioId: scenario.id,
    phase: 'SILENCE',
    currentNodeId: null,
    currentLocation: scenario.initialLocation,
    conditions: { ...scenario.initialConditions },
    selectedObjectId: null,
    inspectedObjectIds: [],
    scriptedDangerLevel: 8,

    sessionStartTimeMs: null,
    nodeStartTimeMs: null,
    elapsedScenarioSeconds: 0,
    phaseCountdownSeconds: scenario.silenceDurationSeconds,
    silenceActive: false,
    initialResponseTimeSeconds: null,
    inactivityFailure: false,
    failureToInitiateAction: false,
    passiveResponseClassification: null,

    decisionHistory: [],
    dialogueHistory: [],
    pendingAssessmentEvents: [],
    behaviouralIndicators: {
      bystander_effect: 0,
      authority_bias: 0,
      normalcy_bias: 0,
      decision_paralysis: 0,
      social_conformity: 0,
      personal_responsibility: 0,
    },

    completionStatus: 'idle',
    assessment: null,
    sessionHistory,

    accessibility,
    enable3DModel: false,
  };
}

export function startSimulationState(
  state: SimulationState,
  scenario: ScenarioConfig,
  nowMs: number,
): SimulationState {
  return {
    ...createInitialSimulationState(scenario, state.accessibility, state.sessionHistory),
    view: 'simulation',
    phase: 'SILENCE',
    currentNodeId: null,
    currentLocation: scenario.initialLocation,
    conditions: { ...scenario.initialConditions },
    scriptedDangerLevel: 8,
    sessionStartTimeMs: nowMs,
    nodeStartTimeMs: nowMs,
    elapsedScenarioSeconds: 0,
    phaseCountdownSeconds: scenario.silenceDurationSeconds,
    silenceActive: true,
    completionStatus: 'running',
    enable3DModel: state.enable3DModel,
  };
}

export function enterNodeState(
  state: SimulationState,
  node: ScenarioNode,
  nowMs: number,
): SimulationState {
  const nextDialogueHistory = [...state.dialogueHistory];
  if (node.dialogue) {
    const alreadyLogged = nextDialogueHistory.some((d) => d.id === node.dialogue?.id);
    if (!alreadyLogged) {
      nextDialogueHistory.push({
        id: node.dialogue.id,
        phase: node.phase,
        elapsedScenarioSeconds: Math.round(state.elapsedScenarioSeconds * 10) / 10,
        speakerName: node.dialogue.speakerName,
        speakerTitle: node.dialogue.speakerTitle,
        role: node.dialogue.role,
        line: node.dialogue.line,
      });
    }
  }

  return {
    ...state,
    phase: node.phase,
    currentNodeId: node.id,
    currentLocation: node.location,
    conditions: { ...node.conditions },
    scriptedDangerLevel: node.scriptedDangerLevel,
    nodeStartTimeMs: nowMs,
    phaseCountdownSeconds: node.timeLimitSeconds,
    silenceActive: false,
    dialogueHistory: nextDialogueHistory,
  };
}

export function handleSilenceInteraction(
  state: SimulationState,
  scenario: ScenarioConfig,
  objectId: string,
  nowMs: number,
): SimulationState {
  if (!state.silenceActive || state.phase !== 'SILENCE') {
    return state;
  }

  const obj = scenario.interactiveObjects.find((item) => item.id === objectId);
  if (!obj) {
    return state;
  }

  const latency =
    state.sessionStartTimeMs !== null
      ? Math.max(0.1, Math.round(((nowMs - state.sessionStartTimeMs) / 1000) * 10) / 10)
      : Math.max(0.1, scenario.silenceDurationSeconds - state.phaseCountdownSeconds);

  const inspected = state.inspectedObjectIds.includes(objectId)
    ? state.inspectedObjectIds
    : [...state.inspectedObjectIds, objectId];

  const initialRecord = {
    decisionId: `dec-00-silence-${objectId}`,
    nodeId: 'SILENCE_WINDOW',
    phase: 'SILENCE' as const,
    timestampMs: nowMs,
    elapsedScenarioSeconds: latency,
    selectedOptionId: objectId,
    selectedOptionLabel: `Initiated check: ${obj.label}`,
    whatUserKnew:
      'Ambient workplace conditions with subtle electrical odor, faint luminaire flicker, and silent coworkers.',
    responseLatencySeconds: latency,
    behaviouralTheme: 'personal_responsibility' as const,
    isProactiveSafetyAction: true,
    isProtocolDeviation: false,
    authorityCompliance: false,
    timedOut: false,
    finalEducationalExplanation: `You acted within ${latency.toFixed(1)}s during the unprompted silence window (${obj.inspectionNote}). Early verification reduces pre-movement delay before alarms escalate.`,
    consequenceSummary:
      'Proactive inspection during the opening silence established early situational awareness prior to corridor smoke spread.',
    recommendedPrinciple:
      'Act on subtle environmental anomalies promptly rather than waiting for others or formal alarms to prompt movement.',
  };

  const pendingEvent = {
    id: `evt-${initialRecord.decisionId}`,
    sourceDecisionId: initialRecord.decisionId,
    theme: 'personal_responsibility' as const,
    severity: 'info' as const,
    headline: `Early Initiative (${latency.toFixed(1)}s) — ${obj.shortLabel}`,
    conditionalConsequence: initialRecord.consequenceSummary,
    resolvedPrinciple: initialRecord.recommendedPrinciple,
  };

  const nextNode = scenario.nodes[scenario.entryNodeAfterSilence];
  const updatedIndicators = {
    ...state.behaviouralIndicators,
    personal_responsibility: state.behaviouralIndicators.personal_responsibility + 1,
  };

  const baseState: SimulationState = {
    ...state,
    selectedObjectId: objectId,
    inspectedObjectIds: inspected,
    silenceActive: false,
    initialResponseTimeSeconds: latency,
    inactivityFailure: false,
    failureToInitiateAction: false,
    passiveResponseClassification: null,
    decisionHistory: [...state.decisionHistory, initialRecord],
    pendingAssessmentEvents: [...state.pendingAssessmentEvents, pendingEvent],
    behaviouralIndicators: updatedIndicators,
  };

  return nextNode ? enterNodeState(baseState, nextNode, nowMs) : baseState;
}

export function handleSilenceTimeout(
  state: SimulationState,
  scenario: ScenarioConfig,
  nowMs: number,
): SimulationState {
  if (!state.silenceActive || state.phase !== 'SILENCE') {
    return state;
  }

  const nextNode = scenario.nodes[scenario.entryNodeAfterInactivity];
  const timeoutRecord = {
    decisionId: 'dec-00-silence-timeout',
    nodeId: 'SILENCE_WINDOW',
    phase: 'SILENCE' as const,
    timestampMs: nowMs,
    elapsedScenarioSeconds: scenario.silenceDurationSeconds,
    selectedOptionId: 'no_action_15s',
    selectedOptionLabel: 'No action initiated during 15-second observation window',
    whatUserKnew:
      'Quiet workplace with subtle environmental anomalies (air sensor shift, luminaire flicker, silent coworkers) and available posted safety procedures.',
    responseLatencySeconds: scenario.silenceDurationSeconds,
    behaviouralTheme: 'decision_paralysis' as const,
    isProactiveSafetyAction: false,
    isProtocolDeviation: false,
    authorityCompliance: false,
    timedOut: true,
    finalEducationalExplanation:
      'Remaining inactive for the full fifteen-second silence reflects how ambiguity and surrounding inaction can delay initial protective steps. Recognizing subtle early cues is critical because real emergencies rarely announce themselves with immediate instructions.',
    consequenceSummary:
      'Delayed initial verification allowed unmonitored conditions in the North Wing utility riser to progress into visible corridor haze.',
    recommendedPrinciple:
      'Treat unexplained sensory anomalies (odor, haze, flicker) as triggers to verify safety information immediately.',
  };

  const pendingEvent = {
    id: `evt-${timeoutRecord.decisionId}`,
    sourceDecisionId: timeoutRecord.decisionId,
    theme: 'decision_paralysis' as const,
    severity: 'caution' as const,
    headline: '15.0s Silence Elapsed — Passive Response Classification',
    conditionalConsequence: timeoutRecord.consequenceSummary,
    missedOpportunity:
      'Did not inspect posted procedures, telemetry, stairwell access, or emergency intercom during the opening 15 seconds.',
    resolvedPrinciple: timeoutRecord.recommendedPrinciple,
  };

  const baseState: SimulationState = {
    ...state,
    silenceActive: false,
    initialResponseTimeSeconds: scenario.silenceDurationSeconds,
    inactivityFailure: true,
    failureToInitiateAction: true,
    passiveResponseClassification: 'Passive Response — Initial 15s Inaction',
    decisionHistory: [...state.decisionHistory, timeoutRecord],
    pendingAssessmentEvents: [...state.pendingAssessmentEvents, pendingEvent],
    behaviouralIndicators: {
      ...state.behaviouralIndicators,
      decision_paralysis: state.behaviouralIndicators.decision_paralysis + 1,
    },
  };

  return nextNode ? enterNodeState(baseState, nextNode, nowMs) : baseState;
}

export function applyDecisionOption(
  state: SimulationState,
  scenario: ScenarioConfig,
  optionId: string,
  nowMs: number,
  timedOut = false,
): SimulationState {
  if (!state.currentNodeId || state.completionStatus !== 'running') {
    return state;
  }

  const node = scenario.nodes[state.currentNodeId];
  if (!node) {
    return state;
  }

  const option = node.options.find((opt) => opt.id === optionId);
  if (!option) {
    return state;
  }

  const latency =
    state.nodeStartTimeMs !== null
      ? Math.max(0.1, (nowMs - state.nodeStartTimeMs) / 1000)
      : Math.max(0.1, node.timeLimitSeconds - state.phaseCountdownSeconds);

  const { record, pendingEvent } = evaluateDecisionSelection({
    node,
    option,
    elapsedScenarioSeconds: state.elapsedScenarioSeconds,
    responseLatencySeconds: latency,
    timedOut,
    timestampMs: nowMs,
    sequenceNumber: state.decisionHistory.length + 1,
  });

  const nextDecisionHistory = [...state.decisionHistory, record];
  const nextPendingEvents = [...state.pendingAssessmentEvents, pendingEvent];
  const nextIndicators = {
    ...state.behaviouralIndicators,
    [option.behaviouralTheme]: state.behaviouralIndicators[option.behaviouralTheme] + 1,
  };

  const updatedState: SimulationState = {
    ...state,
    decisionHistory: nextDecisionHistory,
    pendingAssessmentEvents: nextPendingEvents,
    behaviouralIndicators: nextIndicators,
  };

  if (!option.nextNodeId) {
    return finalizeSimulationState(updatedState, scenario);
  }

  const nextNode = scenario.nodes[option.nextNodeId];
  if (!nextNode) {
    return finalizeSimulationState(updatedState, scenario);
  }

  return enterNodeState(updatedState, nextNode, nowMs);
}

export function finalizeSimulationState(
  state: SimulationState,
  scenario: ScenarioConfig,
): SimulationState {
  const assessment = buildIncidentAssessment({
    scenario,
    decisionHistory: state.decisionHistory,
    pendingAssessmentEvents: state.pendingAssessmentEvents,
    inspectedObjectIds: state.inspectedObjectIds,
    inactivityFailure: state.inactivityFailure,
    failureToInitiateAction: state.failureToInitiateAction,
    passiveResponseClassification: state.passiveResponseClassification,
    initialResponseTimeSeconds: state.initialResponseTimeSeconds,
    totalElapsedSeconds: state.elapsedScenarioSeconds,
  });

  const summary: SessionSummary = {
    sessionId: state.sessionId,
    completedAtIso: new Date().toISOString(),
    scenarioId: scenario.id,
    outcomeStatus: assessment.outcomeStatus,
    outcomeTitle: assessment.outcomeTitle,
    attemptSuccessful: assessment.attemptSuccessful,
    inactivityFailure: assessment.inactivityFailure,
    initialResponseLatencySeconds: assessment.initialResponseLatencySeconds,
    totalElapsedSeconds: assessment.totalElapsedSeconds,
    decisionsCount: state.decisionHistory.length,
    proactiveActionsCount: state.decisionHistory.filter((d) => d.isProactiveSafetyAction).length,
    authorityBiasDetected: assessment.authorityBiasDetected,
    inspectedObjectsCount: state.inspectedObjectIds.length,
  };

  const dedupedHistory = [
    summary,
    ...state.sessionHistory.filter((item) => item.sessionId !== summary.sessionId),
  ].slice(0, 10);

  return {
    ...state,
    view: 'report',
    phase: 'COMPLETED',
    currentNodeId: null,
    silenceActive: false,
    completionStatus: 'completed',
    assessment,
    sessionHistory: dedupedHistory,
  };
}
