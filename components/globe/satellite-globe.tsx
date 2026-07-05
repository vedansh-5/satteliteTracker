"use client";

import { Suspense, useMemo } from "react";
import { Canvas } from "@react-three/fiber";
import { Stars } from "@react-three/drei";
import { useSatelliteStore } from "@/store/satellite-store";
import { useSatellitePositions } from "@/hooks/use-satellite-positions";
import { useOrbitTrack } from "@/hooks/use-orbit-track";
import { useSatelliteById } from "@/hooks/use-satellite-lookup";
import { Earth } from "./earth";
import { Atmosphere } from "./atmosphere";
import { SatelliteField } from "./satellite-field";
import { OrbitPathLine } from "./orbit-path-line";
import { GroundTrackLine } from "./ground-track-line";
import { SelectedMarker } from "./selected-marker";
import { ObserverMarker } from "./observer-marker";
import { CameraRig } from "./camera-rig";
import { GLOBE_RADIUS } from "@/lib/constants";

function SatelliteGlobe() {
  const satellitesByCategory = useSatelliteStore((s) => s.satellitesByCategory);
  const visibleCategories = useSatelliteStore((s) => s.visibleCategories);
  const selectedId = useSatelliteStore((s) => s.selectedId);
  const followId = useSatelliteStore((s) => s.followId);
  const showOrbitPath = useSatelliteStore((s) => s.showOrbitPath);
  const showGroundTrack = useSatelliteStore((s) => s.showGroundTrack);
  const dayNightShading = useSatelliteStore((s) => s.dayNightShading);
  const observer = useSatelliteStore((s) => s.observer);
  const selectSatellite = useSatelliteStore((s) => s.selectSatellite);

  const positionsRef = useSatellitePositions();

  const visibleSatellites = useMemo(
    () => visibleCategories.flatMap((c) => satellitesByCategory[c] ?? []),
    [satellitesByCategory, visibleCategories]
  );

  const selectedSat = useSatelliteById(selectedId);
  const followSat = useSatelliteById(followId);

  const track = useOrbitTrack(selectedSat);

  return (
    <Canvas
      camera={{ position: [0, 1.2, GLOBE_RADIUS * 3.2], fov: 45, near: 0.01, far: 300 }}
      gl={{ antialias: true }}
      dpr={[1, 2]}
    >
      <color attach="background" args={["#02040a"]} />
      <ambientLight intensity={0.6} />
      <directionalLight position={[5, 2, 5]} intensity={1.2} />
      <Stars radius={120} depth={40} count={4000} factor={3} fade speed={0.5} />
      <Suspense fallback={null}>
        <Earth dayNightShading={dayNightShading} />
      </Suspense>
      <Atmosphere />
      <SatelliteField
        satellites={visibleSatellites}
        positionsRef={positionsRef}
        onSelect={selectSatellite}
        highlightId={selectedId}
      />
      {showOrbitPath && <OrbitPathLine track={track} />}
      {showGroundTrack && <GroundTrackLine track={track} />}
      {selectedSat && <SelectedMarker satellite={selectedSat} />}
      {observer && <ObserverMarker observer={observer} />}
      <CameraRig followSat={followSat} />
    </Canvas>
  );
}

export default SatelliteGlobe;
export { SatelliteGlobe };
