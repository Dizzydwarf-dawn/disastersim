import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as THREE from 'three';
import { createBuildingData, FLOOR_HEIGHT, type BuildingLiftDef } from '../utils/buildingGeometry';

export interface Building3DModelProps {
  modelPath?: string;
  highlightedMeshName?: string | null;
  highlightFloor7?: boolean;
  cameraZoom?: 'full' | 'wing';
  theme?: 'light' | 'dark';
  calmMode: boolean;
  scrollProgress?: number;
  scrollVelocity?: number;
  scrollProgressRef?: React.MutableRefObject<number>;
  scrollVelocityRef?: React.MutableRefObject<number>;
  lazyMountWhenVisible?: boolean;
  onLoadFailed?: () => void;
  className?: string;
}

interface ExtractedMesh {
  name: string;
  geometry: THREE.BufferGeometry;
  edges: THREE.EdgesGeometry;
  isFloor7Core: boolean;
}

interface WingCameraPreset {
  pos: [number, number, number];
  target: [number, number, number];
}

const WING_CAMERA_PRESETS: Record<string, WingCameraPreset> = {
  Tower_Left_Main: { pos: [-4, 20, 32], target: [-24, -1, -1] },
  Central_Spine: { pos: [8, 16, 30], target: [-4, -4, 0] },
  Tower_Right_Front: { pos: [36, 18, 34], target: [18, 0, 7] },
  Tower_Right_Wing: { pos: [46, 15, 24], target: [26, -3, -3] },
};

const FULL_CAMERA: WingCameraPreset = {
  pos: [44, 34, 48],
  target: [0, 0, 0],
};

function buildLineGeometry(flatSegments: number[], center: THREE.Vector3): THREE.BufferGeometry {
  const shifted = new Float32Array(flatSegments.length);
  for (let i = 0; i < flatSegments.length; i += 3) {
    shifted[i] = flatSegments[i] - center.x;
    shifted[i + 1] = flatSegments[i + 1] - center.y;
    shifted[i + 2] = flatSegments[i + 2] - center.z;
  }
  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(shifted, 3));
  return geom;
}

const AnimatedLiftCars: React.FC<{
  lifts: BuildingLiftDef[];
  centerOffset: THREE.Vector3;
  accentColor: string;
  calmMode: boolean;
}> = ({ lifts, centerOffset, accentColor, calmMode }) => {
  const meshRefs = useRef<Array<THREE.Mesh | null>>([]);

  useFrame((state) => {
    if (calmMode) return;
    const t = state.clock.getElapsedTime();
    for (let i = 0; i < lifts.length; i++) {
      const lift = lifts[i];
      const mesh = meshRefs.current[i];
      if (!mesh) continue;
      const minY = (lift.minFloor - 1) * FLOOR_HEIGHT + lift.height * 0.5;
      const maxY = (lift.maxFloor - 1) * FLOOR_HEIGHT + lift.height * 0.5;
      const phase = (Math.sin(t * (0.35 + i * 0.06) + i * 1.4) + 1) * 0.5;
      const worldY = minY + (maxY - minY) * phase;
      mesh.position.y = worldY - centerOffset.y;
    }
  });

  return (
    <group>
      {lifts.map((lift, i) => {
        const startY = (lift.startFloor - 1) * FLOOR_HEIGHT + lift.height * 0.5 - centerOffset.y;
        return (
          <mesh
            key={lift.id}
            ref={(el) => {
              meshRefs.current[i] = el;
            }}
            position={[lift.x - centerOffset.x, startY, lift.z - centerOffset.z]}
          >
            <boxGeometry args={[lift.width, lift.height, lift.depth]} />
            <meshBasicMaterial color={accentColor} transparent opacity={0.42} wireframe />
          </mesh>
        );
      })}
    </group>
  );
};

