"use client";

import { Line } from "@react-three/drei";
import { buildTrackSegments } from "@/lib/geo";
import { kmToSceneRadius } from "@/lib/constants";
import type { GroundTrackPoint } from "@/types/satellite";

interface Props {
  track: GroundTrackPoint[];
  color?: string;
}

export function OrbitPathLine({ track, color = "#ffffff" }: Props) {
  if (track.length < 2) return null;
  const segments = buildTrackSegments(track, (point) => kmToSceneRadius(point.altitude));

  return (
    <>
      {segments.map((points, i) => (
        <Line key={i} points={points} color={color} lineWidth={1.2} transparent opacity={0.55} />
      ))}
    </>
  );
}
