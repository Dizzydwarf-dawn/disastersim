import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Eye, Box, CheckCircle2, Radio } from 'lucide-react';
import { OFFICE_SCENARIO } from '../scenarios/officeScenario';
import type { SceneLocation } from '../types/simulation';
import { useSimulationStore } from '../store/simulationStore';
import { useCalmMode } from '../hooks/useCalmMode';
import { useSimulationTimer } from '../hooks/useSimulationTimer';
import { SimulationHUD } from '../components/SimulationHUD';
import { BuildingScene } from '../components/BuildingScene';
import { DialoguePanel } from '../components/DialoguePanel';
import { DecisionPanel } from '../components/DecisionPanel';

export const Simulation: React.FC = () => {
  useSimulationTimer();

  const { isMotionDisabled, toggleCalmMode } = useCalmMode();
  const phase = useSimulationStore((s) => s.phase);
  const currentNodeId = useSimulationStore((s) => s.currentNodeId);
  const currentLocation = useSimulationStore((s) => s.currentLocation);
  const conditions = useSimulationStore((s) => s.conditions);
  const selectedObjectId = useSimulationStore((s) => s.selectedObjectId);
  const inspectedObjectIds = useSimulationStore((s) => s.inspectedObjectIds);
  const scriptedDangerLevel = useSimulationStore((s) => s.scriptedDangerLevel);
  const elapsedScenarioSeconds = useSimulationStore((s) => s.elapsedScenarioSeconds);
  const phaseCountdownSeconds = useSimulationStore((s) => s.phaseCountdownSeconds);
  const enable3DModel = useSimulationStore((s) => s.enable3DModel);

  const inspectObject = useSimulationStore((s) => s.inspectObject);
  const selectDecision = useSimulationStore((s) => s.selectDecision);
  const exitToLanding = useSimulationStore((s) => s.exitToLanding);
  const toggle3DModel = useSimulationStore((s) => s.toggle3DModel);

  const [hoveredZone, setHoveredZone] = useState<SceneLocation | null>(null);

  const currentNode = currentNodeId ? OFFICE_SCENARIO.nodes[currentNodeId] : null;
  const isSilencePhase = phase === 'SILENCE';

  const phaseLabel = isSilencePhase
    ? '01 // INITIAL SILENCE'
    : (currentNode?.phaseLabel ?? '01 // ACTIVE');

  const locationLabel = isSilencePhase
    ? 'FL-07 · NORTH WING WORKSTATIONS'
    : (currentNode?.locationLabel ?? 'FL-07');

  const countdownTotal = isSilencePhase
    ? OFFICE_SCENARIO.silenceDurationSeconds
    : (currentNode?.timeLimitSeconds ?? 25);

  const countdownLabel = isSilencePhase ? 'SILENCE WINDOW' : 'DECISION WINDOW';

  const availableInstruments = OFFICE_SCENARIO.interactiveObjects.filter((obj) =>
    obj.availableInPhases.includes(phase),
  );

  return (
    <div className="relative flex min-h-screen flex-col bg-white text-[#111111] blueprint-grid lg:h-screen lg:overflow-hidden">
      {/* Top Simulation HUD */}
      <div className="relative z-10 shrink-0">
        <SimulationHUD
          phaseLabel={phaseLabel}
          locationLabel={locationLabel}
          dangerLevel={scriptedDangerLevel}
          conditions={conditions}
          countdownSeconds={phaseCountdownSeconds}
          countdownTotalSeconds={countdownTotal}
          countdownLabel={countdownLabel}
          calmMode={isMotionDisabled}
          isSilencePhase={isSilencePhase}
          onToggleCalmMode={toggleCalmMode}
          onExit={exitToLanding}
        />
      </div>

      {/* Main Workspace */}
      <main className="relative z-10 mx-auto grid w-full max-w-[1440px] flex-1 grid-cols-1 gap-4 p-4 lg:min-h-0 lg:grid-cols-12 lg:p-5">
        {/* Left/Center Architectural Environment Renderer */}
        <section
          aria-label="Simulated Building Environment"
          className="flex flex-col gap-2.5 lg:col-span-7 xl:col-span-8 lg:min-h-0"
        >
          <div className="flex-1 min-h-[340px] lg:min-h-0">
            <BuildingScene
              location={currentLocation}
              highlightedZone={hoveredZone}
              conditions={conditions}
              selectedObjectId={selectedObjectId}
              inspectedObjectIds={inspectedObjectIds}
              scenarioState={{
                phase,
                elapsedSeconds: elapsedScenarioSeconds,
                dangerLevel: scriptedDangerLevel,
              }}
              interactiveObjects={OFFICE_SCENARIO.interactiveObjects}
              onSelectObject={inspectObject}
              calmMode={isMotionDisabled}
              enable3DModel={enable3DModel}
            />
          </div>

          {/* Micro-Interactive Instrument Quick-Inspect Strip */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-[1.25rem] border border-[#e6e5e2] bg-[#f1f0ee] px-3.5 py-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 inline-flex items-center gap-1 text-[10px] font-telemetry uppercase tracking-wider text-[#111111]/60">
                <Radio className="h-3 w-3 text-[#b15f2c]" aria-hidden="true" />
                INSTRUMENTS:
              </span>
              {availableInstruments.map((obj) => {
                const isSelected = selectedObjectId === obj.id;
                const isInspected = inspectedObjectIds.includes(obj.id);
                return (
                  <button
                    key={obj.id}
                    type="button"
                    onMouseEnter={() => setHoveredZone(obj.location)}
                    onMouseLeave={() => setHoveredZone(null)}
                    onClick={() => inspectObject(obj.id)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[10px] font-telemetry uppercase tracking-wider cursor-pointer ${
                      isSelected
                        ? 'border-[#0a0a0a] bg-[#0a0a0a] text-white font-semibold'
                        : isInspected
                          ? 'border-[#b15f2c]/45 bg-white text-[#b15f2c]'
                          : 'border-[#e6e5e2] bg-white text-[#111111]/75 hover:border-[#111111]/30 hover:text-[#111111]'
                    }`}
                  >
                    {isInspected && <CheckCircle2 className="h-2.5 w-2.5" aria-hidden="true" />}
                    <span>{obj.shortLabel}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-3 text-[11px] font-telemetry text-[#111111]/65">
              <span>
                ELAPSED:{' '}
                <strong className="text-[#111111]">{elapsedScenarioSeconds.toFixed(1)}s</strong>
              </span>
              <button
                type="button"
                onClick={toggle3DModel}
                title="Switch between Live 3D Office Crisis Sim (3d_office) and 2D Floor 07 SVG Cutaway"
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[10px] uppercase tracking-wider cursor-pointer ${
                  enable3DModel
                    ? 'border-[#0a0a0a] bg-[#0a0a0a] text-[#cf8047] font-semibold'
                    : 'border-[#e6e5e2] bg-white text-[#111111]/75 hover:border-[#111111]/30 hover:text-[#111111]'
                }`}
              >
                <Box className="h-3 w-3" aria-hidden="true" />
                <span>{enable3DModel ? '3D Live Sim: ON' : '2D SVG Cutaway'}</span>
              </button>
            </div>
          </div>
        </section>

        {/* Right Interaction & Dialogue Dock */}
        <aside
          aria-label="Scenario Interaction Panel"
          className="flex flex-col gap-3 rounded-[1.25rem] border border-[#e6e5e2] bg-[#f1f0ee]/65 p-4 lg:col-span-5 xl:col-span-4 lg:min-h-0 lg:overflow-y-auto"
        >
          <AnimatePresence mode="wait">
            {currentNode?.dialogue ? (
              <motion.div
                key={currentNode.dialogue.id}
                initial={isMotionDisabled ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={isMotionDisabled ? undefined : { opacity: 0, y: -6 }}
                transition={
                  isMotionDisabled
                    ? { duration: 0 }
                    : { duration: 0.28, ease: [0.22, 1, 0.36, 1] }
                }
              >
                <DialoguePanel dialogue={currentNode.dialogue} calmMode={isMotionDisabled} />
              </motion.div>
            ) : (
              <motion.div
                key="silence-notice"
                initial={isMotionDisabled ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={isMotionDisabled ? undefined : { opacity: 0, y: -6 }}
                transition={
                  isMotionDisabled
                    ? { duration: 0 }
                    : { duration: 0.25, ease: [0.22, 1, 0.36, 1] }
                }
                className="rounded-[1.25rem] bg-[#0a0a0a] px-4 py-3 text-white"
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-[10px] font-telemetry uppercase tracking-[0.14em] text-[#cf8047]">
                    <Eye className="h-3 w-3" aria-hidden="true" />
                    SILENT OBSERVATION ACTIVE
                  </span>
                  <span className="font-telemetry text-[10px] text-white/55">AUDIO: MUTED</span>
                </div>
                <p className="mt-1 text-xs text-white/75">
                  No alarms or instructions have been issued. You are free to inspect the floor or
                  wait.
                </p>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="flex-1">
            <AnimatePresence mode="wait">
              <motion.div
                key={`${phase}-${currentNodeId ?? 'silence'}`}
                initial={isMotionDisabled ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={isMotionDisabled ? undefined : { opacity: 0, y: -6 }}
                transition={
                  isMotionDisabled
                    ? { duration: 0 }
                    : { duration: 0.26, ease: [0.22, 1, 0.36, 1] }
                }
                className="h-full"
              >
                <DecisionPanel
                  phase={phase}
                  situationBrief={currentNode?.situationBrief ?? ''}
                  options={currentNode?.options ?? []}
                  interactiveObjects={OFFICE_SCENARIO.interactiveObjects}
                  selectedObjectId={selectedObjectId}
                  inspectedObjectIds={inspectedObjectIds}
                  calmMode={isMotionDisabled}
                  onHoverZone={setHoveredZone}
                  onSelectObject={inspectObject}
                  onSelectDecision={selectDecision}
                />
              </motion.div>
            </AnimatePresence>
          </div>
        </aside>
      </main>
    </div>
  );
};