const ArchitecturalModelScene: React.FC<{
  modelPath: string;
  highlightedMeshName: string | null;
  highlightFloor7: boolean;
  cameraZoom: 'full' | 'wing';
  theme: 'light' | 'dark';
  calmMode: boolean;
  scrollProgress: number;
  scrollVelocity: number;
  scrollProgressRef?: React.MutableRefObject<number>;
  scrollVelocityRef?: React.MutableRefObject<number>;
  onLoadFailed?: () => void;
  pointerOffset: React.MutableRefObject<{ x: number; y: number }>;
}> = ({
  modelPath,
  highlightedMeshName,
  highlightFloor7,
  cameraZoom,
  theme,
  calmMode,
  scrollProgress,
  scrollVelocity,
  scrollProgressRef,
  scrollVelocityRef,
  onLoadFailed,
  pointerOffset,
}) => {
  const [meshes, setMeshes] = useState<ExtractedMesh[]>([]);
  const [centerOffset, setCenterOffset] = useState<THREE.Vector3>(() => new THREE.Vector3(0, 16, 0));
  const groupRef = useRef<THREE.Group>(null);
  const smoothedPointer = useRef({ x: 0, y: 0 });
  const targetLookVec = useRef(new THREE.Vector3());
  const targetPosVec = useRef(new THREE.Vector3());
  const currentLookVec = useRef(new THREE.Vector3(0, 0, 0));
  const camInitialized = useRef(false);

  const proceduralData = useMemo(() => createBuildingData(), []);

  useEffect(() => {
    let active = true;
    const loader = new GLTFLoader();

    loader.load(
      modelPath,
      (gltf) => {
        if (!active) return;
        gltf.scene.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(gltf.scene);
        const center = new THREE.Vector3();
        box.getCenter(center);

        const extracted: ExtractedMesh[] = [];
        gltf.scene.traverse((child) => {
          if (child instanceof THREE.Mesh && child.geometry) {
            const clonedGeom = child.geometry.clone();
            clonedGeom.applyMatrix4(child.matrixWorld);
            clonedGeom.translate(-center.x, -center.y, -center.z);

            const edges = new THREE.EdgesGeometry(clonedGeom, 14);
            extracted.push({
              name: child.name || `wing-${extracted.length}`,
              geometry: clonedGeom,
              edges,
              isFloor7Core: child.name === 'Central_Spine',
            });
          }
        });
        setCenterOffset(center);
        setMeshes(extracted);
      },
      undefined,
      () => {
        if (active) {
          onLoadFailed?.();
        }
      },
    );

    return () => {
      active = false;
    };
  }, [modelPath, onLoadFailed]);

  const detailLayers = useMemo(() => {
    return {
      slabs: buildLineGeometry(proceduralData.lines.slabs, centerOffset),
      interior: buildLineGeometry(proceduralData.lines.interior, centerOffset),
      stairwells: buildLineGeometry(proceduralData.lines.stairwells, centerOffset),
      lifts: buildLineGeometry(proceduralData.lines.lifts, centerOffset),
    };
  }, [proceduralData, centerOffset]);

  const camPreset =
    cameraZoom === 'wing' && highlightedMeshName && WING_CAMERA_PRESETS[highlightedMeshName]
      ? WING_CAMERA_PRESETS[highlightedMeshName]
      : FULL_CAMERA;

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const cam = state.camera;
    targetLookVec.current.set(camPreset.target[0], camPreset.target[1], camPreset.target[2]);
    targetPosVec.current.set(camPreset.pos[0], camPreset.pos[1], camPreset.pos[2]);

    if (calmMode || !camInitialized.current) {
      cam.position.copy(targetPosVec.current);
      currentLookVec.current.copy(targetLookVec.current);
      cam.lookAt(currentLookVec.current);
      camInitialized.current = true;
    } else {
      const camEase = 1 - Math.exp(-5.5 * dt);
      cam.position.lerp(targetPosVec.current, camEase);
      currentLookVec.current.lerp(targetLookVec.current, camEase);
      cam.lookAt(currentLookVec.current);
    }

    if (!groupRef.current) return;
    if (calmMode) {
      groupRef.current.rotation.y = cameraZoom === 'wing' ? -0.32 : -0.62;
      groupRef.current.rotation.x = 0.06;
      return;
    }

    smoothedPointer.current.x = THREE.MathUtils.damp(
      smoothedPointer.current.x,
      pointerOffset.current.x,
      6.5,
      dt,
    );
    smoothedPointer.current.y = THREE.MathUtils.damp(
      smoothedPointer.current.y,
      pointerOffset.current.y,
      6.5,
      dt,
    );

    const elapsed = state.clock.getElapsedTime();
    const liveProgress = scrollProgressRef ? scrollProgressRef.current : scrollProgress;
    const liveVelocity = scrollVelocityRef ? scrollVelocityRef.current : scrollVelocity;
    const scrollSpin = cameraZoom === 'full' ? liveProgress * 0.72 : 0;
    const velocityBoost = Math.max(-0.22, Math.min(0.22, liveVelocity * 0.008));
    const baseY = cameraZoom === 'wing' ? -0.32 : -0.62;
    const targetRotY =
      baseY +
      scrollSpin +
      velocityBoost +
      Math.sin(elapsed * 0.25) * 0.08 +
      smoothedPointer.current.x * 0.36;
    const targetRotX = 0.06 + smoothedPointer.current.y * 0.14;

    groupRef.current.rotation.y = THREE.MathUtils.damp(
      groupRef.current.rotation.y,
      targetRotY,
      5.2,
      dt,
    );
    groupRef.current.rotation.x = THREE.MathUtils.damp(
      groupRef.current.rotation.x,
      targetRotX,
      5.2,
      dt,
    );
  });

  if (meshes.length === 0) return null;

  const isDark = theme === 'dark';
  const baseLineColor = isDark ? '#ffffff' : '#111111';
  const accentColor = isDark ? '#cf8047' : '#b15f2c';
  const fillColor = isDark ? '#141414' : '#e3e2df';

  return (
    <group ref={groupRef} rotation={[0.06, cameraZoom === 'wing' ? -0.32 : -0.62, 0]}>
      <ambientLight intensity={isDark ? 0.65 : 1.0} />
      <directionalLight position={[32, 48, 28]} intensity={isDark ? 0.9 : 1.15} />

      {meshes.map((item) => {
        const isHighlighted =
          (highlightedMeshName && item.name === highlightedMeshName) ||
          (highlightFloor7 && item.isFloor7Core);
        const isWindow = item.name === 'Window_Frames';

        return (
          <group key={item.name}>
            {!isWindow && (
              <mesh geometry={item.geometry}>
                <meshStandardMaterial
                  color={isHighlighted ? accentColor : fillColor}
                  transparent
                  opacity={
                    isHighlighted
                      ? cameraZoom === 'wing'
                        ? 0.28
                        : 0.2
                      : isDark
                        ? 0.52
                        : 0.3
                  }
                  roughness={0.85}
                  metalness={0.05}
                  depthWrite={!isHighlighted}
                />
              </mesh>
            )}

            <lineSegments geometry={item.edges}>
              <lineBasicMaterial
                color={isHighlighted ? accentColor : baseLineColor}
                transparent
                opacity={
                  isHighlighted
                    ? 0.98
                    : isWindow
                      ? isDark
                        ? 0.34
                        : 0.28
                      : isDark
                        ? 0.65
                        : 0.58
                }
              />
            </lineSegments>
          </group>
        );
      })}

      {/* Refined procedural office slabs, interior desks, pressurized stairwells & lift shafts */}
      <lineSegments geometry={detailLayers.slabs}>
        <lineBasicMaterial
          color={baseLineColor}
          transparent
          opacity={isDark ? 0.16 : 0.14}
        />
      </lineSegments>
      <lineSegments geometry={detailLayers.interior}>
        <lineBasicMaterial
          color={baseLineColor}
          transparent
          opacity={cameraZoom === 'wing' ? 0.24 : 0.12}
        />
      </lineSegments>
      <lineSegments geometry={detailLayers.stairwells}>
        <lineBasicMaterial color={accentColor} transparent opacity={0.82} />
      </lineSegments>
      <lineSegments geometry={detailLayers.lifts}>
        <lineBasicMaterial
          color={baseLineColor}
          transparent
          opacity={isDark ? 0.35 : 0.28}
        />
      </lineSegments>

      <AnimatedLiftCars
        lifts={proceduralData.lifts}
        centerOffset={centerOffset}
        accentColor={accentColor}
        calmMode={calmMode}
      />

      {/* Sector FL-07 horizontal architectural datum slice */}
      {(highlightFloor7 || highlightedMeshName) && (
        <mesh position={[0, 6 * FLOOR_HEIGHT - centerOffset.y, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[70, 34]} />
          <meshBasicMaterial
            color={accentColor}
            transparent
            opacity={isDark ? 0.1 : 0.12}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      )}
    </group>
  );
};

