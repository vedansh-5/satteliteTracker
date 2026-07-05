"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import { kmToSceneRadius } from "@/lib/constants";
import { latLonAltToVector3 } from "@/lib/geo";
import { CATEGORY_COLORS } from "@/types/satellite";
import type { SatelliteMeta } from "@/types/satellite";
import type { PositionsBuffer } from "@/hooks/use-satellite-positions";

interface Props {
  satellites: SatelliteMeta[];
  positionsRef: React.MutableRefObject<PositionsBuffer>;
  onSelect: (id: string) => void;
  highlightId: string | null;
}

const DUMMY = new THREE.Object3D();
const HIDDEN_MATRIX = new THREE.Matrix4().makeScale(0, 0, 0);

export function SatelliteField({ satellites, positionsRef, onSelect, highlightId }: Props) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const lastVersion = useRef(-1);
  const ids = useMemo(() => satellites.map((s) => s.id), [satellites]);

  const geometry = useMemo(() => new THREE.SphereGeometry(0.011, 6, 6), []);
  const material = useMemo(
    () => new THREE.MeshBasicMaterial({ toneMapped: false }),
    []
  );

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const color = new THREE.Color();
    satellites.forEach((sat, i) => {
      color.set(CATEGORY_COLORS[sat.category]);
      mesh.setColorAt(i, color);
    });
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    // Hide every instance until the first real position tick lands, so the
    // swarm doesn't flash bunched up at the globe's center.
    for (let i = 0; i < satellites.length; i++) mesh.setMatrixAt(i, HIDDEN_MATRIX);
    mesh.instanceMatrix.needsUpdate = true;
  }, [satellites]);

  useFrame(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const positions = positionsRef.current;
    if (positions.version === lastVersion.current) return;
    lastVersion.current = positions.version;

    for (let i = 0; i < ids.length; i++) {
      const idx = positions.index.get(ids[i]);
      if (idx === undefined) continue;
      const lat = positions.lat[idx];
      const lon = positions.lon[idx];
      const alt = positions.alt[idx];
      const scale = ids[i] === highlightId ? 1.8 : 1;

      latLonAltToVector3(lat, lon, kmToSceneRadius(alt), DUMMY.position);
      DUMMY.scale.setScalar(scale);
      DUMMY.updateMatrix();
      mesh.setMatrixAt(i, DUMMY.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    if (event.instanceId === undefined) return;
    const sat = satellites[event.instanceId];
    if (sat) onSelect(sat.id);
  };

  if (satellites.length === 0) return null;

  return (
    <instancedMesh
      ref={meshRef}
      args={[geometry, material, satellites.length]}
      onClick={handleClick}
    />
  );
}
