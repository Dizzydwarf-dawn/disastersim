# AFTERMATH — Disaster Readiness Simulator

**Every second. Every decision. Every consequence.**

AFTERMATH is an entirely client-side interactive disaster-readiness training simulator built with React, TypeScript, Vite, Tailwind CSS, Framer Motion, Zustand, Lucide Icons, and React Three Fiber compatibility.

---

## Core Architecture

- **15-Second Observation Silence (`SILENCE`)**: Every run begins in an unprompted workplace environment with a subtle 15-second countdown, zero audio alerts, and zero tutorial popups. Proactive verification within 15s is logged; remaining inactive classifies the attempt as unsuccessful while still allowing the learner to complete the full training scenario.
- **Delayed-Consequence Decision Engine**: Choices never flash immediate right/wrong indicators. Instead, response latencies, behavioural themes (`bystander_effect`, `authority_bias`, `normalcy_bias`, `decision_paralysis`, `social_conformity`, `personal_responsibility`), and pending assessment events are recorded internally and reconstructed chronologically in the final **Incident Report**.
- **Scripted Condition Meter**: The environmental condition meter follows scripted scenario progression rather than leaking whether a selection was right or wrong.
- **Calm Mode & Accessibility**: Supports `prefers-reduced-motion`, full keyboard navigation, and a persistent **Calm Mode** toggle that disables decorative motion, particles, camera drift, and animated transitions while keeping core simulation timers active.
- **Local Session History**: Completed attempts are stored locally in `localStorage` (`aftermath.sessionHistory.v1`) for side-by-side comparison across replays.

---

## Running the Project

Ensure Node.js 20+ (tested on Node v24.14.0) is installed.

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Type-check and build production bundle
npm run build

# Run deterministic simulation engine verification suite
npm run test:engine
```

---

## Project Structure

```text
src/
  assets/illustrations/
    CharacterPortraitSVG.tsx
    LandingBuildingSVG.tsx
    OfficeFloorSVG.tsx
  components/
    BuildingScene.tsx
    CalmModeToggle.tsx
    Countdown.tsx
    DangerMeter.tsx
    DecisionPanel.tsx
    DialoguePanel.tsx
    IncidentTimeline.tsx
    SimulationHUD.tsx
  engine/
    assessmentEngine.ts
    decisionEngine.ts
    simulationEngine.ts
    timerManager.ts
  hooks/
    useCalmMode.ts
    useSimulationTimer.ts
  pages/
    IncidentReport.tsx
    Landing.tsx
    Simulation.tsx
  scenarios/
    officeScenario.ts
  store/
    simulationStore.ts
  styles/
    index.css
  types/
    simulation.ts
public/
  models/
    README.md
```

---

## Modifying or Adding Scenarios

Scenarios are defined declaratively in `src/scenarios/officeScenario.ts` using the `ScenarioConfig` interface (`src/types/simulation.ts`).

To add a new scenario or edit branching nodes:

1. Define a new `ScenarioConfig` object (or modify `OFFICE_SCENARIO`) with:
   - `silenceDurationSeconds` (default `15`)
   - `interactiveObjects` (hotspots available during the Silence and subsequent phases)
   - `nodes` dictionary mapping each `nodeId` to its `phase`, `location`, `timeLimitSeconds`, `scriptedDangerLevel`, `conditions`, optional `dialogue`, and `options` array (`nextNodeId: null` terminates into the Incident Report).
2. Pass your scenario config into `src/engine/simulationEngine.ts` / `src/store/simulationStore.ts` without modifying core assessment or timer logic.

---

## Integrating the External 3D Building Model

`src/components/BuildingScene.tsx` is strictly decoupled from simulation logic and accepts:

- `location`: active sector (`north_wing_desks`, `utility_corridor`, `central_lobby`, `stairwell_b`)
- `conditions`: `{ smokeDensity, visibility, alarmState, lightingMode, airQualityWarning, elevatorLocked }`
- `selectedObjectId` and `inspectedObjectIds`
- `scenarioState`: `{ phase, elapsedSeconds, dangerLevel }`
- `calmMode`: disables camera drift and scene rotation when enabled
- `enable3DModel` / `modelPath` (default `/models/building.glb`)

To integrate the externally developed 3D model:

1. Place the exported file at `public/models/building.glb`.
2. Toggle the renderer in the simulation footer (`Renderer: Architectural SVG` → `3D GLB`) or set `enable3DModel: true` in `src/engine/simulationEngine.ts` (`createInitialSimulationState`).
3. Customize lighting, camera presets per `location`, or mesh highlight handlers inside `LoadedGLBModel` in `src/components/BuildingScene.tsx`. If `building.glb` is missing or fails to load, `SceneErrorBoundary` and `GLTFLoader` error callbacks automatically fall back to the architectural SVG scene without breaking the application.
