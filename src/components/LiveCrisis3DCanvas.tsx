import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { createBuildingData, FLOOR_HEIGHT } from '../utils/buildingGeometry';
import { createDisasterSimulation, type DisasterController } from '../utils/disasterSim';
import type {
  EnvironmentalConditions,
  SceneLocation,
  SimulationPhase,
} from '../types/simulation';

export interface LiveCrisis3DCanvasProps {
  phase: SimulationPhase;
  location: SceneLocation;
  highlightedZone?: SceneLocation | null;
  conditions: EnvironmentalConditions;
  calmMode: boolean;
  onSelectObject: (objectId: string) => void;
}

interface HoverInfo {
  x: number;
  y: number;
  title: string;
  subtitle: string;
  status: string;
  tempC: number;
  smokePct: number;
}

const BLUEPRINT_BG = 0x084a96;
const DARK_CAD_BG = 0x0a0a0a;

const CAMERA_PRESETS = {
  iso: { pos: [36, 56, 74] as const, target: [0, 12, 0] as const },
  fl07: { pos: [26, 32, 46] as const, target: [0, 19, 0] as const },
  front: { pos: [0, 16, 86] as const, target: [0, 14, 0] as const },
  top: { pos: [0, 105, 0.01] as const, target: [0, 0, 0] as const },
};

function createCircleTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.5, 'rgba(255,255,255,0.8)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
  }
  return new THREE.CanvasTexture(c);
}

function createLineLayer(flatSegments: number[], color: number, opacity: number): THREE.LineSegments {
  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(flatSegments, 3));
  const mat = new THREE.LineBasicMaterial({
    color,
    transparent: true,
    opacity,
    depthTest: true,
    depthWrite: false,
  });
  return new THREE.LineSegments(geom, mat);
}

