export const FLOOR_HEIGHT: number;
export const PARAPET_HEIGHT: number;
export const PARAPET_THICKNESS: number;

export interface BuildingSpace {
  id: string;
  name: string;
  category: string;
  department: string;
  wing: string;
  floor: number;
  center: [number, number, number];
  size: [number, number, number];
  bounds: [number, number, number, number, number, number];
  occupants: number;
  pressurized?: boolean;
}

export interface BuildingLiftDef {
  id: string;
  name: string;
  wing: string;
  x: number;
  z: number;
  width: number;
  depth: number;
  height: number;
  minFloor: number;
  maxFloor: number;
  startFloor: number;
}

export interface BuildingData {
  groups: Map<
    string,
    {
      name: string;
      positions: number[];
      normals: number[];
      indices: number[];
    }
  >;
  lines: {
    primary: number[];
    slabs: number[];
    windows: number[];
    rooftop: number[];
    interior: number[];
    stairwells: number[];
    lifts: number[];
  };
  spaces: BuildingSpace[];
  lifts: BuildingLiftDef[];
}

export function createBuildingData(): BuildingData;
