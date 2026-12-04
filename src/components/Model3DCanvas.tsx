import React from 'react';
import type { SceneLocation } from '../types/simulation';
import { Building3DModel } from './Building3DModel';

interface Model3DCanvasProps {
  modelPath: string;
  location: SceneLocation;
  highlightedZone?: SceneLocation | null;
  calmMode: boolean;
  onLoadFailed: () => void;
}

const ZONE_TO_MESH: Record<SceneLocation, string> = {
  north_wing_desks: 'Tower_Left_Main',
  utility_corridor: 'Central_Spine',
  central_lobby: 'Tower_Right_Front',
  stairwell_b: 'Tower_Right_Wing',
};

export const Model3DCanvas: React.FC<Model3DCanvasProps> = ({
  modelPath,
  location,
  highlightedZone,
  calmMode,
  onLoadFailed,
}) => {
  const activeZone = highlightedZone ?? location;
  const highlightedMeshName = ZONE_TO_MESH[activeZone];

  return (
    <Building3DModel
      modelPath={modelPath}
      highlightedMeshName={highlightedMeshName}
      highlightFloor7
      theme="dark"
      calmMode={calmMode}
      onLoadFailed={onLoadFailed}
    />
  );
};

export default Model3DCanvas;
