import React, { Component, Suspense, lazy } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type {
  EnvironmentalConditions,
  InteractiveObject,
  SceneLocation,
  SimulationPhase,
} from '../types/simulation';
import { OfficeFloorSVG } from '../assets/illustrations/OfficeFloorSVG';

const LazyLiveCrisis3DCanvas = lazy(() => import('./LiveCrisis3DCanvas'));

export interface BuildingSceneProps {
  location: SceneLocation;
  highlightedZone?: SceneLocation | null;
  conditions: EnvironmentalConditions;
  selectedObjectId: string | null;
  inspectedObjectIds: string[];
  scenarioState: {
    phase: SimulationPhase;
    elapsedSeconds: number;
    dangerLevel: number;
  };
  interactiveObjects: InteractiveObject[];
  onSelectObject: (objectId: string) => void;
  calmMode: boolean;
  enable3DModel?: boolean;
  modelPath?: string;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

class SceneErrorBoundary extends Component<
  { children: React.ReactNode; fallback: React.ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

export const BuildingScene: React.FC<BuildingSceneProps> = ({
  location,
  highlightedZone = null,
  conditions,
  selectedObjectId,
  inspectedObjectIds,
  scenarioState,
  interactiveObjects,
  onSelectObject,
  calmMode,
  enable3DModel = true,
}) => {
  const svgEnvironment = (
    <OfficeFloorSVG
      location={location}
      highlightedZone={highlightedZone}
      conditions={conditions}
      selectedObjectId={selectedObjectId}
      inspectedObjectIds={inspectedObjectIds}
      phase={scenarioState.phase}
      interactiveObjects={interactiveObjects}
      onSelectObject={onSelectObject}
      calmMode={calmMode}
    />
  );

  return (
    <div
      className={`relative h-full w-full overflow-hidden rounded-[1.25rem] border border-[#e6e5e2] ${
        enable3DModel ? 'bg-[#084a96]' : 'bg-[#0a0a0a]'
      }`}
    >
      <AnimatePresence mode="wait">
        {enable3DModel ? (
          <motion.div
            key="scene-3d"
            initial={calmMode ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={calmMode ? undefined : { opacity: 0 }}
            transition={calmMode ? { duration: 0 } : { duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="h-full w-full"
          >
            <SceneErrorBoundary fallback={svgEnvironment}>
              <Suspense fallback={svgEnvironment}>
                <LazyLiveCrisis3DCanvas
                  phase={scenarioState.phase}
                  location={location}
                  highlightedZone={highlightedZone}
                  conditions={conditions}
                  calmMode={calmMode}
                  onSelectObject={onSelectObject}
                />
              </Suspense>
            </SceneErrorBoundary>
          </motion.div>
        ) : (
          <motion.div
            key="scene-2d"
            initial={calmMode ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={calmMode ? undefined : { opacity: 0 }}
            transition={calmMode ? { duration: 0 } : { duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="h-full w-full"
          >
            {svgEnvironment}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