export const LiveCrisis3DCanvas: React.FC<LiveCrisis3DCanvasProps> = ({
  phase,
  location,
  highlightedZone,
  conditions,
  calmMode,
  onSelectObject,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const simCtrlRef = useRef<DisasterController | null>(null);
  const cameraPresetFnRef = useRef<((preset: keyof typeof CAMERA_PRESETS) => void) | null>(null);
  const phaseRef = useRef(phase);
  const calmModeRef = useRef(calmMode);
  const floorFilterRef = useRef<number>(0); // 0 = all floors, 7 = Floor 07
  const styleRef = useRef<'blueprint' | 'dark'>('blueprint');
  const onSelectObjectRef = useRef(onSelectObject);

  phaseRef.current = phase;
  calmModeRef.current = calmMode;
  onSelectObjectRef.current = onSelectObject;

  const [floorFilter, setFloorFilter] = useState<number>(0);
  const [renderStyle, setRenderStyle] = useState<'blueprint' | 'dark'>('blueprint');
  const [hoverInfo, setHoverInfo] = useState<HoverInfo | null>(null);
  const [selectedSpaceLabel, setSelectedSpaceLabel] = useState<string | null>(null);
  const [liveStats, setLiveStats] = useState({
    critical: 0,
    warning: 0,
    evacuated: 0,
    maxTemp: 22,
    stairBStatus: '+52 Pa SAFE',
    liftStatus: 'NORMAL',
  });

  floorFilterRef.current = floorFilter;
  styleRef.current = renderStyle;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 500;

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const targetBgColor = new THREE.Color(BLUEPRINT_BG);
    const darkBgColor = new THREE.Color(DARK_CAD_BG);
    const blueprintBgColor = new THREE.Color(BLUEPRINT_BG);
    scene.background = targetBgColor.clone();

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.5, 500);
    camera.position.set(...CAMERA_PRESETS.iso.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...CAMERA_PRESETS.iso.target);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.rotateSpeed = 0.72;
    controls.zoomSpeed = 0.85;
    controls.panSpeed = 0.75;
    controls.maxDistance = 190;
    controls.minDistance = 12;
    controls.update();

    let camTransition: { pos: THREE.Vector3; target: THREE.Vector3 } | null = null;
    const cancelCamTransition = () => {
      camTransition = null;
    };
    controls.addEventListener('start', cancelCamTransition);

    cameraPresetFnRef.current = (presetKey) => {
      const preset = CAMERA_PRESETS[presetKey];
      const nextPos = new THREE.Vector3(preset.pos[0], preset.pos[1], preset.pos[2]);
      const nextTarget = new THREE.Vector3(preset.target[0], preset.target[1], preset.target[2]);
      if (calmModeRef.current) {
        camTransition = null;
        camera.position.copy(nextPos);
        controls.target.copy(nextTarget);
        controls.update();
      } else {
        camTransition = { pos: nextPos, target: nextTarget };
      }
    };

    const buildingData = createBuildingData();
    const { spaces, lifts: liftDefs } = buildingData;
    const simCtrl = createDisasterSimulation(spaces, liftDefs);
    simCtrlRef.current = simCtrl;
    const { sim } = simCtrl;

    const buildingRoot = new THREE.Group();
    scene.add(buildingRoot);

    // Blueprint Architectural Wireframe Layers from 3d_office
    const layerPrimary = createLineLayer(buildingData.lines.primary, 0xffffff, 0.92);
    const layerSlabs = createLineLayer(buildingData.lines.slabs, 0xd8ebff, 0.34);
    const layerWindows = createLineLayer(buildingData.lines.windows, 0xf2f8ff, 0.72);
    const layerRooftop = createLineLayer(buildingData.lines.rooftop, 0xffffff, 0.9);
    const layerInterior = createLineLayer(buildingData.lines.interior, 0x9bd2ff, 0.25);
    const layerStairwells = createLineLayer(buildingData.lines.stairwells, 0x4ef2b8, 0.8);
    const layerLifts = createLineLayer(buildingData.lines.lifts, 0x7be0ff, 0.72);

    buildingRoot.add(
      layerPrimary,
      layerSlabs,
      layerWindows,
      layerRooftop,
      layerInterior,
      layerStairwells,
      layerLifts,
    );

    // Interactive Office Spaces (Hit InstancedMesh + Live Status Glow InstancedMesh)
    const unitBoxGeom = new THREE.BoxGeometry(1, 1, 1);
    const hitMat = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const glowMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
    });

    const spaceHitMesh = new THREE.InstancedMesh(unitBoxGeom, hitMat, spaces.length);
    const spaceGlowMesh = new THREE.InstancedMesh(unitBoxGeom, glowMat, spaces.length);
    spaceHitMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    spaceGlowMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    buildingRoot.add(spaceHitMesh, spaceGlowMesh);

    // Floor 07 Datum Slice Plane
    const floorSlicePlane = new THREE.Mesh(
      new THREE.PlaneGeometry(76, 36),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.08,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    floorSlicePlane.rotation.x = -Math.PI / 2;
    floorSlicePlane.position.y = 6 * FLOOR_HEIGHT;
    buildingRoot.add(floorSlicePlane);

    // Hover & Selection Wireframes
    const boxEdgesGeom = new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1));
    const hoverOutline = new THREE.LineSegments(
      boxEdgesGeom,
      new THREE.LineBasicMaterial({ color: 0x5ce1ff, depthTest: false }),
    );
    hoverOutline.visible = false;
    buildingRoot.add(hoverOutline);

    const selectOutline = new THREE.LineSegments(
      boxEdgesGeom,
      new THREE.LineBasicMaterial({ color: 0xffef38, depthTest: false }),
    );
    selectOutline.visible = false;
    buildingRoot.add(selectOutline);

    // Animated Lift Cars
    const liftGroup = new THREE.Group();
    const liftCars: Array<{
      group: THREE.Group;
      fillMat: THREE.MeshBasicMaterial;
    }> = [];

    for (let i = 0; i < sim.liftStates.length; i++) {
      const ls = sim.liftStates[i];
      const carGroup = new THREE.Group();
      carGroup.position.set(ls.x, ls.y + ls.height / 2, ls.z);
      const fillMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.48,
        depthWrite: false,
      });
      const carFill = new THREE.Mesh(new THREE.BoxGeometry(ls.width, ls.height, ls.depth), fillMat);
      const carEdges = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(ls.width, ls.height, ls.depth)),
        new THREE.LineBasicMaterial({ color: 0xffffff, depthTest: false }),
      );
      carGroup.add(carFill, carEdges);
      liftGroup.add(carGroup);
      liftCars.push({ group: carGroup, fillMat });
    }
    buildingRoot.add(liftGroup);

    // 3D Hazard & Evacuation Particles (paused cleanly in Calm Mode)
    const MAX_PARTICLES = 600;
    const pPositions = new Float32Array(MAX_PARTICLES * 3);
    const pColors = new Float32Array(MAX_PARTICLES * 3);
    const pVelocities = new Float32Array(MAX_PARTICLES * 3);
    const pLife = new Float32Array(MAX_PARTICLES);
    const pMaxLife = new Float32Array(MAX_PARTICLES);

    for (let i = 0; i < MAX_PARTICLES; i++) {
      pPositions[i * 3 + 1] = -999;
      pLife[i] = Math.random() * 1.4;
      pMaxLife[i] = 1.4;
    }

    const particleGeom = new THREE.BufferGeometry();
    particleGeom.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
    particleGeom.setAttribute('color', new THREE.BufferAttribute(pColors, 3));
    const circleTexture = createCircleTexture();
    const particleMat = new THREE.PointsMaterial({
      size: 1.35,
      map: circleTexture,
      vertexColors: true,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const particleSystem = new THREE.Points(particleGeom, particleMat);
    particleSystem.frustumCulled = false;
    buildingRoot.add(particleSystem);

    const stairwellSpaces = spaces.filter((s) => s.category === 'Pressurized Stairwell');

    function spawnParticle(idx: number) {
      const activeIndices: number[] = [];
      for (let i = 0; i < spaces.length; i++) {
        const st = sim.spaceStates[i];
        if (st.status === 'critical' || st.status === 'warning') {
          activeIndices.push(i);
        }
      }

      if (sim.alarmActive && stairwellSpaces.length > 0 && Math.random() < 0.22) {
        const sw = stairwellSpaces[Math.floor(Math.random() * stairwellSpaces.length)];
        pPositions[idx * 3] = sw.center[0] + (Math.random() - 0.5) * 0.8;
        pPositions[idx * 3 + 1] = sw.center[1] + 1.0;
        pPositions[idx * 3 + 2] = sw.center[2] + (Math.random() - 0.5) * 0.6;
        pVelocities[idx * 3] = 0;
        pVelocities[idx * 3 + 1] = -3.2 - Math.random() * 1.4;
        pVelocities[idx * 3 + 2] = 0;
        pColors[idx * 3] = 0.15;
        pColors[idx * 3 + 1] = 0.95;
        pColors[idx * 3 + 2] = 0.55;
        pLife[idx] = 0;
        pMaxLife[idx] = 1.0 + Math.random();
        return;
      }

      if (activeIndices.length === 0) {
        pPositions[idx * 3 + 1] = -999;
        pLife[idx] = 0;
        pMaxLife[idx] = 0.5;
        return;
      }

      const sp = spaces[activeIndices[Math.floor(Math.random() * activeIndices.length)]];
      pPositions[idx * 3] = sp.center[0] + (Math.random() - 0.5) * sp.size[0] * 0.7;
      pPositions[idx * 3 + 1] = sp.center[1] + (Math.random() - 0.5) * sp.size[1] * 0.5;
      pPositions[idx * 3 + 2] = sp.center[2] + (Math.random() - 0.5) * sp.size[2] * 0.7;
      const isSmoke = Math.random() < 0.5;
      pVelocities[idx * 3] = (Math.random() - 0.5) * 1.1;
      pVelocities[idx * 3 + 1] = isSmoke ? 3.2 + Math.random() * 2.5 : 2.0 + Math.random() * 1.8;
      pVelocities[idx * 3 + 2] = (Math.random() - 0.5) * 1.1;
      if (isSmoke) {
        pColors[idx * 3] = 0.5;
        pColors[idx * 3 + 1] = 0.54;
        pColors[idx * 3 + 2] = 0.62;
      } else {
        pColors[idx * 3] = 1.0;
        pColors[idx * 3 + 1] = 0.42;
        pColors[idx * 3 + 2] = 0.12;
      }
      pLife[idx] = 0;
      pMaxLife[idx] = 1.1 + Math.random() * 1.3;
    }

    const dummyObj = new THREE.Object3D();
    const tmpColor = new THREE.Color();

    function syncSpaces() {
      const fFilter = floorFilterRef.current;
      for (let i = 0; i < spaces.length; i++) {
        const sp = spaces[i];
        const st = sim.spaceStates[i];
        const floorMatch = fFilter === 0 || sp.floor === fFilter;

        if (floorMatch) {
          dummyObj.position.set(sp.center[0], sp.center[1], sp.center[2]);
          dummyObj.scale.set(sp.size[0] * 0.98, sp.size[1] * 0.96, sp.size[2] * 0.98);
        } else {
          dummyObj.position.set(0, -500, 0);
          dummyObj.scale.set(0.001, 0.001, 0.001);
        }
        dummyObj.updateMatrix();
        spaceHitMesh.setMatrixAt(i, dummyObj.matrix);

        const showPressurized =
          sp.pressurized && sim.disasterActive && sim.stairwellsPressurized && st.status === 'safe';
        const showGlow = floorMatch && (st.status !== 'safe' || showPressurized);

        if (showGlow) {
          dummyObj.position.set(sp.center[0], sp.center[1], sp.center[2]);
          dummyObj.scale.set(sp.size[0] * 0.95, sp.size[1] * 0.92, sp.size[2] * 0.95);
          if (showPressurized) tmpColor.setHex(0x22e39a);
          else if (st.status === 'critical') tmpColor.setHex(0xff3814);
          else if (st.status === 'warning') tmpColor.setHex(0xffb703);
          else tmpColor.setHex(0x38bdf8);
          spaceGlowMesh.setColorAt(i, tmpColor);
        } else {
          dummyObj.position.set(0, -500, 0);
          dummyObj.scale.set(0.001, 0.001, 0.001);
          tmpColor.setHex(0x000000);
          spaceGlowMesh.setColorAt(i, tmpColor);
        }
        dummyObj.updateMatrix();
        spaceGlowMesh.setMatrixAt(i, dummyObj.matrix);
      }
      spaceHitMesh.instanceMatrix.needsUpdate = true;
      spaceGlowMesh.instanceMatrix.needsUpdate = true;
      if (spaceGlowMesh.instanceColor) spaceGlowMesh.instanceColor.needsUpdate = true;
    }

    const raycaster = new THREE.Raycaster();
    const pointerNDC = new THREE.Vector2();
    let hoveredIndex: number | null = null;
    let downPos = { x: 0, y: 0 };

    const handlePointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNDC, camera);
      const hits = raycaster.intersectObject(spaceHitMesh, false);
      if (hits.length > 0 && hits[0].instanceId !== undefined) {
        const idx = hits[0].instanceId;
        hoveredIndex = idx;
        const sp = spaces[idx];
        const st = sim.spaceStates[idx];
        hoverOutline.position.set(...sp.center);
        hoverOutline.scale.set(...sp.size);
        hoverOutline.visible = true;
        setHoverInfo({
          x: e.clientX - rect.left,
          y: e.clientY - rect.top,
          title: sp.name,
          subtitle: `FL-${sp.floor.toString().padStart(2, '0')} · ${sp.category}`,
          status: st.status.toUpperCase(),
          tempC: Math.round(st.tempC),
          smokePct: Math.round(st.smokeOrGas),
        });
      } else {
        hoveredIndex = null;
        hoverOutline.visible = false;
        setHoverInfo(null);
      }
    };

    const handlePointerDown = (e: PointerEvent) => {
      downPos = { x: e.clientX, y: e.clientY };
    };

    const handlePointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
      if (dist > 6 || hoveredIndex === null) return;
      const sp = spaces[hoveredIndex];
      selectOutline.position.set(...sp.center);
      selectOutline.scale.set(...sp.size);
      selectOutline.visible = true;
      setSelectedSpaceLabel(`${sp.name} (FL-${sp.floor.toString().padStart(2, '0')})`);

      // Map 3D space interaction to AFTERMATH's 4 Floor 07 safety checks
      if (sp.category === 'Pressurized Stairwell') {
        onSelectObjectRef.current('stairwell-b-door');
      } else if (sp.category === 'Server / Electrical') {
        onSelectObjectRef.current('air-telemetry-panel');
      } else if (sp.category === 'Central Lobby' || sp.category === 'Central Operating Spine') {
        onSelectObjectRef.current('emergency-intercom');
      } else {
        onSelectObjectRef.current('safety-notice-board');
      }
    };

    renderer.domElement.addEventListener('pointermove', handlePointerMove);
    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);

    const resizeObserver = new ResizeObserver(() => {
      const w = container.clientWidth || 800;
      const h = container.clientHeight || 500;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    let lastTime = performance.now();
    let statsTimer = 0;
    let rafId = 0;

    const animate = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.08);
      lastTime = now;

      const wantedBg = styleRef.current === 'dark' ? darkBgColor : blueprintBgColor;
      if (scene.background instanceof THREE.Color) {
        if (calmModeRef.current) {
          scene.background.copy(wantedBg);
        } else {
          scene.background.lerp(wantedBg, 1 - Math.exp(-8 * dt));
        }
      }
      floorSlicePlane.visible = floorFilterRef.current === 7 || phaseRef.current !== 'SILENCE';

      if (camTransition) {
        const camAlpha = 1 - Math.exp(-6.5 * dt);
        camera.position.lerp(camTransition.pos, camAlpha);
        controls.target.lerp(camTransition.target, camAlpha);
        if (
          camera.position.distanceTo(camTransition.pos) < 0.08 &&
          controls.target.distanceTo(camTransition.target) < 0.08
        ) {
          camera.position.copy(camTransition.pos);
          controls.target.copy(camTransition.target);
          camTransition = null;
        }
      }

      simCtrl.step(dt);
      syncSpaces();

      for (let i = 0; i < sim.liftStates.length; i++) {
        const ls = sim.liftStates[i];
        const car = liftCars[i];
        car.group.position.y = ls.y + ls.height / 2;
        if (ls.status === 'FIRE RECALL' || ls.status === 'LOCKED AT LOBBY') {
          car.fillMat.color.setHex(0xff6b35);
        } else {
          car.fillMat.color.setHex(0x38bdf8);
        }
      }

      if (calmModeRef.current) {
        particleSystem.visible = false;
      } else {
        particleSystem.visible = true;
        for (let i = 0; i < MAX_PARTICLES; i++) {
          pLife[i] += dt;
          if (pLife[i] >= pMaxLife[i]) {
            spawnParticle(i);
          } else if (pPositions[i * 3 + 1] > -100) {
            pPositions[i * 3] += pVelocities[i * 3] * dt;
            pPositions[i * 3 + 1] += pVelocities[i * 3 + 1] * dt;
            pPositions[i * 3 + 2] += pVelocities[i * 3 + 2] * dt;
            if (pPositions[i * 3 + 1] < 0.2) pPositions[i * 3 + 1] = 0.2;
          }
        }
        particleGeom.attributes.position.needsUpdate = true;
        particleGeom.attributes.color.needsUpdate = true;
      }

      statsTimer += dt;
      if (statsTimer >= 0.25) {
        statsTimer = 0;
        const st = simCtrl.getStats();
        setLiveStats({
          critical: st.critical,
          warning: st.warning,
          evacuated: st.evacuated,
          maxTemp: st.maxTemp,
          stairBStatus: st.stairBStatus,
          liftStatus: sim.liftStates[0]?.status ?? 'NORMAL',
        });
      }

      controls.enableDamping = !calmModeRef.current;
      controls.update();
      renderer.render(scene, camera);
      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointermove', handlePointerMove);
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      controls.removeEventListener('start', cancelCamTransition);
      controls.dispose();
      circleTexture.dispose();
      particleGeom.dispose();
      particleMat.dispose();
      unitBoxGeom.dispose();
      boxEdgesGeom.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Synchronize 3d_office DisasterController with AFTERMATH scenario phases
  useEffect(() => {
    const ctrl = simCtrlRef.current;
    if (!ctrl) return;
    const { sim } = ctrl;

    if (phase === 'SILENCE') {
      if (sim.disasterActive) {
        ctrl.reset();
      }
      return;
    }

    if ((phase === 'ANOMALY_DETECTION' || conditions.smokeDensity >= 0.15) && !sim.disasterActive) {
      const buildingData = createBuildingData();
      const targetIdx = buildingData.spaces.findIndex(
        (sp) => sp.floor === 7 && (sp.category === 'Server / Electrical' || sp.wing === 'Central Spine'),
      );
      ctrl.triggerDisasterAtSpace(targetIdx >= 0 ? targetIdx : 10, 'fire');
    }

    if (conditions.alarmState === 'active' && !sim.alarmActive) {
      ctrl.triggerEvacuation();
    }
  }, [phase, conditions.smokeDensity, conditions.alarmState]);

  // Subtle camera/zone focus when hovering options
  const activeZone = highlightedZone ?? location;

  return (
    <div className="relative h-full w-full overflow-hidden rounded-[1.25rem] bg-[#084a96]">
      <div ref={mountRef} className="h-full w-full cursor-grab active:cursor-grabbing" />

      {/* Top-Left Live 3D Crisis Telemetry & Controls */}
      <div className="pointer-events-none absolute left-3 top-3 right-3 flex flex-wrap items-start justify-between gap-2">
        <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 rounded-[0.875rem] bg-[#0a0a0a]/80 px-3 py-1.5 text-[10px] font-telemetry text-white backdrop-blur-sm">
          <span className="text-[#cf8047] font-semibold">3D OFFICE LIVE SIM</span>
          <span className="text-white/30">|</span>
          <span>ZONE: {activeZone.replace(/_/g, ' ').toUpperCase()}</span>
          <span className="text-white/30">|</span>
          <span>STAIR B: {liveStats.stairBStatus}</span>
          <span className="text-white/30">|</span>
          <span>LIFTS: {liveStats.liftStatus}</span>
          {liveStats.critical > 0 && (
            <>
              <span className="text-white/30">|</span>
              <span className="text-[#ff6b5b]">
                CRIT {liveStats.critical} · {liveStats.maxTemp}°C
              </span>
            </>
          )}
        </div>

        {/* Camera & Floor Slice Controls */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-1">
          {(
            [
              { key: 'iso', label: 'Iso' },
              { key: 'fl07', label: 'FL-07' },
              { key: 'top', label: 'Top' },
            ] as const
          ).map((camBtn) => (
            <button
              key={camBtn.key}
              type="button"
              onClick={() => cameraPresetFnRef.current?.(camBtn.key)}
              className="rounded-full border border-white/20 bg-[#0a0a0a]/75 px-2.5 py-1 font-telemetry text-[10px] text-white/85 hover:border-[#cf8047] hover:text-white cursor-pointer"
            >
              {camBtn.label}
            </button>
          ))}

          <button
            type="button"
            onClick={() => setFloorFilter((f) => (f === 7 ? 0 : 7))}
            className={`rounded-full border px-2.5 py-1 font-telemetry text-[10px] cursor-pointer ${
              floorFilter === 7
                ? 'border-[#cf8047] bg-[#cf8047] text-[#0a0a0a] font-semibold'
                : 'border-white/20 bg-[#0a0a0a]/75 text-white/85 hover:border-[#cf8047]'
            }`}
          >
            {floorFilter === 7 ? 'FL-07 Only' : 'All Floors'}
          </button>

          <button
            type="button"
            onClick={() => setRenderStyle((s) => (s === 'blueprint' ? 'dark' : 'blueprint'))}
            className="rounded-full border border-white/20 bg-[#0a0a0a]/75 px-2.5 py-1 font-telemetry text-[10px] text-white/85 hover:border-[#cf8047] cursor-pointer"
          >
            {renderStyle === 'blueprint' ? 'Blueprint' : 'Dark CAD'}
          </button>
        </div>
      </div>

      {/* Bottom Hint & Selected Space Pill */}
      <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2">
        <div className="rounded-full bg-[#0a0a0a]/75 px-3 py-1 font-telemetry text-[10px] text-white/80">
          DRAG TO ORBIT · SCROLL TO ZOOM · CLICK ANY 3D ROOM TO INSPECT
        </div>
        {selectedSpaceLabel && (
          <div className="rounded-full border border-[#cf8047]/60 bg-[#0a0a0a]/85 px-3 py-1 font-telemetry text-[10px] text-[#cf8047]">
            INSPECTED: {selectedSpaceLabel}
          </div>
        )}
      </div>

      {/* Hover Tooltip */}
      {hoverInfo && (
        <div
          className="pointer-events-none absolute z-20 rounded-[0.875rem] border border-white/15 bg-[#0a0a0a]/90 px-3 py-2 text-[11px] font-telemetry text-white shadow-lg"
          style={{
            left: Math.min(hoverInfo.x + 14, 520),
            top: Math.max(12, hoverInfo.y - 54),
          }}
        >
          <div className="font-semibold text-white">{hoverInfo.title}</div>
          <div className="text-[10px] text-white/60">{hoverInfo.subtitle}</div>
          <div className="mt-1 flex items-center gap-2 text-[10px] text-[#cf8047]">
            <span>{hoverInfo.status}</span>
            <span>·</span>
            <span>{hoverInfo.tempC}°C</span>
            <span>·</span>
            <span>SMOKE {hoverInfo.smokePct}%</span>
          </div>
        </div>
      )}
    </div>
  );
};

export default LiveCrisis3DCanvas;