export const Building3DModel: React.FC<Building3DModelProps> = ({
  modelPath = '/models/building.glb',
  highlightedMeshName = null,
  highlightFloor7 = true,
  cameraZoom = 'full',
  theme = 'light',
  calmMode,
  scrollProgress = 0,
  scrollVelocity = 0,
  scrollProgressRef,
  scrollVelocityRef,
  lazyMountWhenVisible = false,
  onLoadFailed,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const pointerOffset = useRef({ x: 0, y: 0 });
  const [webGLReady, setWebGLReady] = useState(true);
  const [isVisible, setIsVisible] = useState(!lazyMountWhenVisible);

  useEffect(() => {
    if (!lazyMountWhenVisible) {
      setIsVisible(true);
      return;
    }
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setIsVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsVisible(entry.isIntersecting);
      },
      { rootMargin: '240px 0px' },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [lazyMountWhenVisible]);

  if (!webGLReady) {
    return (
      <div
        className={`flex h-full w-full items-center justify-center text-xs font-telemetry ${
          theme === 'dark' ? 'bg-[#0a0a0a] text-white/60' : 'bg-[#e3e2df] text-[#111111]/60'
        } ${className}`}
      >
        3D VIEWPORT UNAVAILABLE
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`relative h-full w-full overflow-hidden ${className}`}
      onPointerMove={(e) => {
        if (calmMode) return;
        const rect = e.currentTarget.getBoundingClientRect();
        const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
        const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
        pointerOffset.current = { x: nx, y: ny };
      }}
      onPointerLeave={() => {
        pointerOffset.current = { x: 0, y: 0 };
      }}
    >
      {isVisible && (
        <Canvas
          dpr={[1, 1.5]}
          camera={{ position: [44, 34, 48], fov: 39, near: 0.5, far: 300 }}
          gl={{ antialias: true, alpha: true }}
          onCreated={({ gl }) => {
            gl.domElement.addEventListener('webglcontextlost', () => setWebGLReady(false));
          }}
        >
          <ArchitecturalModelScene
            modelPath={modelPath}
            highlightedMeshName={highlightedMeshName}
            highlightFloor7={highlightFloor7}
            cameraZoom={cameraZoom}
            theme={theme}
            calmMode={calmMode}
            scrollProgress={scrollProgress}
            scrollVelocity={scrollVelocity}
            scrollProgressRef={scrollProgressRef}
            scrollVelocityRef={scrollVelocityRef}
            onLoadFailed={onLoadFailed}
            pointerOffset={pointerOffset}
          />
        </Canvas>
      )}
    </div>
  );
};

export default Building3DModel;
