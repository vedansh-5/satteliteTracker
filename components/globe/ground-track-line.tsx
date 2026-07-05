"use client";

import { Line } from "@react-three/drei";
import { buildTrackSegments } from "@/lib/geo";
import { GLOBE_RADIUS } from "@/lib/constants";
import type { GroundTrackPoint } from "@/types/satellite";

interface Props {
  track: GroundTrackPoint[];
  color?: string;
}

export function GroundTrackLine({ track, color = "#4cc9f0" }: Props) {
  if (track.length < 2) return null;
  const segments = buildTrackSegments(track, () => GLOBE_RADIUS * 1.002);

  return (
    <>
      {segments.map((points, i) => (
        <Line key={i} points={points} color={color} lineWidth={1.5} transparent opacity={0.85} />
      ))}
    </>
  );
}
