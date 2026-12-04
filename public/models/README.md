# 3D Building Model Directory

Place the externally developed building model here as:

    public/models/building.glb

When `building.glb` is present, `src/components/BuildingScene.tsx` can load it via React Three Fiber (`@react-three/fiber`) and `GLTFLoader` (`three/examples/jsm/loaders/GLTFLoader.js`) while preserving the exact same simulation props (`location`, `conditions`, `selectedObjectId`, `scenarioState`, `calmMode`).

If `building.glb` is absent, the application automatically uses the custom architectural SVG environment without errors or failed network requests breaking the UI.
