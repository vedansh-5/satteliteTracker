/// <reference lib="webworker" />

import { json2satrec, propagate, gstime, eciToGeodetic, degreesLat, degreesLong } from "satellite.js";
import type { SatRec } from "satellite.js";

interface WorkerSatEntry {
  id: string;
  omm: Record<string, unknown>;
}

type InboundMessage =
  | { type: "load"; satellites: WorkerSatEntry[] }
  | { type: "start"; intervalMs: number };

export interface PositionUpdate {
  ids: string[];
  lat: Float32Array;
  lon: Float32Array;
  alt: Float32Array;
}

const satrecs = new Map<string, SatRec>();
let timer: ReturnType<typeof setInterval> | null = null;

function tick() {
  const ids: string[] = [];
  const lat: number[] = [];
  const lon: number[] = [];
  const alt: number[] = [];
  const now = new Date();
  const gmst = gstime(now);

  for (const [id, satrec] of satrecs) {
    const pv = propagate(satrec, now);
    if (!pv) continue;
    const geo = eciToGeodetic(pv.position, gmst);
    ids.push(id);
    lat.push(degreesLat(geo.latitude));
    lon.push(degreesLong(geo.longitude));
    alt.push(geo.height);
  }

  const payload: PositionUpdate = {
    ids,
    lat: Float32Array.from(lat),
    lon: Float32Array.from(lon),
    alt: Float32Array.from(alt),
  };

  (self as unknown as Worker).postMessage(
    { type: "positions", payload },
    [payload.lat.buffer, payload.lon.buffer, payload.alt.buffer]
  );
}

self.onmessage = (event: MessageEvent<InboundMessage>) => {
  const msg = event.data;

  if (msg.type === "load") {
    satrecs.clear();
    for (const entry of msg.satellites) {
      try {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        satrecs.set(entry.id, json2satrec(entry.omm as any));
      } catch {
        // Skip satellites with malformed elements.
      }
    }
  } else if (msg.type === "start") {
    if (timer) clearInterval(timer);
    tick();
    timer = setInterval(tick, msg.intervalMs);
  }
};
