import React, { useEffect, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as THREE from 'three';

export interface Building3DModelProps {
  modelPath?: string;
  highlightedMeshName?: string | null;
  highlightFloor7?: boolean;
  theme?: 'light' | 'dark';
  calmMode: boolean;
  onLoadFailed?: () => void;
  className?: string;
}

interface ExtractedMesh {
  name: string;
  geometry: THREE.BufferGeometry;
  edges: THREE.EdgesGeometry;
  isFloor7Core: boolean;
}

const ArchitecturalModelScene: React.FC<{
  modelPath: string;
  highlightedMeshName: string | null;
  highlightFloor7: boolean;
  theme: 'light' | 'dark';
  calmMode: boolean;
  onLoadFailed?: () => void;
  pointerOffset: React.MutableRefObject<{ x: number; y: number }>;
}> = ({
  modelPath,
  highlightedMeshName,
  highlightFloor7,
  theme,
  calmMode,
  onLoadFailed,
  pointerOffset,
}) => {
  const [meshes, setMeshes] = useState<ExtractedMesh[]>([]);
  const groupRef = useRef<THREE.Group>(null);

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

  useFrame((state, delta) => {
    if (!groupRef.current) return;
    if (calmMode) {
      groupRef.current.rotation.y = -0.62;
      groupRef.current.rotation.x = 0.08;
      return;
    }

    const elapsed = state.clock.getElapsedTime();
    const targetRotY = -0.62 + Math.sin(elapsed * 0.22) * 0.12 + pointerOffset.current.x * 0.32;
    const targetRotX = 0.08 + pointerOffset.current.y * 0.12;
    groupRef.current.rotation.y = THREE.MathUtils.lerp(
      groupRef.current.rotation.y,
      targetRotY,
      Math.min(1, delta * 3.5),
    );
    groupRef.current.rotation.x = THREE.MathUtils.lerp(
      groupRef.current.rotation.x,
      targetRotX,
      Math.min(1, delta * 3.5),
    );
  });

  if (meshes.length === 0) return null;

  const isDark = theme === 'dark';
  const baseLineColor = isDark ? '#ffffff' : '#111111';
  const accentColor = isDark ? '#cf8047' : '#b15f2c';
  const fillColor = isDark ? '#141414' : '#e3e2df';

  return (
    <group ref={groupRef} rotation={[0.08, -0.62, 0]}>
      <ambientLight intensity={isDark ? 0.65 : 1.0} />
      <directionalLight position={[32, 48, 28]} intensity={isDark ? 0.9 : 1.15} />

      {meshes.map((item) => {
        const isHighlighted =
          (highlightedMeshName && item.name === highlightedMeshName) ||
          (highlightFloor7 && item.isFloor7Core);
        const isWindow = item.name === 'Window_Frames';

        return (
          <group key={item.name}>
            {/* Subtle architectural massing fill for structural wings */}
            {!isWindow && (
              <mesh geometry={item.geometry}>
                <meshStandardMaterial
                  color={isHighlighted ? accentColor : fillColor}
                  transparent
                  opacity={isHighlighted ? 0.22 : isDark ? 0.55 : 0.35}
                  roughness={0.85}
                  metalness={0.05}
                  depthWrite={!isHighlighted}
                />
              </mesh>
            )}

            {/* Crisp architectural wireframe edges */}
            <lineSegments geometry={item.edges}>
              <lineBasicMaterial
                color={isHighlighted ? accentColor : baseLineColor}
                transparent
                opacity={
                  isHighlighted
                    ? 0.98
                    : isWindow
                      ? isDark
                        ? 0.35
                        : 0.28
                      : isDark
                        ? 0.72
                        : 0.65
                }
              />
            </lineSegments>
          </group>
        );
      })}

      {/* Floor 07 horizontal architectural datum slice */}
      {(highlightFloor7 || highlightedMeshName) && (
        <mesh position={[0, -1.2, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[70, 34]} />
          <meshBasicMaterial
            color={accentColor}
            transparent
            opacity={isDark ? 0.12 : 0.14}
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
  theme = 'light',
  calmMode,
  onLoadFailed,
  className = '',
}) => {
  const pointerOffset = useRef({ x: 0, y: 0 });
  const [webGLReady, setWebGLReady] = useState(true);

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
      <Canvas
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
          theme={theme}
          calmMode={calmMode}
          onLoadFailed={onLoadFailed}
          pointerOffset={pointerOffset}
        />
      </Canvas>
    </div>
  );
};

export default Building3DModel;
