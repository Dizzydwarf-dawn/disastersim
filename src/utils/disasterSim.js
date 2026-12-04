import { FLOOR_HEIGHT } from './buildingGeometry.js';

export const DISASTER_MODES = {
  fire: {
    id: 'fire',
    label: 'Fire & Smoke Disaster',
    short: 'Fire',
    description: 'Thermal combustion & stack-effect smoke spreading upward through floors and shafts.',
    mitigationLabel: 'Activate Sprinklers',
  },
  gas: {
    id: 'gas',
    label: 'Toxic Gas / Chemical Leak',
    short: 'Gas Leak',
    description: 'Hazardous vapor plume spreading rapidly along the Central Operating Spine & HVAC ducts.',
    mitigationLabel: 'Purge & Seal HVAC',
  },
  earthquake: {
    id: 'earthquake',
    label: 'Earthquake / Seismic Shock',
    short: 'Earthquake',
    description: 'Structural lateral sway, localized damage radiating from epicenter, and utility fire risk.',
    mitigationLabel: 'Shut Off Utilities & Inspect',
  },
  blackout: {
    id: 'blackout',
    label: 'Power Blackout & UPS Overheat',
    short: 'Blackout',
    description: 'Grid loss across floors, elevator stall, emergency exit lighting, and server room overheating.',
    mitigationLabel: 'Engage Backup Generators',
  },
};

