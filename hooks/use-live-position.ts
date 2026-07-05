"use client";

import { useEffect, useState } from "react";
import { getPosition } from "@/lib/orbital-mechanics";
import { getSatRec } from "@/lib/satrec-cache";
import type { SatelliteMeta, SatellitePosition } from "@/types/satellite";

export function useLivePosition(
  sat: SatelliteMeta | null,
  intervalMs = 1000
): SatellitePosition | null {
  const [position, setPosition] = useState<SatellitePosition | null>(null);

  useEffect(() => {
    if (!sat) {
      setPosition(null);
      return;
    }
    const satrec = getSatRec(sat);
    if (!satrec) {
      setPosition(null);
      return;
    }

    function update() {
      setPosition(getPosition(satrec!, new Date()));
    }

    update();
    const id = setInterval(update, intervalMs);
    return () => clearInterval(id);
  }, [sat, intervalMs]);

  return position;
}
