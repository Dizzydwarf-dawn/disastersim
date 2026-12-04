import { create } from 'zustand';
import type { AccessibilityPreferences, SessionSummary, SimulationState } from '../types/simulation';
import { OFFICE_SCENARIO } from '../scenarios/officeScenario';
import {
  ACCESSIBILITY_STORAGE_KEY,
  SESSION_HISTORY_STORAGE_KEY,
  applyDecisionOption,
  createInitialSimulationState,
  finalizeSimulationState,
  handleSilenceInteraction,
  handleSilenceTimeout,
  startSimulationState,
} from '../engine/simulationEngine';
import { simulationTimerManager } from '../engine/timerManager';

function loadSessionHistory(): SessionSummary[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(SESSION_HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveSessionHistory(history: SessionSummary[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SESSION_HISTORY_STORAGE_KEY, JSON.stringify(history));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

function loadAccessibilityPreferences(): AccessibilityPreferences {
  const systemReduced =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (typeof window === 'undefined') {
    return { calmMode: false, prefersReducedMotion: systemReduced };
  }

  try {
    const raw = window.localStorage.getItem(ACCESSIBILITY_STORAGE_KEY);
    if (!raw) {
      return { calmMode: systemReduced, prefersReducedMotion: systemReduced };
    }
    const parsed = JSON.parse(raw) as Partial<AccessibilityPreferences>;
    return {
      calmMode: typeof parsed.calmMode === 'boolean' ? parsed.calmMode : systemReduced,
      prefersReducedMotion: systemReduced,
    };
  } catch {
    return { calmMode: systemReduced, prefersReducedMotion: systemReduced };
  }
}

function saveAccessibilityPreferences(prefs: AccessibilityPreferences): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(ACCESSIBILITY_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage errors
  }
}

interface SimulationStore extends SimulationState {
  startSimulation: () => void;
  replaySimulation: () => void;
  exitToLanding: () => void;
  toggleCalmMode: () => void;
  setPrefersReducedMotion: (prefers: boolean) => void;
  toggle3DModel: () => void;
  inspectObject: (objectId: string) => void;
  selectDecision: (optionId: string) => void;
  tickTimers: (deltaSeconds: number, nowMs: number) => void;
  clearHistory: () => void;
}

const initialAccessibility = loadAccessibilityPreferences();
const initialHistory = loadSessionHistory();

export const useSimulationStore = create<SimulationStore>((set, get) => ({
  ...createInitialSimulationState(OFFICE_SCENARIO, initialAccessibility, initialHistory),

  startSimulation: () => {
    simulationTimerManager.stop();
    const now = Date.now();
    set((state) => startSimulationState(state, OFFICE_SCENARIO, now));
  },

  replaySimulation: () => {
    simulationTimerManager.stop();
    const now = Date.now();
    set((state) => {
      const fresh = createInitialSimulationState(
        OFFICE_SCENARIO,
        state.accessibility,
        state.sessionHistory,
      );
      return startSimulationState({ ...fresh, enable3DModel: state.enable3DModel }, OFFICE_SCENARIO, now);
    });
  },

  exitToLanding: () => {
    simulationTimerManager.stop();
    set((state) => ({
      ...createInitialSimulationState(
        OFFICE_SCENARIO,
        state.accessibility,
        state.sessionHistory,
      ),
      enable3DModel: state.enable3DModel,
      view: 'landing',
    }));
  },

  toggleCalmMode: () => {
    set((state) => {
      const nextAccessibility: AccessibilityPreferences = {
        ...state.accessibility,
        calmMode: !state.accessibility.calmMode,
      };
      saveAccessibilityPreferences(nextAccessibility);
      return { accessibility: nextAccessibility };
    });
  },

  setPrefersReducedMotion: (prefers: boolean) => {
    set((state) => ({
      accessibility: {
        ...state.accessibility,
        prefersReducedMotion: prefers,
        calmMode: prefers ? true : state.accessibility.calmMode,
      },
    }));
  },

  toggle3DModel: () => {
    set((state) => ({ enable3DModel: !state.enable3DModel }));
  },

  inspectObject: (objectId: string) => {
    const now = Date.now();
    const state = get();
    if (state.completionStatus !== 'running') return;

    if (state.silenceActive && state.phase === 'SILENCE') {
      set((curr) => handleSilenceInteraction(curr, OFFICE_SCENARIO, objectId, now));
      return;
    }

    set((curr) => ({
      selectedObjectId: objectId,
      inspectedObjectIds: curr.inspectedObjectIds.includes(objectId)
        ? curr.inspectedObjectIds
        : [...curr.inspectedObjectIds, objectId],
    }));
  },

  selectDecision: (optionId: string) => {
    const now = Date.now();
    set((state) => {
      const next = applyDecisionOption(state, OFFICE_SCENARIO, optionId, now, false);
      if (next.completionStatus === 'completed') {
        simulationTimerManager.stop();
        saveSessionHistory(next.sessionHistory);
      }
      return next;
    });
  },

  tickTimers: (deltaSeconds: number, nowMs: number) => {
    const state = get();
    if (state.completionStatus !== 'running' || state.view !== 'simulation') {
      return;
    }

    const nextElapsed = state.elapsedScenarioSeconds + deltaSeconds;
    const nextCountdown = Math.max(0, state.phaseCountdownSeconds - deltaSeconds);

    // Handle 15-second silence timeout
    if (state.silenceActive && state.phase === 'SILENCE' && nextCountdown <= 0) {
      set((curr) =>
        handleSilenceTimeout(
          {
            ...curr,
            elapsedScenarioSeconds: nextElapsed,
            phaseCountdownSeconds: 0,
          },
          OFFICE_SCENARIO,
          nowMs,
        ),
      );
      return;
    }

    // Handle scripted phase timeout if user runs out of time on a branching node
    if (!state.silenceActive && state.currentNodeId && nextCountdown <= 0) {
      const node = OFFICE_SCENARIO.nodes[state.currentNodeId];
      if (node && node.timeoutFallbackOptionId) {
        set((curr) => {
          const next = applyDecisionOption(
            {
              ...curr,
              elapsedScenarioSeconds: nextElapsed,
              phaseCountdownSeconds: 0,
            },
            OFFICE_SCENARIO,
            node.timeoutFallbackOptionId!,
            nowMs,
            true,
          );
          if (next.completionStatus === 'completed') {
            simulationTimerManager.stop();
            saveSessionHistory(next.sessionHistory);
          }
          return next;
        });
        return;
      }

      set((curr) => {
        const finalized = finalizeSimulationState(
          { ...curr, elapsedScenarioSeconds: nextElapsed, phaseCountdownSeconds: 0 },
          OFFICE_SCENARIO,
        );
        simulationTimerManager.stop();
        saveSessionHistory(finalized.sessionHistory);
        return finalized;
      });
      return;
    }

    set({
      elapsedScenarioSeconds: nextElapsed,
      phaseCountdownSeconds: nextCountdown,
    });
  },

  clearHistory: () => {
    saveSessionHistory([]);
    set({ sessionHistory: [] });
  },
}));
