import React, { Component, Suspense, lazy, useEffect, useState } from 'react';
import type {
  EnvironmentalConditions,
  InteractiveObject,
  SceneLocation,
  SimulationPhase,
} from '../types/simulation';
import { OfficeFloorSVG } from '../assets/illustrations/OfficeFloorSVG';

const LazyModel3DCanvas = lazy(() => import('./Model3DCanvas'));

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
  enable3DModel = false,
  modelPath = '/models/building.glb',
}) => {
  const [modelLoadFailed, setModelLoadFailed] = useState(false);

  useEffect(() => {
    if (enable3DModel) {
      setModelLoadFailed(false);
    }
  }, [enable3DModel, modelPath]);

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

  if (enable3DModel && !modelLoadFailed) {
    return (
      <div className="relative h-full w-full overflow-hidden rounded-[1.25rem] border border-[#e6e5e2] bg-[#0a0a0a]">
        <SceneErrorBoundary fallback={svgEnvironment}>
          <Suspense fallback={svgEnvironment}>
            <LazyModel3DCanvas
              modelPath={modelPath}
              location={location}
              highlightedZone={highlightedZone}
              calmMode={calmMode}
              onLoadFailed={() => setModelLoadFailed(true)}
            />
          </Suspense>
        </SceneErrorBoundary>
        <div className="pointer-events-none absolute left-4 top-4 rounded-full border border-white/15 bg-[#0a0a0a]/80 px-3 py-1 text-[10px] font-telemetry uppercase tracking-wider text-[#cf8047]">
          3D Architectural Wireframe · {location.replace(/_/g, ' ')}
        </div>
      </div>
    );
  }

  return (
    <div className="relative h-full w-full overflow-hidden rounded-[1.25rem] border border-[#e6e5e2] bg-[#0a0a0a]">
      {svgEnvironment}
    </div>
  );
};
