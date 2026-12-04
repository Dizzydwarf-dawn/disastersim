export type AppView = 'landing' | 'simulation' | 'report';

export type SimulationPhase =
  | 'SILENCE'
  | 'ANOMALY_DETECTION'
  | 'AUTHORITY_INTERVENTION'
  | 'CONVERGENCE'
  | 'EGRESS_THRESHOLD'
  | 'COMPLETED';

export type BehaviouralTheme =
  | 'bystander_effect'
  | 'authority_bias'
  | 'normalcy_bias'
  | 'decision_paralysis'
  | 'social_conformity'
  | 'personal_responsibility';

export type SceneLocation =
  | 'north_wing_desks'
  | 'utility_corridor'
  | 'central_lobby'
  | 'stairwell_b';

export type CharacterRole = 'authority' | 'colleague' | 'emergency_personnel';

export interface EnvironmentalConditions {
  smokeDensity: number; // 0 to 1
  visibility: number; // 0 to 1
  alarmState: 'silent' | 'intermittent' | 'active';
  lightingMode: 'normal' | 'flicker' | 'emergency_amber';
  airQualityWarning: boolean;
  elevatorLocked: boolean;
}

export interface InteractiveObject {
  id: string;
  label: string;
  shortLabel: string;
  location: SceneLocation;
  xPercent: number;
  yPercent: number;
  description: string;
  inspectionNote: string;
  telemetryTag: string;
  metricLabel: string;
  metricValue: string;
  availableInPhases: SimulationPhase[];
  isSafetyResource: boolean;
}

export interface DialogueTurn {
  id: string;
  speakerName: string;
  speakerTitle: string;
  role: CharacterRole;
  line: string;
  toneLabel: string;
  isFictionalDialogue: true;
}

export interface DecisionOption {
  id: string;
  label: string;
  description: string;
  focusLocation?: SceneLocation;
  behaviouralTheme: BehaviouralTheme;
  isProactiveSafetyAction: boolean;
  isProtocolDeviation: boolean;
  authorityCompliance: boolean;
  nextNodeId: string | null;
  consequenceSummary: string;
  educationalExplanation: string;
  recommendedPrinciple: string;
  missedOpportunityNote?: string;
}

export interface ScenarioNode {
  id: string;
  phase: SimulationPhase;
  phaseLabel: string;
  location: SceneLocation;
  locationLabel: string;
  timeLimitSeconds: number;
  scriptedDangerLevel: number; // 0 - 100, driven strictly by scenario progression
  conditions: EnvironmentalConditions;
  situationBrief: string;
  whatUserKnew: string;
  dialogue?: DialogueTurn;
  options: DecisionOption[];
  timeoutFallbackOptionId?: string;
}

export interface ScenarioConfig {
  id: string;
  title: string;
  buildingName: string;
  floorLabel: string;
  silenceDurationSeconds: number;
  initialLocation: SceneLocation;
  initialConditions: EnvironmentalConditions;
  interactiveObjects: InteractiveObject[];
  nodes: Record<string, ScenarioNode>;
  entryNodeAfterSilence: string;
  entryNodeAfterInactivity: string;
}

export interface DecisionRecord {
  decisionId: string;
  nodeId: string;
  phase: SimulationPhase;
  timestampMs: number;
  elapsedScenarioSeconds: number;
  selectedOptionId: string;
  selectedOptionLabel: string;
  whatUserKnew: string;
  responseLatencySeconds: number;
  behaviouralTheme: BehaviouralTheme;
  isProactiveSafetyAction: boolean;
  isProtocolDeviation: boolean;
  authorityCompliance: boolean;
  timedOut: boolean;
  finalEducationalExplanation: string;
  consequenceSummary: string;
  recommendedPrinciple: string;
}

export interface DialogueHistoryEntry {
  id: string;
  phase: SimulationPhase;
  elapsedScenarioSeconds: number;
  speakerName: string;
  speakerTitle: string;
  role: CharacterRole;
  line: string;
}

export interface PendingAssessmentEvent {
  id: string;
  sourceDecisionId: string;
  theme: BehaviouralTheme;
  severity: 'info' | 'caution' | 'critical';
  headline: string;
  conditionalConsequence: string;
  missedOpportunity?: string;
  resolvedPrinciple: string;
}

export interface ThemeAnalysis {
  theme: BehaviouralTheme;
  label: string;
  occurrences: number;
  proactiveCount: number;
  summary: string;
}

export type TrainingOutcomeStatus =
  | 'UNSUCCESSFUL_INACTIVITY'
  | 'UNSUCCESSFUL_PROTOCOL_DEVIATION'
  | 'COMPLETED_WITH_GAPS'
  | 'EFFECTIVE_RESPONSE';

export interface IncidentAssessment {
  outcomeStatus: TrainingOutcomeStatus;
  outcomeTitle: string;
  outcomeSummary: string;
  attemptSuccessful: boolean;
  inactivityFailure: boolean;
  failureToInitiateAction: boolean;
  passiveResponseClassification: string | null;
  initialResponseLatencySeconds: number | null;
  totalElapsedSeconds: number;
  authorityBiasDetected: boolean;
  authorityBiasExplanation: string;
  delayedDecisionAnalysis: string;
  themeAnalyses: ThemeAnalysis[];
  missedOpportunities: string[];
  recommendedPrinciples: string[];
  scientificDisclaimer: string;
}

export interface SessionSummary {
  sessionId: string;
  completedAtIso: string;
  scenarioId: string;
  outcomeStatus: TrainingOutcomeStatus;
  outcomeTitle: string;
  attemptSuccessful: boolean;
  inactivityFailure: boolean;
  initialResponseLatencySeconds: number | null;
  totalElapsedSeconds: number;
  decisionsCount: number;
  proactiveActionsCount: number;
  authorityBiasDetected: boolean;
  inspectedObjectsCount: number;
}

export interface AccessibilityPreferences {
  calmMode: boolean;
  prefersReducedMotion: boolean;
}

export interface SimulationState {
  sessionId: string;
  view: AppView;
  scenarioId: string;
  phase: SimulationPhase;
  currentNodeId: string | null;
  currentLocation: SceneLocation;
  conditions: EnvironmentalConditions;
  selectedObjectId: string | null;
  inspectedObjectIds: string[];
  scriptedDangerLevel: number;

  // Timing & Silence
  sessionStartTimeMs: number | null;
  nodeStartTimeMs: number | null;
  elapsedScenarioSeconds: number;
  phaseCountdownSeconds: number;
  silenceActive: boolean;
  initialResponseTimeSeconds: number | null;
  inactivityFailure: boolean;
  failureToInitiateAction: boolean;
  passiveResponseClassification: string | null;

  // Histories & Delayed Assessment
  decisionHistory: DecisionRecord[];
  dialogueHistory: DialogueHistoryEntry[];
  pendingAssessmentEvents: PendingAssessmentEvent[];
  behaviouralIndicators: Record<BehaviouralTheme, number>;

  // Completion & Report
  completionStatus: 'idle' | 'running' | 'completed';
  assessment: IncidentAssessment | null;
  sessionHistory: SessionSummary[];

  // Accessibility & 3D
  accessibility: AccessibilityPreferences;
  enable3DModel: boolean;
}
