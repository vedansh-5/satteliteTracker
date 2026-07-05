"use client";

import { useMemo } from "react";
import { GLOBE_RADIUS } from "@/lib/constants";
import { latLonAltToVector3 } from "@/lib/geo";
import type { Observer } from "@/types/satellite";

export function ObserverMarker({ observer }: { observer: Observer }) {
  const position = useMemo(
    () => latLonAltToVector3(observer.latitude, observer.longitude, GLOBE_RADIUS * 1.005),
    [observer.latitude, observer.longitude]
  );

  return (
    <mesh position={position}>
      <coneGeometry args={[0.02, 0.05, 16]} />
      <meshBasicMaterial color="#ffd166" toneMapped={false} />
    </mesh>
  );
}
