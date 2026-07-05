"use client";

import { useEffect, useState } from "react";
import { getGroundTrack, getOrbitalElements } from "@/lib/orbital-mechanics";
import { getSatRec } from "@/lib/satrec-cache";
import type { GroundTrackPoint, SatelliteMeta } from "@/types/satellite";

const REFRESH_MS = 60000;

export function useOrbitTrack(sat: SatelliteMeta | null): GroundTrackPoint[] {
  const [track, setTrack] = useState<GroundTrackPoint[]>([]);

  useEffect(() => {
    if (!sat) {
      setTrack([]);
      return;
    }

    function compute() {
      if (!sat) return;
      const satrec = getSatRec(sat);
      if (!satrec) {
        setTrack([]);
        return;
      }
      const { period } = getOrbitalElements(satrec);
      setTrack(getGroundTrack(satrec, new Date(), period, 180));
    }

    compute();
    const interval = setInterval(compute, REFRESH_MS);
    return () => clearInterval(interval);
  }, [sat]);

  return track;
}
