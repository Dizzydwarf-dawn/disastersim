/**
 * Procedural 3D Office Building Blueprint & Interactive Space Generator
 *
 * Shared geometry builder used by:
 *  - Node.js CLI exporter (scripts/generate-models.mjs) -> .OBJ and .GLB files
 *  - Interactive Three.js Blueprint Office & Disaster Simulator (index.html)
 *
 * Coordinate system (meters):
 *  - X: Building spine axis (-X = top-left wing, +X = bottom-right wing)
 *  - Y: Vertical elevation (0 = ground level)
 *  - Z: Depth axis (+Z = front facade, -Z = rear facade)
 */

export const FLOOR_HEIGHT = 3.0;
export const PARAPET_HEIGHT = 0.75;
export const PARAPET_THICKNESS = 0.35;

/**
 * Generates full 3D architectural mesh groups, clean wireframe edge layers,
 * interactive office spaces (cabins, conference halls, washrooms, central lobby,
 * central operating spine, pressurized stairwells), and elevator shaft definitions.
 */
export function createBuildingData() {
  const groups = new Map();
  const lines = {
    primary: [],    // Main exterior building volume & parapet outlines
    slabs: [],      // Floor slab lines & interior structural bays
    windows: [],    // Window frames on facades
    rooftop: [],    // Rooftop penthouses & mechanical boxes
    interior: [],   // Office desks, conference tables, washroom stalls, lobby & stair flights
    stairwells: [], // Pressurized stairwell enclosures & flight markers
    lifts: [],      // Elevator shaft guide rails & doors
  };

  const spaces = [];
  const lifts = [];

  function getGroup(name) {
    if (!groups.has(name)) {
      groups.set(name, {
        name,
        positions: [],
        normals: [],
        indices: [],
      });
    }
    return groups.get(name);
  }

  function addQuad(groupName, v0, v1, v2, v3, n) {
    const g = getGroup(groupName);
    const base = g.positions.length / 3;
    g.positions.push(...v0, ...v1, ...v2, ...v3);
    g.normals.push(...n, ...n, ...n, ...n);
    g.indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }

  function addLine(layer, a, b) {
    lines[layer].push(a[0], a[1], a[2], b[0], b[1], b[2]);
  }

  function addWireBox(layer, minX, minY, minZ, maxX, maxY, maxZ) {
    const p000 = [minX, minY, minZ];
    const p100 = [maxX, minY, minZ];
    const p110 = [maxX, maxY, minZ];
    const p010 = [minX, maxY, minZ];
    const p001 = [minX, minY, maxZ];
    const p101 = [maxX, minY, maxZ];
    const p111 = [maxX, maxY, maxZ];
    const p011 = [minX, maxY, maxZ];

    addLine(layer, p000, p100);
    addLine(layer, p100, p101);
    addLine(layer, p101, p001);
    addLine(layer, p001, p000);
    addLine(layer, p010, p110);
    addLine(layer, p110, p111);
    addLine(layer, p111, p011);
    addLine(layer, p011, p010);
    addLine(layer, p000, p010);
    addLine(layer, p100, p110);
    addLine(layer, p101, p111);
    addLine(layer, p001, p011);
  }

  function addBox(groupName, minX, minY, minZ, maxX, maxY, maxZ, edgeLayer = 'primary', emitEdges = true) {
    const p000 = [minX, minY, minZ];
    const p100 = [maxX, minY, minZ];
    const p110 = [maxX, maxY, minZ];
    const p010 = [minX, maxY, minZ];
    const p001 = [minX, minY, maxZ];
    const p101 = [maxX, minY, maxZ];
    const p111 = [maxX, maxY, maxZ];
    const p011 = [minX, maxY, maxZ];

    addQuad(groupName, p001, p101, p111, p011, [0, 0, 1]);
    addQuad(groupName, p100, p000, p010, p110, [0, 0, -1]);
    addQuad(groupName, p101, p100, p110, p111, [1, 0, 0]);
    addQuad(groupName, p000, p001, p011, p010, [-1, 0, 0]);
    addQuad(groupName, p011, p111, p110, p010, [0, 1, 0]);
    addQuad(groupName, p000, p100, p101, p001, [0, -1, 0]);

    if (emitEdges) {
      addWireBox(edgeLayer, minX, minY, minZ, maxX, maxY, maxZ);
    }
  }

  function addFloorGrid(minX, maxX, minZ, maxZ, floors, interiorDivisionsX = 1, interiorDivisionsZ = 1) {
    for (let f = 1; f < floors; f++) {
      const y = f * FLOOR_HEIGHT;
      addLine('slabs', [minX, y, minZ], [maxX, y, minZ]);
      addLine('slabs', [maxX, y, minZ], [maxX, y, maxZ]);
      addLine('slabs', [maxX, y, maxZ], [minX, y, maxZ]);
      addLine('slabs', [minX, y, maxZ], [minX, y, minZ]);

      for (let i = 1; i < interiorDivisionsX; i++) {
        const x = minX + ((maxX - minX) * i) / interiorDivisionsX;
        addLine('slabs', [x, y, minZ], [x, y, maxZ]);
        if (f === 1) {
          addLine('slabs', [x, 0, minZ], [x, floors * FLOOR_HEIGHT, minZ]);
          addLine('slabs', [x, 0, maxZ], [x, floors * FLOOR_HEIGHT, maxZ]);
        }
      }

      for (let j = 1; j < interiorDivisionsZ; j++) {
        const z = minZ + ((maxZ - minZ) * j) / interiorDivisionsZ;
        addLine('slabs', [minX, y, z], [maxX, y, z]);
        if (f === 1) {
          addLine('slabs', [minX, 0, z], [minX, floors * FLOOR_HEIGHT, z]);
          addLine('slabs', [maxX, 0, z], [maxX, floors * FLOOR_HEIGHT, z]);
        }
      }
    }

    for (let i = 1; i < interiorDivisionsX; i++) {
      const x = minX + ((maxX - minX) * i) / interiorDivisionsX;
      for (let j = 1; j < interiorDivisionsZ; j++) {
        const z = minZ + ((maxZ - minZ) * j) / interiorDivisionsZ;
        addLine('slabs', [x, 0, z], [x, floors * FLOOR_HEIGHT, z]);
      }
    }
  }

  function addParapet(groupName, minX, maxX, minZ, maxZ, roofY, height = PARAPET_HEIGHT, t = PARAPET_THICKNESS) {
    const topY = roofY + height;
    addBox(groupName, minX, roofY, maxZ - t, maxX, topY, maxZ, 'primary', true);
    addBox(groupName, minX, roofY, minZ, maxX, topY, minZ + t, 'primary', true);
    addBox(groupName, minX, roofY, minZ + t, minX + t, topY, maxZ - t, 'primary', true);
    addBox(groupName, maxX - t, roofY, minZ + t, maxX, topY, maxZ - t, 'primary', true);
  }

  function addRooftopBox(cx, cz, width, depth, baseY, height = 2.1) {
    const hw = width / 2;
    const hd = depth / 2;
    addBox('Rooftop_Structures', cx - hw, baseY, cz - hd, cx + hw, baseY + height, cz + hd, 'rooftop', true);
    addBox(
      'Rooftop_Structures',
      cx - hw - 0.12,
      baseY + height,
      cz - hd - 0.12,
      cx + hw + 0.12,
      baseY + height + 0.2,
      cz + hd + 0.12,
      'rooftop',
      true
    );
  }

  function addWindowRect(face, coord, uCenter, yCenter, w, h, depth = 0.18) {
    const hw = w / 2;
    const hh = h / 2;
    const y0 = yCenter - hh;
    const y1 = yCenter + hh;

    if (face === 'front') {
      addBox('Window_Frames', uCenter - hw, y0, coord - depth * 0.2, uCenter + hw, y1, coord + depth, 'windows', true);
    } else if (face === 'back') {
      addBox('Window_Frames', uCenter - hw, y0, coord - depth, uCenter + hw, y1, coord + depth * 0.2, 'windows', true);
    } else if (face === 'left') {
      addBox('Window_Frames', coord - depth, y0, uCenter - hw, coord + depth * 0.2, y1, uCenter + hw, 'windows', true);
    } else if (face === 'right') {
      addBox('Window_Frames', coord - depth * 0.2, y0, uCenter - hw, coord + depth, y1, uCenter + hw, 'windows', true);
    }
  }

  function addWindowGrid(face, coord, uStart, uEnd, count, startFloor, endFloor, winW = 1.25, winH = 1.45, includeMullion = false) {
    const span = uEnd - uStart;
    for (let f = startFloor; f < endFloor; f++) {
      const yCenter = f * FLOOR_HEIGHT + FLOOR_HEIGHT * 0.54;
      for (let i = 0; i < count; i++) {
        const uCenter = uStart + ((i + 0.5) * span) / count;
        addWindowRect(face, coord, uCenter, yCenter, winW, winH);
        if (includeMullion) {
          const y0 = yCenter - winH / 2;
          const y1 = yCenter + winH / 2;
          if (face === 'front' || face === 'back') {
            const z = face === 'front' ? coord + 0.18 : coord - 0.18;
            addLine('windows', [uCenter, y0, z], [uCenter, y1, z]);
          } else {
            const x = face === 'right' ? coord + 0.18 : coord - 0.18;
            addLine('windows', [x, y0, uCenter], [x, y1, uCenter]);
          }
        }
      }
    }
  }

  // =========================================================================
  // 1. EXTERIOR ARCHITECTURAL MASSING (Exact Reference Silhouette)
  // =========================================================================
  const L1 = { minX: -32, maxX: -23, minZ: -6, maxZ: 7.5, floors: 10 };
  addBox('Tower_Left_Main', L1.minX, 0, L1.minZ, L1.maxX, L1.floors * FLOOR_HEIGHT, L1.maxZ, 'primary', true);
  addFloorGrid(L1.minX, L1.maxX, L1.minZ, L1.maxZ, L1.floors, 2, 3);
  addParapet('Tower_Left_Main', L1.minX, L1.maxX, L1.minZ, L1.maxZ, L1.floors * FLOOR_HEIGHT);
  addRooftopBox(-27.5, 1.5, 3.4, 3.4, L1.floors * FLOOR_HEIGHT, 2.2);
  addRooftopBox(-25.2, -3.5, 2.4, 2.4, L1.floors * FLOOR_HEIGHT, 1.6);
  addWindowGrid('left', L1.minX, L1.minZ + 1.0, L1.maxZ - 1.0, 3, 1, L1.floors, 1.35, 1.5, false);
  addWindowGrid('front', L1.maxZ, L1.minX + 0.8, L1.maxX - 0.8, 2, 1, L1.floors, 1.45, 1.5, false);
  addWindowGrid('back', L1.minZ, L1.minX + 0.8, L1.minX + 6.0, 1, 1, L1.floors, 1.3, 1.45, false);

  const L2 = { minX: -25, maxX: -15, minZ: -15.5, maxZ: -4.5, floors: 9 };
  addBox('Tower_Left_Rear', L2.minX, 0, L2.minZ, L2.maxX, L2.floors * FLOOR_HEIGHT, L2.maxZ, 'primary', true);
  addFloorGrid(L2.minX, L2.maxX, L2.minZ, L2.maxZ, L2.floors, 2, 2);
  addParapet('Tower_Left_Rear', L2.minX, L2.maxX, L2.minZ, L2.maxZ, L2.floors * FLOOR_HEIGHT);
  addRooftopBox(-20.0, -10.2, 3.2, 3.2, L2.floors * FLOOR_HEIGHT, 2.0);
  addWindowGrid('left', L2.minX, L2.minZ + 0.8, L1.minZ - 0.6, 2, 1, L2.floors, 1.3, 1.45, false);
  addWindowGrid('back', L2.minZ, L2.minX + 0.8, L2.maxX - 0.8, 2, 1, L2.floors, 1.35, 1.45, false);
  addWindowGrid('right', L2.maxX, L2.minZ + 0.8, -5.5, 2, 1, L2.floors, 1.3, 1.45, false);

  const SPINE = { minX: -23, maxX: 15, minZ: -5.2, maxZ: 4.8, floors: 7 };
  addBox('Central_Spine', SPINE.minX, 0, SPINE.minZ, SPINE.maxX, SPINE.floors * FLOOR_HEIGHT, SPINE.maxZ, 'primary', true);
  addFloorGrid(SPINE.minX, SPINE.maxX, SPINE.minZ, SPINE.maxZ, SPINE.floors, 10, 2);
  addParapet('Central_Spine', SPINE.minX, SPINE.maxX, SPINE.minZ, SPINE.maxZ, SPINE.floors * FLOOR_HEIGHT);

  const spineBays = [
    { minX: -23.0, maxX: -20.0, winCount: 1, winW: 1.25 },
    { minX: -13.0, maxX: -10.0, winCount: 1, winW: 1.25 },
    { minX: -3.0,  maxX: 0.0,   winCount: 1, winW: 1.25 },
    { minX: 7.0,   maxX: 10.0,  winCount: 1, winW: 1.25 },
  ];

  for (const bay of spineBays) {
    addBox('Central_Spine', bay.minX, 0, 4.8, bay.maxX, SPINE.floors * FLOOR_HEIGHT, 6.1, 'primary', true);
    addFloorGrid(bay.minX, bay.maxX, 4.8, 6.1, SPINE.floors, 1, 1);
    addParapet('Central_Spine', bay.minX, bay.maxX, 4.8, 6.1, SPINE.floors * FLOOR_HEIGHT);
    addWindowGrid('front', 6.1, bay.minX + 0.3, bay.maxX - 0.3, bay.winCount, 0, SPINE.floors, bay.winW, 1.45, false);
  }

  const recessedBays = [
    { minX: -20.0, maxX: -13.0 },
    { minX: -10.0, maxX: -3.0 },
    { minX: 0.0,   maxX: 7.0 },
    { minX: 10.0,  maxX: 15.0 },
  ];
  for (const rb of recessedBays) {
    addWindowGrid('front', SPINE.maxZ, rb.minX + 0.6, rb.maxX - 0.6, 2, 0, SPINE.floors, 2.1, 1.7, true);
  }

  addWindowGrid('back', SPINE.minZ, -14.5, 14.0, 7, 1, SPINE.floors, 1.8, 1.5, true);
  addRooftopBox(-16.5, -0.2, 2.6, 2.6, SPINE.floors * FLOOR_HEIGHT, 1.6);
  addRooftopBox(-6.5, -0.2, 2.6, 2.6, SPINE.floors * FLOOR_HEIGHT, 1.6);
  addRooftopBox(3.5, -0.2, 2.6, 2.6, SPINE.floors * FLOOR_HEIGHT, 1.6);
  addRooftopBox(12.2, -0.2, 2.4, 2.4, SPINE.floors * FLOOR_HEIGHT, 1.5);

  const R1 = { minX: 14.5, maxX: 23.5, minZ: 3.5, maxZ: 15.5, floors: 10 };
  addBox('Tower_Right_Front', R1.minX, 0, R1.minZ, R1.maxX, R1.floors * FLOOR_HEIGHT, R1.maxZ, 'primary', true);
  addFloorGrid(R1.minX, R1.maxX, R1.minZ, R1.maxZ, R1.floors, 2, 3);
  addParapet('Tower_Right_Front', R1.minX, R1.maxX, R1.minZ, R1.maxZ, R1.floors * FLOOR_HEIGHT);
  addRooftopBox(19.0, 9.5, 3.4, 3.4, R1.floors * FLOOR_HEIGHT, 2.2);
  addWindowGrid('front', R1.maxZ, R1.minX + 0.8, R1.maxX - 0.8, 2, 1, R1.floors, 1.5, 1.5, false);
  addWindowGrid('left', R1.minX, 6.2, R1.maxZ - 0.8, 2, 1, R1.floors, 1.4, 1.5, false);
  addWindowGrid('right', R1.maxX, 7.8, R1.maxZ - 0.8, 2, 1, R1.floors, 1.35, 1.5, false);

  const R2 = { minX: 20.5, maxX: 29.5, minZ: -5.5, maxZ: 7.5, floors: 9 };
  addBox('Tower_Right_Mid', R2.minX, 0, R2.minZ, R2.maxX, R2.floors * FLOOR_HEIGHT, R2.maxZ, 'primary', true);
  addFloorGrid(R2.minX, R2.maxX, R2.minZ, R2.maxZ, R2.floors, 2, 3);
  addParapet('Tower_Right_Mid', R2.minX, R2.maxX, R2.minZ, R2.maxZ, R2.floors * FLOOR_HEIGHT);
  addRooftopBox(25.0, 1.0, 3.2, 3.2, R2.floors * FLOOR_HEIGHT, 2.0);
  addWindowGrid('front', R2.maxZ, 23.8, R2.maxX - 0.6, 2, 1, R2.floors, 1.35, 1.5, false);
  addWindowGrid('back', R2.minZ, R2.minX + 0.8, R2.maxX - 0.8, 2, 1, R2.floors, 1.4, 1.5, false);
  addWindowGrid('right', R2.maxX, 2.5, R2.maxZ - 0.6, 1, 1, R2.floors, 1.3, 1.45, false);

  const R3 = { minX: 28.0, maxX: 34.0, minZ: -10.5, maxZ: 2.2, floors: 7 };
  addBox('Tower_Right_Wing', R3.minX, 0, R3.minZ, R3.maxX, R3.floors * FLOOR_HEIGHT, R3.maxZ, 'primary', true);
  addFloorGrid(R3.minX, R3.maxX, R3.minZ, R3.maxZ, R3.floors, 2, 2);
  addParapet('Tower_Right_Wing', R3.minX, R3.maxX, R3.minZ, R3.maxZ, R3.floors * FLOOR_HEIGHT);
  addWindowGrid('right', R3.maxX, R3.minZ + 0.8, R3.maxZ - 0.8, 3, 1, R3.floors, 1.35, 1.45, false);
  addWindowGrid('front', R3.maxZ, 29.7, R3.maxX - 0.6, 1, 1, R3.floors, 1.3, 1.45, false);
  addWindowGrid('back', R3.minZ, R3.minX + 0.8, R3.maxX - 0.8, 2, 1, R3.floors, 1.3, 1.45, false);

  const R_CONN = { minX: 14.5, maxX: 21.0, minZ: -5.2, maxZ: 4.0, floors: 7 };
  addFloorGrid(R_CONN.minX, R_CONN.maxX, R_CONN.minZ, R_CONN.maxZ, R_CONN.floors, 2, 2);

  // =========================================================================
  // 2. INTERIOR ARCHITECTURAL DETAIL HELPERS (Blueprint Furniture & Cores)
  // =========================================================================
  function addInteriorFurniture(category, minX, minY, minZ, maxX, maxZ) {
    const cx = (minX + maxX) / 2;
    const cz = (minZ + maxZ) / 2;
    const w = maxX - minX;
    const d = maxZ - minZ;

    if (category === 'Conference Hall') {
      // Conference table + perimeter chairs outline
      const tw = Math.min(w * 0.56, 4.8);
      const td = Math.min(d * 0.42, 2.0);
      addWireBox('interior', cx - tw / 2, minY + 0.05, cz - td / 2, cx + tw / 2, minY + 0.78, cz + td / 2);
    } else if (category === 'Cabin' || category === 'Executive Suite') {
      // Executive L-desk + partition frame
      const dw = Math.min(w * 0.45, 2.2);
      const dd = Math.min(d * 0.25, 1.0);
      addWireBox('interior', cx - dw / 2, minY + 0.05, cz - dd / 2, cx + dw / 2, minY + 0.76, cz + dd / 2);
      // Partition doorway notch
      addLine('interior', [minX + 0.2, minY, minZ + 0.2], [minX + 0.2, minY + 2.3, minZ + 0.2]);
    } else if (category === 'Workstation Bay' || category === 'Central Operating Spine') {
      // Dual desk rows
      const rowCount = Math.max(2, Math.floor(w / 3.2));
      for (let i = 0; i < rowCount; i++) {
        const dx = minX + ((i + 0.5) * w) / rowCount;
        addWireBox('interior', dx - 0.85, minY + 0.05, cz - 0.55, dx + 0.85, minY + 0.75, cz + 0.55);
      }
    } else if (category === 'Washroom') {
      // Restroom stalls + vanity counter
      const stalls = Math.max(2, Math.floor(w / 1.4));
      for (let s = 1; s < stalls; s++) {
        const sx = minX + (w * s) / stalls;
        addLine('interior', [sx, minY, minZ + 0.2], [sx, minY + 2.1, minZ + 0.2]);
        addLine('interior', [sx, minY, minZ + 0.2], [sx, minY, minZ + d * 0.55]);
        addLine('interior', [sx, minY + 2.1, minZ + 0.2], [sx, minY + 2.1, minZ + d * 0.55]);
      }
      addWireBox('interior', minX + 0.3, minY + 0.05, maxZ - 0.9, maxX - 0.3, minY + 0.85, maxZ - 0.2);
    } else if (category === 'Central Lobby') {
      // Grand reception desk + security turnstiles + atrium columns
      addWireBox('interior', cx - 3.6, minY + 0.05, cz - 1.2, cx + 3.6, minY + 1.15, cz + 0.2);
      for (let g = -3; g <= 3; g += 1.5) {
        addWireBox('interior', cx + g - 0.15, minY, maxZ - 2.2, cx + g + 0.15, minY + 1.0, maxZ - 1.2);
      }
    } else if (category === 'Server / Electrical') {
      // Server racks
      const racks = Math.max(2, Math.floor(w / 1.6));
      for (let r = 0; r < racks; r++) {
        const rx = minX + 0.5 + r * ((w - 1.0) / racks);
        addWireBox('interior', rx, minY + 0.05, cz - 0.6, rx + 0.8, minY + 2.2, cz + 0.6);
      }
    }
  }

  /**
   * Registers an interactive building space (room/cabin/hall/washroom/lobby/stairwell).
   */
  function addSpace({
    id,
    name,
    category,
    department,
    wing,
    floor,
    minX,
    maxX,
    minZ,
    maxZ,
    occupants = 4,
    pressurized = false,
    drawBoundary = true,
    drawFurniture = true,
  }) {
    const minY = (floor - 1) * FLOOR_HEIGHT + 0.12;
    const maxY = floor * FLOOR_HEIGHT - 0.12;

    if (drawBoundary) {
      addWireBox('interior', minX + 0.08, minY, minZ + 0.08, maxX - 0.08, maxY, maxZ - 0.08);
    }
    if (drawFurniture) {
      addInteriorFurniture(category, minX, minY, minZ, maxX, maxZ);
    }

    spaces.push({
      id,
      name,
      category,
      department,
      wing,
      floor,
      bounds: [minX, minY, minZ, maxX, maxY, maxZ],
      center: [(minX + maxX) / 2, (minY + maxY) / 2, (minZ + maxZ) / 2],
      size: [maxX - minX, maxY - minY, maxZ - minZ],
      occupants,
      pressurized,
      neighbors: { horizontal: [], upward: [], downward: [] },
    });
  }

  // =========================================================================
  // 3. OFFICE SPACES & DEPARTMENTS ACROSS ALL WINGS & FLOORS
  // =========================================================================

  // --- WING A: Executive & Finance Tower (L1, Floors 1..10) ---
  for (let f = 1; f <= L1.floors; f++) {
    const isTop = f >= 9;
    const dept = isTop ? 'Executive Leadership' : f >= 5 ? 'Finance & Audit' : 'Corporate Reception';

    // Front half (Z: 0.8..7.2) split into Cabin + Conference Hall
    addSpace({
      id: `A-${f}01`,
      name: isTop ? `CEO / Director Suite ${f}01` : f === 1 ? 'West Entrance Vestibule' : `Finance Cabin A-${f}01`,
      category: isTop ? 'Executive Suite' : f === 1 ? 'Central Lobby' : 'Cabin',
      department: dept,
      wing: 'Tower A (West)',
      floor: f,
      minX: -31.8, maxX: -27.5, minZ: 0.8, maxZ: 7.2,
      occupants: isTop ? 3 : 4,
    });
    addSpace({
      id: `A-${f}02`,
      name: isTop ? `Boardroom Hall A-${f}02` : `Conference Hall A-${f}02`,
      category: 'Conference Hall',
      department: dept,
      wing: 'Tower A (West)',
      floor: f,
      minX: -27.5, maxX: -23.2, minZ: 0.8, maxZ: 7.2,
      occupants: 12,
    });

    // Rear half (Z: -5.8..-0.2) -> Finance Workstations + Washroom A
    addSpace({
      id: `A-${f}03`,
      name: f === 1 ? 'West Security & Mail Room' : `Finance Desk Bay A-${f}03`,
      category: f === 1 ? 'Server / Electrical' : 'Workstation Bay',
      department: dept,
      wing: 'Tower A (West)',
      floor: f,
      minX: -31.8, maxX: -26.2, minZ: -5.8, maxZ: -0.2,
      occupants: 8,
    });
    addSpace({
      id: `A-${f}W`,
      name: `Washroom Core A-F${f}`,
      category: 'Washroom',
      department: 'Facilities',
      wing: 'Tower A (West)',
      floor: f,
      minX: -26.2, maxX: -23.2, minZ: -5.8, maxZ: -0.2,
      occupants: 2,
    });
  }

  // --- WING B: HR, Legal & IT Security Wing (L2, Floors 1..9) ---
  for (let f = 1; f <= L2.floors; f++) {
    const dept = f <= 2 ? 'IT Infrastructure & NOC' : f <= 5 ? 'Legal & Compliance' : 'Human Resources';
    addSpace({
      id: `B-${f}01`,
      name: f <= 2 ? `Data / Server Room B-${f}01` : `Legal / HR Cabin B-${f}01`,
      category: f <= 2 ? 'Server / Electrical' : 'Cabin',
      department: dept,
      wing: 'Tower B (North-West)',
      floor: f,
      minX: -24.8, maxX: -20.0, minZ: -15.2, maxZ: -5.5,
      occupants: f <= 2 ? 2 : 4,
    });
    addSpace({
      id: `B-${f}02`,
      name: f % 2 === 0 ? `Briefing Conference Hall B-${f}02` : `HR Operations Bay B-${f}02`,
      category: f % 2 === 0 ? 'Conference Hall' : 'Workstation Bay',
      department: dept,
      wing: 'Tower B (North-West)',
      floor: f,
      minX: -20.0, maxX: -15.2, minZ: -15.2, maxZ: -8.2,
      occupants: f % 2 === 0 ? 10 : 7,
    });
    addSpace({
      id: `B-${f}W`,
      name: `Washroom Core B-F${f}`,
      category: 'Washroom',
      department: 'Facilities',
      wing: 'Tower B (North-West)',
      floor: f,
      minX: -20.0, maxX: -15.2, minZ: -8.2, maxZ: -5.5,
      occupants: 2,
    });
  }

  // --- CENTRAL OPERATING SPINE & CENTRAL LOBBY (Floors 1..7) ---
  for (let f = 1; f <= SPINE.floors; f++) {
    if (f === 1) {
      // GROUND FLOOR: Grand Central Lobby, Security Command, Cafeteria, Spine West & East
      addSpace({
        id: 'LOBBY-MAIN',
        name: 'Central Lobby & Reception Atrium',
        category: 'Central Lobby',
        department: 'Building Reception & Security',
        wing: 'Central Spine',
        floor: 1,
        minX: -9.5, maxX: 6.5, minZ: -4.8, maxZ: 4.5,
        occupants: 28,
      });
      addSpace({
        id: 'SPINE-101',
        name: 'Fire Command & Security Control',
        category: 'Server / Electrical',
        department: 'Building Safety',
        wing: 'Central Spine',
        floor: 1,
        minX: -20.0, maxX: -13.0, minZ: -4.8, maxZ: 4.5,
        occupants: 4,
      });
      addSpace({
        id: 'SPINE-102',
        name: 'Ground Pantry & Staff Lounge',
        category: 'Conference Hall',
        department: 'Amenities',
        wing: 'Central Spine',
        floor: 1,
        minX: -13.0, maxX: -9.5, minZ: -4.8, maxZ: 4.5,
        occupants: 14,
      });
      addSpace({
        id: 'SPINE-103',
        name: 'Main Auditorium / Townhall',
        category: 'Conference Hall',
        department: 'Corporate Events',
        wing: 'Central Spine',
        floor: 1,
        minX: 6.5, maxX: 14.8, minZ: -4.8, maxZ: 4.5,
        occupants: 24,
      });
    } else {
      // FLOORS 2..7: Central Operating Spine Corridor + Cabins + Conference Halls + Washrooms
      const dept =
        f <= 3 ? 'Customer Operations' : f <= 5 ? 'Product & Engineering' : 'Strategy & Analytics';

      // Central Operating Spine Corridor running full length of middle wing (Z: -0.9..0.9)
      addSpace({
        id: `SPINE-F${f}`,
        name: `Central Operating Spine F${f}`,
        category: 'Central Operating Spine',
        department: 'Core Circulation & Ops',
        wing: 'Central Spine',
        floor: f,
        minX: -22.5, maxX: 14.5, minZ: -0.9, maxZ: 0.9,
        occupants: 8,
        drawFurniture: false,
      });

      // Front Bays (Z: 1.0..4.6) -> Alternating Cabins, Conference Halls, Workstations
      addSpace({
        id: `C-${f}01`,
        name: `Manager Cabin C-${f}01`,
        category: 'Cabin',
        department: dept,
        wing: 'Central Spine',
        floor: f,
        minX: -20.0, maxX: -13.2, minZ: 1.0, maxZ: 4.6,
        occupants: 3,
      });
      addSpace({
        id: `C-${f}02`,
        name: `Conference Hall C-${f}02`,
        category: 'Conference Hall',
        department: dept,
        wing: 'Central Spine',
        floor: f,
        minX: -9.8, maxX: -3.2, minZ: 1.0, maxZ: 4.6,
        occupants: 14,
      });
      addSpace({
        id: `C-${f}03`,
        name: `Operations Desk Bay C-${f}03`,
        category: 'Workstation Bay',
        department: dept,
        wing: 'Central Spine',
        floor: f,
        minX: 0.2, maxX: 6.8, minZ: 1.0, maxZ: 4.6,
        occupants: 10,
      });
      addSpace({
        id: `C-${f}04`,
        name: `Director Cabin C-${f}04`,
        category: 'Cabin',
        department: dept,
        wing: 'Central Spine',
        floor: f,
        minX: 10.2, maxX: 14.5, minZ: 1.0, maxZ: 4.6,
        occupants: 3,
      });

      // Rear Bays (Z: -4.9..-1.0) -> Workstations, Washrooms, Cabins, Electrical/Server
      addSpace({
        id: `C-${f}05`,
        name: `Department Bay C-${f}05`,
        category: 'Workstation Bay',
        department: dept,
        wing: 'Central Spine',
        floor: f,
        minX: -22.5, maxX: -13.2, minZ: -4.9, maxZ: -1.0,
        occupants: 10,
      });
      addSpace({
        id: `C-${f}W`,
        name: `Central Washrooms C-F${f}`,
        category: 'Washroom',
        department: 'Facilities',
        wing: 'Central Spine',
        floor: f,
        minX: -13.2, maxX: -7.5, minZ: -4.9, maxZ: -1.0,
        occupants: 3,
      });
      addSpace({
        id: `C-${f}06`,
        name: `Meeting Hall C-${f}06`,
        category: 'Conference Hall',
        department: dept,
        wing: 'Central Spine',
        floor: f,
        minX: -7.5, maxX: 3.0, minZ: -4.9, maxZ: -1.0,
        occupants: 12,
      });
      addSpace({
        id: `C-${f}07`,
        name: f % 2 === 0 ? `IDF Server Closet C-${f}07` : `Senior Cabin C-${f}07`,
        category: f % 2 === 0 ? 'Server / Electrical' : 'Cabin',
        department: f % 2 === 0 ? 'IT Infrastructure' : dept,
        wing: 'Central Spine',
        floor: f,
        minX: 3.0, maxX: 14.5, minZ: -4.9, maxZ: -1.0,
        occupants: f % 2 === 0 ? 1 : 4,
      });
    }
  }

  // --- WING D: Engineering & R&D Tower (R1, Floors 1..10) ---
  for (let f = 1; f <= R1.floors; f++) {
    const dept = f >= 8 ? 'R&D Innovation Labs' : 'Software & Hardware Eng';
    addSpace({
      id: `D-${f}01`,
      name: `R&D Conference Hall D-${f}01`,
      category: 'Conference Hall',
      department: dept,
      wing: 'Tower D (South-East)',
      floor: f,
      minX: 14.8, maxX: 23.2, minZ: 9.8, maxZ: 15.2,
      occupants: 12,
    });
    addSpace({
      id: `D-${f}02`,
      name: `Lead Engineer Cabin D-${f}02`,
      category: 'Cabin',
      department: dept,
      wing: 'Tower D (South-East)',
      floor: f,
      minX: 14.8, maxX: 19.2, minZ: 3.8, maxZ: 9.8,
      occupants: 4,
    });
    addSpace({
      id: `D-${f}W`,
      name: `Washroom Core D-F${f}`,
      category: 'Washroom',
      department: 'Facilities',
      wing: 'Tower D (South-East)',
      floor: f,
      minX: 19.2, maxX: 23.2, minZ: 3.8, maxZ: 7.0,
      occupants: 2,
    });
  }

  // --- WING E: Operations & Marketing Tower (R2, Floors 1..9) ---
  for (let f = 1; f <= R2.floors; f++) {
    const dept = f >= 6 ? 'Global Marketing' : 'Business Operations';
    addSpace({
      id: `E-${f}01`,
      name: `Ops Workstation Bay E-${f}01`,
      category: 'Workstation Bay',
      department: dept,
      wing: 'Tower E (East Mid)',
      floor: f,
      minX: 20.8, maxX: 29.2, minZ: -5.2, maxZ: 1.0,
      occupants: 9,
    });
    addSpace({
      id: `E-${f}02`,
      name: `Client Cabin E-${f}02`,
      category: 'Cabin',
      department: dept,
      wing: 'Tower E (East Mid)',
      floor: f,
      minX: 23.5, maxX: 29.2, minZ: 1.0, maxZ: 7.2,
      occupants: 4,
    });
  }

  // --- WING F: Support & Facilities Wing (R3, Floors 1..7) ---
  for (let f = 1; f <= R3.floors; f++) {
    const dept = f === 1 ? 'Building Plant & HVAC' : 'Admin & Training';
    addSpace({
      id: `F-${f}01`,
      name: f === 1 ? 'Main HVAC & Generator Plant' : `Training Conf. Hall F-${f}01`,
      category: f === 1 ? 'Server / Electrical' : 'Conference Hall',
      department: dept,
      wing: 'Wing F (Far East)',
      floor: f,
      minX: 28.5, maxX: 33.8, minZ: -10.2, maxZ: -3.5,
      occupants: f === 1 ? 2 : 10,
    });
    addSpace({
      id: `F-${f}W`,
      name: `Washroom Core F-F${f}`,
      category: 'Washroom',
      department: 'Facilities',
      wing: 'Wing F (Far East)',
      floor: f,
      minX: 29.5, maxX: 33.8, minZ: -3.5, maxZ: 2.0,
      occupants: 2,
    });
  }

  // =========================================================================
  // 4. PRESSURIZED STAIRWELLS (Stairwell A, Pressurized Stairwell B, C, D, Towers)
  // =========================================================================
  const stairwellDefs = [
    { id: 'STAIR-A', name: 'Pressurized Stairwell A', wing: 'Spine West', minX: -23.0, maxX: -20.0, minZ: 4.8, maxZ: 6.1, floors: 7 },
    { id: 'STAIR-B', name: 'Pressurized Stairwell B', wing: 'Spine Lobby Core', minX: -13.0, maxX: -10.0, minZ: 4.8, maxZ: 6.1, floors: 7 },
    { id: 'STAIR-C', name: 'Pressurized Stairwell C', wing: 'Spine Center', minX: -3.0, maxX: 0.0, minZ: 4.8, maxZ: 6.1, floors: 7 },
    { id: 'STAIR-D', name: 'Pressurized Stairwell D', wing: 'Spine East', minX: 7.0, maxX: 10.0, minZ: 4.8, maxZ: 6.1, floors: 7 },
    { id: 'STAIR-L1', name: 'West Tower Pressurized Stairwell', wing: 'Tower A', minX: -26.5, maxX: -24.0, minZ: 0.0, maxZ: 2.5, floors: 10 },
    { id: 'STAIR-R1', name: 'East Tower Pressurized Stairwell', wing: 'Tower D', minX: 19.8, maxX: 22.8, minZ: 7.2, maxZ: 9.6, floors: 10 },
  ];

  for (const sw of stairwellDefs) {
    // Draw zig-zag stair flight lines in blueprint wireframe
    for (let f = 1; f <= sw.floors; f++) {
      const y0 = (f - 1) * FLOOR_HEIGHT;
      const yMid = y0 + FLOOR_HEIGHT * 0.5;
      const y1 = f * FLOOR_HEIGHT;
      const cx = (sw.minX + sw.maxX) / 2;
      addLine('stairwells', [sw.minX + 0.3, y0, sw.minZ + 0.2], [cx, yMid, sw.maxZ - 0.2]);
      addLine('stairwells', [cx, yMid, sw.maxZ - 0.2], [sw.maxX - 0.3, y1, sw.minZ + 0.2]);

      addSpace({
        id: `${sw.id}-F${f}`,
        name: `${sw.name} (Floor ${f})`,
        category: 'Pressurized Stairwell',
        department: 'Emergency Egress Core',
        wing: sw.wing,
        floor: f,
        minX: sw.minX, maxX: sw.maxX, minZ: sw.minZ, maxZ: sw.maxZ,
        occupants: 0,
        pressurized: true,
        drawBoundary: false,
        drawFurniture: false,
      });
    }
  }

  // =========================================================================
  // 5. ANIMATED ELEVATOR SHAFTS & MOVING LIFTS
  // =========================================================================
  const liftDefs = [
    { id: 'LIFT-1', name: 'Lobby Express Lift 1', wing: 'Central Lobby Core', x: -5.4, z: -2.0, minFloor: 1, maxFloor: 7, startFloor: 1 },
    { id: 'LIFT-2', name: 'Lobby Express Lift 2', wing: 'Central Lobby Core', x: -3.2, z: -2.0, minFloor: 1, maxFloor: 7, startFloor: 4 },
    { id: 'LIFT-3', name: 'Spine Service Lift 3', wing: 'Central Spine East', x: 4.8,  z: -2.0, minFloor: 1, maxFloor: 7, startFloor: 6 },
    { id: 'LIFT-4', name: 'West Tower Lift 4',    wing: 'Tower A (West)',     x: -28.8, z: -1.8, minFloor: 1, maxFloor: 10, startFloor: 2 },
    { id: 'LIFT-5', name: 'West Tower Lift 5',    wing: 'Tower A (West)',     x: -26.8, z: -1.8, minFloor: 1, maxFloor: 10, startFloor: 8 },
    { id: 'LIFT-6', name: 'East R&D Tower Lift 6',wing: 'Tower D (East)',     x: 17.5, z: 6.2,  minFloor: 1, maxFloor: 10, startFloor: 5 },
  ];

  for (const l of liftDefs) {
    const hw = 0.82;
    const hd = 0.82;
    const topY = l.maxFloor * FLOOR_HEIGHT;
    // Shaft guide rails & vertical enclosure
    addWireBox('lifts', l.x - hw, 0, l.z - hd, l.x + hw, topY, l.z + hd);
    // Center guide rails
    addLine('lifts', [l.x - hw, 0, l.z], [l.x - hw, topY, l.z]);
    addLine('lifts', [l.x + hw, 0, l.z], [l.x + hw, topY, l.z]);

    lifts.push({
      id: l.id,
      name: l.name,
      wing: l.wing,
      x: l.x,
      z: l.z,
      width: hw * 1.85,
      depth: hd * 1.85,
      height: FLOOR_HEIGHT - 0.35,
      minFloor: l.minFloor,
      maxFloor: l.maxFloor,
      startFloor: l.startFloor,
    });
  }

  // =========================================================================
  // 6. COMPUTE 3D SPATIAL ADJACENCY GRAPH FOR DISASTER SPREAD
  // =========================================================================
  function xzDistance(a, b) {
    const dx = Math.max(0, Math.max(a[0] - b[3], b[0] - a[3]));
    const dz = Math.max(0, Math.max(a[2] - b[5], b[2] - a[5]));
    return Math.hypot(dx, dz);
  }

  function xzOverlap(a, b) {
    const ox = Math.min(a[3], b[3]) - Math.max(a[0], b[0]);
    const oz = Math.min(a[5], b[5]) - Math.max(a[2], b[2]);
    return ox > 0.2 && oz > 0.2;
  }

  for (let i = 0; i < spaces.length; i++) {
    const A = spaces[i];
    for (let j = i + 1; j < spaces.length; j++) {
      const B = spaces[j];
      const df = B.floor - A.floor;
      if (df === 0) {
        if (xzDistance(A.bounds, B.bounds) <= 1.3) {
          A.neighbors.horizontal.push(j);
          B.neighbors.horizontal.push(i);
        }
      } else if (df === 1 && xzOverlap(A.bounds, B.bounds)) {
        A.neighbors.upward.push(j);
        B.neighbors.downward.push(i);
      } else if (df === -1 && xzOverlap(A.bounds, B.bounds)) {
        B.neighbors.upward.push(i);
        A.neighbors.downward.push(j);
      }
    }
  }

  return { groups, lines, spaces, lifts };
}
