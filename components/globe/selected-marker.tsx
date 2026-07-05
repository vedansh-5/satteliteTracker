"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { DoubleSide, type Group } from "three";
import { getPosition } from "@/lib/orbital-mechanics";
import { getSatRec } from "@/lib/satrec-cache";
import { kmToSceneRadius } from "@/lib/constants";
import { latLonAltToVector3 } from "@/lib/geo";
import type { SatelliteMeta } from "@/types/satellite";

interface Props {
  satellite: SatelliteMeta;
  color?: string;
}

export function SelectedMarker({ satellite, color = "#f8fafc" }: Props) {
  const groupRef = useRef<Group>(null);
  const satrec = useMemo(() => getSatRec(satellite), [satellite]);

  useFrame(() => {
    if (!satrec || !groupRef.current) return;
    const pos = getPosition(satrec, new Date());
    if (!pos) return;
    latLonAltToVector3(
      pos.latitude,
      pos.longitude,
      kmToSceneRadius(pos.altitude),
      groupRef.current.position
    );
  });

  return (
    <group ref={groupRef}>
      <mesh>
        <sphereGeometry args={[0.024, 12, 12]} />
        <meshBasicMaterial color={color} toneMapped={false} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.036, 0.046, 32]} />
        <meshBasicMaterial color={color} transparent opacity={0.55} side={DoubleSide} />
      </mesh>
    </group>
  );
}
