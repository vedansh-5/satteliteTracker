"use client";

import { useMemo } from "react";
import { useSatelliteStore } from "@/store/satellite-store";
import type { SatelliteMeta } from "@/types/satellite";

export function useSatelliteById(id: string | null): SatelliteMeta | null {
  const satellitesByCategory = useSatelliteStore((s) => s.satellitesByCategory);

  return useMemo(() => {
    if (!id) return null;
    for (const list of Object.values(satellitesByCategory)) {
      const found = list?.find((s) => s.id === id);
      if (found) return found;
    }
    return null;
  }, [satellitesByCategory, id]);
}
