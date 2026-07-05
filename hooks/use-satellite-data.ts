"use client";

import { useEffect, useRef } from "react";
import { useSatelliteStore } from "@/store/satellite-store";
import type { SatelliteCategory, SatelliteMeta } from "@/types/satellite";

// Smaller catalogs first so the globe populates quickly; Starlink (thousands
// of objects) loads last in the background.
const LOAD_ORDER: SatelliteCategory[] = [
  "stations",
  "gps",
  "weather",
  "communications",
  "starlink",
];

export function useSatelliteData() {
  const setCategorySatellites = useSatelliteStore((s) => s.setCategorySatellites);
  const setCategoryLoading = useSatelliteStore((s) => s.setCategoryLoading);
  const startedRef = useRef(false);

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;

    let cancelled = false;

    async function loadAll() {
      for (const category of LOAD_ORDER) {
        if (cancelled) return;
        setCategoryLoading(category, true);
        try {
          const res = await fetch(`/api/satellites?category=${category}`);
          if (!res.ok) throw new Error("bad response");
          const data: { satellites: SatelliteMeta[] } = await res.json();
          if (!cancelled) {
            setCategorySatellites(category, data.satellites);
          }
        } catch {
          // A single category failing shouldn't block the rest from loading.
        } finally {
          if (!cancelled) setCategoryLoading(category, false);
        }
      }
    }

    loadAll();

    return () => {
      cancelled = true;
    };
  }, [setCategorySatellites, setCategoryLoading]);
}
