"use client";

import { useEffect, useRef } from "react";
import { useSatelliteStore } from "@/store/satellite-store";
import type { SatelliteMeta } from "@/types/satellite";

export interface PositionsBuffer {
  index: Map<string, number>;
  lat: Float32Array;
  lon: Float32Array;
  alt: Float32Array;
  version: number;
}

const EMPTY_BUFFER: PositionsBuffer = {
  index: new Map(),
  lat: new Float32Array(0),
  lon: new Float32Array(0),
  alt: new Float32Array(0),
  version: 0,
};

// Background swarm propagation runs in a worker at a low tick rate; it is
// not meant to be per-frame smooth (the followed/selected satellite gets
// its own per-frame propagation on the main thread instead).
const TICK_MS = 1500;

export function useSatellitePositions() {
  const satellitesByCategory = useSatelliteStore((s) => s.satellitesByCategory);
  const positionsRef = useRef<PositionsBuffer>(EMPTY_BUFFER);
  const workerRef = useRef<Worker | null>(null);

  useEffect(() => {
    const worker = new Worker(new URL("../lib/propagation-worker.ts", import.meta.url));
    workerRef.current = worker;

    worker.onmessage = (
      event: MessageEvent<{
        type: "positions";
        payload: { ids: string[]; lat: Float32Array; lon: Float32Array; alt: Float32Array };
      }>
    ) => {
      if (event.data.type !== "positions") return;
      const { ids, lat, lon, alt } = event.data.payload;
      const index = new Map<string, number>();
      for (let i = 0; i < ids.length; i++) index.set(ids[i], i);
      positionsRef.current = {
        index,
        lat,
        lon,
        alt,
        version: positionsRef.current.version + 1,
      };
    };

    worker.postMessage({ type: "start", intervalMs: TICK_MS });

    return () => worker.terminate();
  }, []);

  useEffect(() => {
    const all: SatelliteMeta[] = Object.values(satellitesByCategory).flatMap(
      (list) => list ?? []
    );
    workerRef.current?.postMessage({
      type: "load",
      satellites: all.map((s) => ({ id: s.id, omm: s.omm })),
    });
  }, [satellitesByCategory]);

  return positionsRef;
}
