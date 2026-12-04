import type { BuildingLiftDef, BuildingSpace } from './buildingGeometry';

export type DisasterMode = 'fire' | 'gas' | 'earthquake' | 'blackout';

export interface SpaceState {
  status: 'safe' | 'warning' | 'critical' | 'contained' | 'damaged';
  intensity: number;
  smokeOrGas: number;
  tempC: number;
  damage: number;
  sprinkler: boolean;
  sealed: boolean;
  evacuatedCount: number;
  occupantsRemaining: number;
  pressurePa: number;
}

export interface LiftState extends BuildingLiftDef {
  currentFloor: number;
  targetFloor: number;
  y: number;
  direction: number;
  doorTimer: number;
  status: string;
}

export interface DisasterSimState {
  mode: DisasterMode;
  running: boolean;
  speed: number;
  elapsed: number;
  disasterActive: boolean;
  originSpaceIndex: number;
  originMode: DisasterMode | null;
  alarmActive: boolean;
  sprinklersGlobal: boolean;
  hvacSealed: boolean;
  stairwellsPressurized: boolean;
  generatorsActive: boolean;
  utilitiesShutOff: boolean;
  quakeTime: number;
  quakeIntensity: number;
  quakeEpicenterIndex: number;
  eventLog: Array<{ t: number; text: string }>;
  spaceStates: SpaceState[];
  liftStates: LiftState[];
}

export interface DisasterStats {
  totalSpaces: number;
  critical: number;
  warning: number;
  damaged: number;
  contained: number;
  safe: number;
  totalOccupants: number;
  evacuated: number;
  maxTemp: number;
  maxHazard: number;
  stairBStatus: string;
}

export interface DisasterController {
  sim: DisasterSimState;
  triggerDisasterAtSpace: (spaceIndex: number, modeOverride?: DisasterMode | null) => void;
  toggleSprinklers: (forceState?: boolean | null) => void;
  toggleHvacSeal: (forceState?: boolean | null) => void;
  togglePressurizedStairwells: (forceState?: boolean | null) => void;
  applyModeMitigation: () => void;
  triggerEvacuation: () => void;
  reset: () => void;
  step: (rawDt: number) => void;
  getShakeOffset: () => { x: number; z: number };
  getStats: () => DisasterStats;
}

export function createDisasterSimulation(
  spaces: BuildingSpace[],
  liftDefs: BuildingLiftDef[],
): DisasterController;
