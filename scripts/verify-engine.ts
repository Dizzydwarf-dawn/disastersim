import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { OFFICE_SCENARIO } from '../src/scenarios/officeScenario.ts';
import {
  applyDecisionOption,
  createInitialSimulationState,
  handleSilenceInteraction,
  handleSilenceTimeout,
  startSimulationState,
} from '../src/engine/simulationEngine.ts';
import { TimerManager } from '../src/engine/timerManager.ts';
import { useSimulationStore } from '../src/store/simulationStore.ts';
import App from '../src/App.tsx';
import { BuildingScene } from '../src/components/BuildingScene.tsx';
import { SimulationHUD } from '../src/components/SimulationHUD.tsx';
import { DialoguePanel } from '../src/components/DialoguePanel.tsx';
import { DecisionPanel } from '../src/components/DecisionPanel.tsx';
import { IncidentTimeline } from '../src/components/IncidentTimeline.tsx';
import { IncidentPathSVG } from '../src/assets/illustrations/IncidentPathSVG.tsx';

function runVerificationSuite(): void {
  const baseAccessibility = { calmMode: true, prefersReducedMotion: false };

  // 1. Test 15-second inactivity marks attempt unsuccessful while allowing full continuation
  {
    const initial = createInitialSimulationState(OFFICE_SCENARIO, baseAccessibility, []);
    let state = startSimulationState(initial, OFFICE_SCENARIO, 1000);
    assert.equal(state.phase, 'SILENCE');
    assert.equal(state.silenceActive, true);
    assert.equal(state.phaseCountdownSeconds, 15);

    state = handleSilenceTimeout(
      { ...state, elapsedScenarioSeconds: 15, phaseCountdownSeconds: 0 },
      OFFICE_SCENARIO,
      16000,
    );
    assert.equal(state.inactivityFailure, true);
    assert.equal(state.failureToInitiateAction, true);
    assert.equal(state.passiveResponseClassification, 'Passive Response — Initial 15s Inaction');
    assert.equal(state.currentNodeId, OFFICE_SCENARIO.entryNodeAfterInactivity);
    assert.equal(state.completionStatus, 'running');

    state = applyDecisionOption(
      { ...state, elapsedScenarioSeconds: 21 },
      OFFICE_SCENARIO,
      'opt-delayed-report-now',
      21000,
    );
    assert.equal(state.currentNodeId, 'node-authority-briefing');
    assert.equal(state.scriptedDangerLevel, 52);

    state = applyDecisionOption(
      { ...state, elapsedScenarioSeconds: 28 },
      OFFICE_SCENARIO,
      'opt-auth-consult-procedures',
      28000,
    );
    assert.equal(state.currentNodeId, 'node-convergence-lobby');
    assert.equal(state.scriptedDangerLevel, 76);

    state = applyDecisionOption(
      { ...state, elapsedScenarioSeconds: 34 },
      OFFICE_SCENARIO,
      'opt-conv-stairwell-direct',
      34000,
    );
    assert.equal(state.currentNodeId, 'node-egress-threshold');

    state = applyDecisionOption(
      { ...state, elapsedScenarioSeconds: 39 },
      OFFICE_SCENARIO,
      'opt-egress-close-door',
      39000,
    );
    assert.equal(state.completionStatus, 'completed');
    assert.equal(state.view, 'report');
    assert.ok(state.assessment);
    assert.equal(state.assessment.inactivityFailure, true);
    assert.equal(state.assessment.attemptSuccessful, false);
    assert.equal(state.assessment.outcomeStatus, 'UNSUCCESSFUL_INACTIVITY');
  }

  // 2. Test proactive response within 15s + authority bias resistance -> EFFECTIVE_RESPONSE
  {
    const initial = createInitialSimulationState(OFFICE_SCENARIO, baseAccessibility, []);
    let state = startSimulationState(initial, OFFICE_SCENARIO, 1000);
    state = handleSilenceInteraction(
      { ...state, elapsedScenarioSeconds: 4.5 },
      OFFICE_SCENARIO,
      'air-telemetry-panel',
      5500,
    );
    assert.equal(state.inactivityFailure, false);
    assert.equal(state.initialResponseTimeSeconds, 4.5);
    assert.equal(state.currentNodeId, OFFICE_SCENARIO.entryNodeAfterSilence);

    state = applyDecisionOption(
      { ...state, elapsedScenarioSeconds: 11 },
      OFFICE_SCENARIO,
      'opt-anomaly-report-verify',
      11000,
    );
    state = applyDecisionOption(
      { ...state, elapsedScenarioSeconds: 18 },
      OFFICE_SCENARIO,
      'opt-auth-escalate-dispatch',
      18000,
    );
    state = applyDecisionOption(
      { ...state, elapsedScenarioSeconds: 24 },
      OFFICE_SCENARIO,
      'opt-conv-stairwell-direct',
      24000,
    );
    state = applyDecisionOption(
      { ...state, elapsedScenarioSeconds: 30 },
      OFFICE_SCENARIO,
      'opt-egress-close-door',
      30000,
    );

    assert.equal(state.completionStatus, 'completed');
    assert.ok(state.assessment);
    assert.equal(state.assessment.attemptSuccessful, true);
    assert.equal(state.assessment.outcomeStatus, 'EFFECTIVE_RESPONSE');
    assert.equal(state.assessment.authorityBiasDetected, false);
    assert.equal(state.decisionHistory.length, 5);
  }

  // 3. Test scripted danger meter independence & authority bias + protocol deviation detection
  {
    const initial = createInitialSimulationState(OFFICE_SCENARIO, baseAccessibility, []);
    let state = startSimulationState(initial, OFFICE_SCENARIO, 1000);
    state = handleSilenceInteraction(
      { ...state, elapsedScenarioSeconds: 3.0 },
      OFFICE_SCENARIO,
      'safety-notice-board',
      4000,
    );
    state = applyDecisionOption(
      { ...state, elapsedScenarioSeconds: 10 },
      OFFICE_SCENARIO,
      'opt-anomaly-dismiss-hvac',
      10000,
    );
    assert.equal(
      state.scriptedDangerLevel,
      OFFICE_SCENARIO.nodes['node-authority-briefing'].scriptedDangerLevel,
    );

    state = applyDecisionOption(
      { ...state, elapsedScenarioSeconds: 16 },
      OFFICE_SCENARIO,
      'opt-auth-accept-stay',
      16000,
    );
    state = applyDecisionOption(
      { ...state, elapsedScenarioSeconds: 22 },
      OFFICE_SCENARIO,
      'opt-conv-follow-elevators',
      22000,
    );
    state = applyDecisionOption(
      { ...state, elapsedScenarioSeconds: 27 },
      OFFICE_SCENARIO,
      'opt-egress-prop-door',
      27000,
    );

    assert.equal(state.completionStatus, 'completed');
    assert.ok(state.assessment);
    assert.equal(state.assessment.authorityBiasDetected, true);
    assert.equal(state.assessment.outcomeStatus, 'UNSUCCESSFUL_PROTOCOL_DEVIATION');
    assert.equal(state.assessment.attemptSuccessful, false);
  }

  // 4. Test every single node option transitions to a valid node or completes cleanly
  {
    for (const node of Object.values(OFFICE_SCENARIO.nodes)) {
      assert.ok(node.options.length >= 2, `Node ${node.id} must have options`);
      for (const option of node.options) {
        if (option.nextNodeId !== null) {
          assert.ok(
            OFFICE_SCENARIO.nodes[option.nextNodeId],
            `Option ${option.id} references missing node ${option.nextNodeId}`,
          );
        }
      }
    }
  }

  // 5. Test TimerManager does not duplicate timers when start() is called twice
  {
    const manager = new TimerManager();
    let ticks = 0;
    manager.start(() => {
      ticks += 1;
    }, 50);
    manager.start(() => {
      ticks += 1;
    }, 50);
    assert.equal(manager.isRunning(), true);
    manager.stop();
    assert.equal(manager.isRunning(), false);
    assert.equal(ticks, 0);
  }

  // 6. Test Replay state reset preserves accessibility and sessionHistory while clearing run data
  {
    const initial = createInitialSimulationState(OFFICE_SCENARIO, baseAccessibility, []);
    let state = startSimulationState(initial, OFFICE_SCENARIO, 1000);
    state = handleSilenceTimeout(
      { ...state, elapsedScenarioSeconds: 15, phaseCountdownSeconds: 0 },
      OFFICE_SCENARIO,
      16000,
    );
    state = applyDecisionOption(
      { ...state, elapsedScenarioSeconds: 20 },
      OFFICE_SCENARIO,
      'opt-delayed-report-now',
      20000,
    );
    state = applyDecisionOption(
      { ...state, elapsedScenarioSeconds: 25 },
      OFFICE_SCENARIO,
      'opt-auth-consult-procedures',
      25000,
    );
    state = applyDecisionOption(
      { ...state, elapsedScenarioSeconds: 30 },
      OFFICE_SCENARIO,
      'opt-conv-stairwell-direct',
      30000,
    );
    state = applyDecisionOption(
      { ...state, elapsedScenarioSeconds: 35 },
      OFFICE_SCENARIO,
      'opt-egress-close-door',
      35000,
    );
    assert.equal(state.sessionHistory.length, 1);

    const replayedBase = createInitialSimulationState(
      OFFICE_SCENARIO,
      state.accessibility,
      state.sessionHistory,
    );
    const replayed = startSimulationState(replayedBase, OFFICE_SCENARIO, 50000);
    assert.equal(replayed.decisionHistory.length, 0);
    assert.equal(replayed.pendingAssessmentEvents.length, 0);
    assert.equal(replayed.inactivityFailure, false);
    assert.equal(replayed.assessment, null);
    assert.equal(replayed.accessibility.calmMode, true);
    assert.equal(replayed.sessionHistory.length, 1);
  }

  // 7. Test React rendering across Landing, Simulation UI components, and Incident Report visuals
  {
    const landingHtml = renderToStaticMarkup(React.createElement(App));
    assert.ok(landingHtml.includes('AFTERMATH'));
    assert.ok(landingHtml.includes('TRAINING SIMULATION'));
    assert.ok(landingHtml.includes('permission.'));

    const initial = createInitialSimulationState(OFFICE_SCENARIO, baseAccessibility, []);
    let simState = startSimulationState(initial, OFFICE_SCENARIO, 1000);

    const hudSilenceHtml = renderToStaticMarkup(
      React.createElement(SimulationHUD, {
        phaseLabel: '01 // INITIAL SILENCE',
        locationLabel: 'FL-07 · NORTH WING WORKSTATIONS',
        dangerLevel: simState.scriptedDangerLevel,
        countdownSeconds: simState.phaseCountdownSeconds,
        countdownTotalSeconds: OFFICE_SCENARIO.silenceDurationSeconds,
        countdownLabel: 'SILENCE WINDOW',
        calmMode: true,
        isSilencePhase: true,
        onToggleCalmMode: () => {},
        onExit: () => {},
      }),
    );
    assert.ok(hudSilenceHtml.includes('15.0s'));
    assert.ok(hudSilenceHtml.includes('TRAINING SIMULATION'));

    const sceneHtml = renderToStaticMarkup(
      React.createElement(BuildingScene, {
        location: simState.currentLocation,
        conditions: simState.conditions,
        selectedObjectId: simState.selectedObjectId,
        inspectedObjectIds: simState.inspectedObjectIds,
        scenarioState: {
          phase: simState.phase,
          elapsedSeconds: simState.elapsedScenarioSeconds,
          dangerLevel: simState.scriptedDangerLevel,
        },
        interactiveObjects: OFFICE_SCENARIO.interactiveObjects,
        onSelectObject: () => {},
        calmMode: true,
        enable3DModel: false,
      }),
    );
    assert.ok(sceneHtml.includes('RISER CLOSET 07-B'));
    assert.ok(sceneHtml.includes('STAIRWELL B'));

    simState = handleSilenceInteraction(simState, OFFICE_SCENARIO, 'safety-notice-board', 4000);
    simState = applyDecisionOption(simState, OFFICE_SCENARIO, 'opt-anomaly-report-verify', 10000);
    const authNode = OFFICE_SCENARIO.nodes[simState.currentNodeId!];
    const dialogueHtml = renderToStaticMarkup(
      React.createElement(DialoguePanel, { dialogue: authNode.dialogue! }),
    );
    assert.ok(dialogueHtml.includes('Arthur Vance'));
    assert.ok(dialogueHtml.includes('FICTIONAL CHARACTER DIALOGUE'));

    const decisionHtml = renderToStaticMarkup(
      React.createElement(DecisionPanel, {
        phase: simState.phase,
        situationBrief: authNode.situationBrief,
        options: authNode.options,
        interactiveObjects: OFFICE_SCENARIO.interactiveObjects,
        selectedObjectId: simState.selectedObjectId,
        inspectedObjectIds: simState.inspectedObjectIds,
        onSelectObject: () => {},
        onSelectDecision: () => {},
      }),
    );
    assert.ok(decisionHtml.includes('Independently verify posted emergency procedures'));

    simState = applyDecisionOption(simState, OFFICE_SCENARIO, 'opt-auth-consult-procedures', 16000);
    simState = applyDecisionOption(simState, OFFICE_SCENARIO, 'opt-conv-stairwell-direct', 22000);
    simState = applyDecisionOption(simState, OFFICE_SCENARIO, 'opt-egress-close-door', 27000);

    const timelineHtml = renderToStaticMarkup(
      React.createElement(IncidentTimeline, { decisions: simState.decisionHistory }),
    );
    assert.ok(timelineHtml.includes('WHAT YOU KNEW'));
    assert.ok(timelineHtml.includes('Personal Responsibility'));

    const pathHtml = renderToStaticMarkup(
      React.createElement(IncidentPathSVG, {
        decisions: simState.decisionHistory,
        inactivityFailure: simState.inactivityFailure,
      }),
    );
    assert.ok(pathHtml.includes('PROACTIVE ENTRY'));

    // Also verify Zustand store state transitions directly
    const store = useSimulationStore.getState();
    store.startSimulation();
    assert.equal(useSimulationStore.getState().view, 'simulation');
    store.inspectObject('air-telemetry-panel');
    assert.equal(useSimulationStore.getState().inactivityFailure, false);
    store.replaySimulation();
    assert.equal(useSimulationStore.getState().decisionHistory.length, 0);
    store.exitToLanding();
    assert.equal(useSimulationStore.getState().view, 'landing');
  }

  console.log('ALL AFTERMATH ENGINE & UI RENDER VERIFICATION CHECKS PASSED (7/7 SUITES).');
}

runVerificationSuite();