export function createDisasterSimulation(spaces, liftDefs) {
  const sim = {
    mode: 'fire',
    running: true,
    speed: 1,
    elapsed: 0,
    disasterActive: false,
    originSpaceIndex: -1,
    originMode: null,
    alarmActive: false,
    sprinklersGlobal: false,
    hvacSealed: false,
    stairwellsPressurized: true,
    generatorsActive: false,
    utilitiesShutOff: false,
    quakeTime: 0,
    quakeIntensity: 0,
    quakeEpicenterIndex: -1,
    debrisPieces: [],
    eventLog: [],
    spaceStates: [],
    liftStates: [],
  };

  function initStates() {
    sim.elapsed = 0;
    sim.disasterActive = false;
    sim.originSpaceIndex = -1;
    sim.originMode = null;
    sim.alarmActive = false;
    sim.sprinklersGlobal = false;
    sim.hvacSealed = false;
    sim.stairwellsPressurized = true;
    sim.generatorsActive = false;
    sim.utilitiesShutOff = false;
    sim.quakeTime = 0;
    sim.quakeIntensity = 0;
    sim.quakeEpicenterIndex = -1;
    sim.debrisPieces = [];
    sim.eventLog = [
      { t: 0, text: 'Building online: all systems normal, lifts operating, Pressurized Stairwell B standby.' },
    ];

    sim.spaceStates = spaces.map((sp) => ({
      status: 'safe',        // 'safe' | 'warning' | 'critical' | 'contained' | 'damaged'
      intensity: 0,          // 0..1 primary hazard intensity
      smokeOrGas: 0,         // 0..100 %
      tempC: 22,             // ambient 22°C
      damage: 0,             // 0..1 structural damage
      sprinkler: false,
      sealed: false,
      evacuatedCount: 0,
      occupantsRemaining: sp.occupants,
      pressurePa: sp.pressurized ? 50 : 0,
    }));

    sim.liftStates = liftDefs.map((ld, idx) => ({
      id: ld.id,
      name: ld.name,
      wing: ld.wing,
      x: ld.x,
      z: ld.z,
      width: ld.width,
      depth: ld.depth,
      height: ld.height,
      minFloor: ld.minFloor,
      maxFloor: ld.maxFloor,
      currentFloor: ld.startFloor,
      targetFloor: idx % 2 === 0 ? ld.maxFloor : ld.minFloor,
      y: (ld.startFloor - 1) * FLOOR_HEIGHT + 0.16,
      direction: idx % 2 === 0 ? 1 : -1,
      doorTimer: idx * 0.4,
      status: 'NORMAL', // 'NORMAL' | 'FIRE RECALL' | 'LOCKED AT LOBBY' | 'SEISMIC HALT' | 'BACKUP POWER'
    }));
  }

  initStates();

  function logEvent(text) {
    const last = sim.eventLog[0];
    if (last && last.text === text && sim.elapsed - last.t < 4) return;
    sim.eventLog.unshift({ t: sim.elapsed, text });
    if (sim.eventLog.length > 24) sim.eventLog.pop();
  }

  function spawnSeismicCollapseDebris(epicenterSpace) {
    const [ex, ey, ez] = epicenterSpace.center;
    // Spawn collapsing structural wall panels, slabs, & parapet chunks around the epicenter
    for (let k = 0; k < 34; k++) {
      const spreadX = (Math.random() - 0.5) * 18;
      const spreadY = Math.random() * 12 - 2;
      const spreadZ = (Math.random() - 0.5) * 14;
      const startY = Math.max(2.2, ey + spreadY);
      const isSlab = k % 3 === 0;
      sim.debrisPieces.push({
        x: ex + spreadX,
        y: startY,
        z: ez + spreadZ,
        vx: (Math.random() - 0.5) * 6.5,
        vy: 1.0 + Math.random() * 3.5,
        vz: (Math.random() - 0.5) * 6.5,
        rx: Math.random() * Math.PI,
        ry: Math.random() * Math.PI,
        rz: Math.random() * Math.PI,
        vrx: (Math.random() - 0.5) * 5.0,
        vry: (Math.random() - 0.5) * 5.0,
        vrz: (Math.random() - 0.5) * 5.0,
        sx: isSlab ? 2.4 + Math.random() * 2.2 : 0.9 + Math.random() * 1.4,
        sy: isSlab ? 0.45 : 1.1 + Math.random() * 1.4,
        sz: isSlab ? 1.8 + Math.random() * 1.8 : 0.6 + Math.random() * 1.2,
        landed: false,
      });
    }
  }

  function triggerDisasterAtSpace(spaceIndex, modeOverride = null) {
    if (spaceIndex < 0 || spaceIndex >= spaces.length) return;
    if (modeOverride && DISASTER_MODES[modeOverride]) {
      sim.mode = modeOverride;
    }

    const sp = spaces[spaceIndex];
    const st = sim.spaceStates[spaceIndex];
    if (sim.originSpaceIndex < 0) {
      sim.originSpaceIndex = spaceIndex;
      sim.originMode = sim.mode;
    }
    sim.disasterActive = true;
    sim.alarmActive = true;
    sim.running = true;

    if (sim.mode === 'fire') {
      st.status = 'critical';
      st.intensity = Math.max(st.intensity, 0.85);
      st.tempC = Math.max(st.tempC, 540);
      st.smokeOrGas = Math.max(st.smokeOrGas, 80);
      logEvent(`FIRE IGNITED in ${sp.name} (Floor ${sp.floor}). Lifts recalling to Central Lobby.`);
    } else if (sim.mode === 'gas') {
      st.status = 'critical';
      st.intensity = Math.max(st.intensity, 0.9);
      st.smokeOrGas = Math.max(st.smokeOrGas, 92);
      logEvent(`TOXIC GAS LEAK detected in ${sp.name} (Floor ${sp.floor}).`);
    } else if (sim.mode === 'earthquake') {
      sim.quakeTime = 16.0;
      sim.quakeIntensity = 1.0;
      sim.quakeEpicenterIndex = spaceIndex;
      st.status = 'damaged';
      st.damage = 0.95;
      st.intensity = 0.95;
      spawnSeismicCollapseDebris(sp);
      // Radiate immediate seismic shock around epicenter
      for (let i = 0; i < spaces.length; i++) {
        const other = spaces[i];
        const dist = Math.hypot(
          other.center[0] - sp.center[0],
          (other.center[1] - sp.center[1]) * 0.65,
          other.center[2] - sp.center[2]
        );
        if (dist < 18) {
          const shock = Math.max(0.15, 1 - dist / 18);
          const ost = sim.spaceStates[i];
          ost.damage = Math.max(ost.damage, shock * 0.85);
          ost.intensity = Math.max(ost.intensity, shock * 0.75);
          if (shock > 0.55) {
            ost.status = 'damaged';
          } else if (ost.status === 'safe') {
            ost.status = 'warning';
          }
          // Server/Electrical rooms may spark a secondary fire on strong shock
          if (other.category === 'Server / Electrical' && shock > 0.5 && !sim.utilitiesShutOff) {
            ost.status = 'critical';
            ost.tempC = 320;
            ost.smokeOrGas = 55;
            logEvent(`Electrical arc fire sparked in ${other.name} due to seismic shock!`);
          }
        }
      }
      logEvent(`EARTHQUAKE SHOCK centered near ${sp.name} (Floor ${sp.floor}). Lifts halted.`);
    } else if (sim.mode === 'blackout') {
      sim.generatorsActive = false;
      for (let i = 0; i < spaces.length; i++) {
        const other = spaces[i];
        const ost = sim.spaceStates[i];
        if (other.id === sp.id || other.category === 'Server / Electrical') {
          ost.status = 'critical';
          ost.intensity = 0.8;
          ost.tempC = Math.max(ost.tempC, 78);
        } else if (other.floor === sp.floor || other.category === 'Central Lobby' || other.category === 'Central Operating Spine') {
          ost.status = 'warning';
          ost.intensity = 0.45;
        }
      }
      logEvent(`GRID BLACKOUT triggered at ${sp.name} (Floor ${sp.floor}). UPS & cooling offline.`);
    }
  }

  function toggleSprinklers(forceState = null) {
    sim.sprinklersGlobal = forceState !== null ? forceState : !sim.sprinklersGlobal;
    for (let i = 0; i < spaces.length; i++) {
      sim.spaceStates[i].sprinkler = sim.sprinklersGlobal;
    }
    logEvent(
      sim.sprinklersGlobal
        ? 'Building-wide automatic fire sprinklers ACTIVATED.'
        : 'Sprinkler suppression deactivated.'
    );
  }

  function toggleHvacSeal(forceState = null) {
    sim.hvacSealed = forceState !== null ? forceState : !sim.hvacSealed;
    for (let i = 0; i < spaces.length; i++) {
      sim.spaceStates[i].sealed = sim.hvacSealed;
    }
    logEvent(
      sim.hvacSealed
        ? 'HVAC dampers SEALED & emergency exhaust purge active.'
        : 'HVAC isolation dampers reopened.'
    );
  }

  function togglePressurizedStairwells(forceState = null) {
    sim.stairwellsPressurized = forceState !== null ? forceState : !sim.stairwellsPressurized;
    for (let i = 0; i < spaces.length; i++) {
      if (spaces[i].pressurized) {
        sim.spaceStates[i].pressurePa = sim.stairwellsPressurized ? 52 : 0;
      }
    }
    logEvent(
      sim.stairwellsPressurized
        ? 'Pressurized Stairwell B & egress cores pressurized (+52 Pa positive airflow).'
        : 'WARNING: Stairwell pressurization fans turned OFF!'
    );
  }

  function applyModeMitigation() {
    if (sim.mode === 'fire') toggleSprinklers(true);
    else if (sim.mode === 'gas') toggleHvacSeal(true);
    else if (sim.mode === 'earthquake') {
      sim.utilitiesShutOff = true;
      sim.alarmActive = true;
      logEvent('Gas mains & high-voltage feeders SHUT OFF. Structural inspection underway.');
    } else if (sim.mode === 'blackout') {
      sim.generatorsActive = true;
      logEvent('Diesel backup generators ENGAGED — restoring lifts, cooling, and core power.');
    }
  }

  function triggerEvacuation() {
    sim.alarmActive = true;
    logEvent('BUILDING EVACUATION ORDERED via Pressurized Stairwells A/B/C/D to Central Lobby.');
  }

  function stepLifts(dt) {
    for (const lift of sim.liftStates) {
      const floorToY = (fl) => (fl - 1) * FLOOR_HEIGHT + 0.16;

      if (sim.disasterActive && (sim.mode === 'fire' || sim.mode === 'gas')) {
        // Emergency Fire Recall to Floor 1 (Central Lobby)
        if (lift.currentFloor > 1.02) {
          lift.status = 'FIRE RECALL';
          lift.targetFloor = 1;
          const speed = 2.6; // floors per second during express recall
          lift.currentFloor = Math.max(1, lift.currentFloor - speed * dt);
          lift.direction = -1;
        } else {
          lift.currentFloor = 1;
          lift.direction = 0;
          lift.status = 'LOCKED AT LOBBY';
        }
        lift.y = floorToY(lift.currentFloor);
        continue;
      }

      if (sim.disasterActive && sim.mode === 'earthquake') {
        lift.status = 'SEISMIC HALT';
        lift.direction = 0;
        continue;
      }

      if (sim.disasterActive && sim.mode === 'blackout' && !sim.generatorsActive) {
        lift.status = 'POWER OUTAGE';
        lift.direction = 0;
        continue;
      }

      // Normal smooth elevator operation (up and down!)
      lift.status = sim.generatorsActive ? 'BACKUP POWER' : 'NORMAL';
      if (lift.doorTimer > 0) {
        lift.doorTimer -= dt;
        continue;
      }

      const speedFloorsPerSec = 0.85;
      const diff = lift.targetFloor - lift.currentFloor;
      if (Math.abs(diff) < 0.04) {
        lift.currentFloor = lift.targetFloor;
        lift.doorTimer = 1.4 + Math.random() * 1.4;
        // Pick a new random floor different from current
        let next = lift.minFloor + Math.floor(Math.random() * (lift.maxFloor - lift.minFloor + 1));
        if (next === Math.round(lift.currentFloor)) {
          next = lift.currentFloor < lift.maxFloor ? lift.currentFloor + 1 : lift.minFloor;
        }
        lift.targetFloor = next;
        lift.direction = next > lift.currentFloor ? 1 : -1;
      } else {
        lift.direction = Math.sign(diff);
        lift.currentFloor += lift.direction * speedFloorsPerSec * dt;
      }
      lift.y = floorToY(lift.currentFloor);
    }
  }

  function step(rawDt) {
    const dt = Math.min(rawDt, 0.08) * sim.speed;
    if (!sim.running) return;

    sim.elapsed += dt;
    stepLifts(dt);

    // Decay seismic shaking
    if (sim.quakeTime > 0) {
      sim.quakeTime = Math.max(0, sim.quakeTime - dt);
      sim.quakeIntensity = Math.min(1, sim.quakeTime / 12);
    } else {
      sim.quakeIntensity = 0;
    }

    // Update falling structural debris pieces from Earthquake collapse
    for (const d of sim.debrisPieces) {
      if (d.landed) continue;
      d.vy -= 18.5 * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.z += d.vz * dt;
      d.rx += d.vrx * dt;
      d.ry += d.vry * dt;
      d.rz += d.vrz * dt;
      const floorY = d.sy * 0.45;
      if (d.y <= floorY) {
        d.y = floorY;
        if (Math.abs(d.vy) > 2.8) {
          d.vy = -d.vy * 0.28;
          d.vx *= 0.45;
          d.vz *= 0.45;
          d.vrx *= 0.4;
          d.vry *= 0.4;
          d.vrz *= 0.4;
        } else {
          d.vy = 0;
          d.vx = 0;
          d.vz = 0;
          d.landed = true;
        }
      }
    }

    // Evacuation progress when alarm is active
    if (sim.alarmActive) {
      for (let i = 0; i < spaces.length; i++) {
        const st = sim.spaceStates[i];
        if (st.occupantsRemaining > 0) {
          const evacChance = (spaces[i].floor <= 2 ? 0.55 : 0.28) * dt;
          if (Math.random() < evacChance) {
            const moved = Math.min(st.occupantsRemaining, Math.ceil(spaces[i].occupants * 0.25));
            st.occupantsRemaining -= moved;
            st.evacuatedCount += moved;
          }
        }
      }
    }

    if (!sim.disasterActive) return;

    // Snapshot intensities for clean synchronous propagation
    const prev = sim.spaceStates.map((s) => ({
      intensity: s.intensity,
      smokeOrGas: s.smokeOrGas,
      tempC: s.tempC,
      status: s.status,
    }));

    for (let i = 0; i < spaces.length; i++) {
      const sp = spaces[i];
      const st = sim.spaceStates[i];
      const p = prev[i];

      // Pressurized stairwells resist smoke and gas ingress when pressurized!
      const pressureShield = sp.pressurized && sim.stairwellsPressurized ? 0.06 : 1.0;

      if (sim.mode === 'fire' || (sim.mode === 'earthquake' && st.tempC > 80)) {
        // Active fire growth / suppression
        if (p.status === 'critical') {
          if (st.sprinkler) {
            st.intensity = Math.max(0.1, st.intensity - 0.16 * dt);
            st.tempC = Math.max(65, st.tempC - 75 * dt);
            st.smokeOrGas = Math.max(15, st.smokeOrGas - 14 * dt);
            if (st.intensity <= 0.18) st.status = 'contained';
          } else {
            st.intensity = Math.min(1.0, st.intensity + 0.05 * dt);
            st.tempC = Math.min(860, st.tempC + 28 * dt);
            st.smokeOrGas = Math.min(100, st.smokeOrGas + 9 * dt);
          }
        } else if (p.status === 'contained') {
          st.tempC = Math.max(28, st.tempC - 18 * dt);
          st.smokeOrGas = Math.max(0, st.smokeOrGas - 8 * dt);
        }

        // Propagate from neighbors (strong upward stack effect!)
        let incomingHeat = 0;
        let incomingSmoke = 0;
        for (const nIdx of sp.neighbors.downward) {
          // Neighbor is below -> rises strongly into this space
          incomingHeat += prev[nIdx].intensity * 0.55;
          incomingSmoke += prev[nIdx].smokeOrGas * 0.45;
        }
        for (const nIdx of sp.neighbors.horizontal) {
          const corridorBoost = spaces[nIdx].category === 'Central Operating Spine' ? 1.35 : 1.0;
          incomingHeat += prev[nIdx].intensity * 0.22 * corridorBoost;
          incomingSmoke += prev[nIdx].smokeOrGas * 0.28 * corridorBoost;
        }
        for (const nIdx of sp.neighbors.upward) {
          incomingHeat += prev[nIdx].intensity * 0.07;
          incomingSmoke += prev[nIdx].smokeOrGas * 0.08;
        }

        incomingHeat *= pressureShield;
        incomingSmoke *= pressureShield;

        if (incomingSmoke > 8 && st.status === 'safe') {
          st.status = 'warning';
          st.smokeOrGas = Math.min(100, st.smokeOrGas + incomingSmoke * 0.18 * dt);
        } else if (st.status === 'warning') {
          st.smokeOrGas = Math.min(100, st.smokeOrGas + incomingSmoke * 0.22 * dt);
        }

        if (incomingHeat > 0.22 && st.status !== 'critical' && st.status !== 'contained') {
          const rate = st.sprinkler ? 0.03 : 0.14;
          st.tempC = Math.min(820, st.tempC + incomingHeat * rate * 180 * dt);
          st.intensity = Math.min(1, st.intensity + incomingHeat * rate * dt);
          if (st.tempC >= 240 && !st.sprinkler) {
            st.status = 'critical';
            logEvent(`Fire spread to ${sp.name} (Floor ${sp.floor})!`);
          }
        }
      } else if (sim.mode === 'gas') {
        if (st.hvacSealed || sim.hvacSealed) {
          st.smokeOrGas = Math.max(0, st.smokeOrGas - 12 * dt);
          st.intensity = st.smokeOrGas / 100;
          if (st.smokeOrGas < 15 && st.status !== 'safe') st.status = 'contained';
        } else {
          // Rapid horizontal spread along Central Operating Spine & ducts
          let incomingGas = 0;
          for (const nIdx of sp.neighbors.horizontal) {
            const ductMult =
              sp.category === 'Central Operating Spine' || spaces[nIdx].category === 'Central Operating Spine'
                ? 1.9
                : 1.0;
            incomingGas += prev[nIdx].smokeOrGas * 0.35 * ductMult;
          }
          for (const nIdx of sp.neighbors.downward) incomingGas += prev[nIdx].smokeOrGas * 0.22;
          for (const nIdx of sp.neighbors.upward) incomingGas += prev[nIdx].smokeOrGas * 0.26;

          incomingGas *= pressureShield;
          if (incomingGas > 10) {
            st.smokeOrGas = Math.min(100, st.smokeOrGas + incomingGas * 0.18 * dt);
            st.intensity = st.smokeOrGas / 100;
            if (st.smokeOrGas >= 60 && st.status !== 'critical') {
              st.status = 'critical';
              logEvent(`Toxic gas concentration critical in ${sp.name} (F${sp.floor}).`);
            } else if (st.smokeOrGas >= 18 && st.status === 'safe') {
              st.status = 'warning';
            }
          }
        }
      } else if (sim.mode === 'blackout') {
        if (sim.generatorsActive) {
          st.tempC = Math.max(22, st.tempC - 10 * dt);
          st.intensity = Math.max(0, st.intensity - 0.3 * dt);
          if (st.intensity < 0.12 && st.status !== 'safe') st.status = 'contained';
        } else if (sp.category === 'Server / Electrical') {
          st.tempC = Math.min(115, st.tempC + 6 * dt);
          st.intensity = Math.min(1, st.intensity + 0.05 * dt);
          if (st.tempC > 85) st.status = 'critical';
        }
      }
    }
  }

  function getShakeOffset() {
    if (sim.quakeIntensity <= 0.01) return { x: 0, z: 0 };
    const freq = 26;
    const amp = 0.55 * sim.quakeIntensity;
    return {
      x: Math.sin(sim.elapsed * freq) * amp,
      z: Math.cos(sim.elapsed * freq * 1.17) * amp * 0.75,
    };
  }

  function getStats() {
    let critical = 0;
    let warning = 0;
    let damaged = 0;
    let contained = 0;
    let totalOccupants = 0;
    let evacuated = 0;
    let maxTemp = 22;
    let maxHazard = 0;
    let stairBStatus = sim.stairwellsPressurized ? '+52 Pa SAFE' : 'UNPRESSURIZED';

    for (let i = 0; i < spaces.length; i++) {
      const sp = spaces[i];
      const st = sim.spaceStates[i];
      if (st.status === 'critical') critical++;
      else if (st.status === 'warning') warning++;
      else if (st.status === 'damaged') damaged++;
      else if (st.status === 'contained') contained++;

      totalOccupants += sp.occupants;
      evacuated += st.evacuatedCount;
      if (st.tempC > maxTemp) maxTemp = st.tempC;
      if (st.smokeOrGas > maxHazard) maxHazard = st.smokeOrGas;

      if (sp.id.startsWith('STAIR-B-') && st.status === 'critical') {
        stairBStatus = 'COMPROMISED';
      }
    }

    return {
      totalSpaces: spaces.length,
      critical,
      warning,
      damaged,
      contained,
      safe: spaces.length - critical - warning - damaged - contained,
      totalOccupants,
      evacuated,
      maxTemp: Math.round(maxTemp),
      maxHazard: Math.round(maxHazard),
      stairBStatus,
    };
  }

  return {
    sim,
    triggerDisasterAtSpace,
    toggleSprinklers,
    toggleHvacSeal,
    togglePressurizedStairwells,
    applyModeMitigation,
    triggerEvacuation,
    reset: initStates,
    step,
    getShakeOffset,
    getStats,
  };
}
