/// <reference lib="webworker" />

import { buildSatRec, getLookAngles, predictPasses } from "@/lib/orbital-mechanics";
import type { SatRec } from "satellite.js";
import type { Observer, PassPrediction } from "@/types/satellite";

interface WorkerSatEntry {
  id: string;
  omm: Record<string, unknown>;
}

type InboundMessage =
  | { type: "load"; satellites: WorkerSatEntry[] }
  | { type: "query"; requestId: string; observer: Observer; windowHours: number };

export interface OverheadMatch {
  id: string;
  currentlyOverhead: boolean;
  currentElevation: number | null;
  passes: PassPrediction[];
}

type OutboundMessage =
  | { type: "progress"; requestId: string; processed: number; total: number; matches: OverheadMatch[] }
  | { type: "done"; requestId: string; matches: OverheadMatch[] };

const satrecs = new Map<string, SatRec>();

function runQuery(requestId: string, observer: Observer, windowHours: number) {
  const now = new Date();
  const start = new Date(now.getTime() - windowHours * 3600 * 1000);
  const totalHours = windowHours * 2;

  const entries = Array.from(satrecs.entries());
  const matches: OverheadMatch[] = [];

  for (let i = 0; i < entries.length; i++) {
    const [id, satrec] = entries[i];

    // Cheap pre-filter: a satellite's ground track never reaches a latitude
    // beyond min(inclination, 180 - inclination) (plus a margin for the
    // visibility footprint at altitude). Skipping non-candidates here avoids
    // the far more expensive per-timestep pass scan below for orbits (e.g.
    // near-equatorial GEO comms birds) that can never see this location.
    const inclinationDeg = (satrec.inclo * 180) / Math.PI;
    const maxLatitude = Math.min(inclinationDeg, 180 - inclinationDeg) + 8;
    if (Math.abs(observer.latitude) > maxLatitude) continue;

    const nowLook = getLookAngles(satrec, observer, now);
    const currentlyOverhead = !!nowLook && nowLook.elevation >= 0;

    const passes = predictPasses(satrec, observer, {
      start,
      hours: totalHours,
      minElevation: 0,
      coarseStepSeconds: 60,
    });

    if (currentlyOverhead || passes.length > 0) {
      matches.push({
        id,
        currentlyOverhead,
        currentElevation: nowLook?.elevation ?? null,
        passes,
      });
    }

    if ((i + 1) % 500 === 0) {
      post({ type: "progress", requestId, processed: i + 1, total: entries.length, matches });
    }
  }

  post({ type: "done", requestId, matches });
}

function post(message: OutboundMessage) {
  (self as unknown as Worker).postMessage(message);
}

self.onmessage = (event: MessageEvent<InboundMessage>) => {
  const msg = event.data;

  if (msg.type === "load") {
    satrecs.clear();
    for (const entry of msg.satellites) {
      const rec = buildSatRec(entry.omm);
      if (rec) satrecs.set(entry.id, rec);
    }
  } else if (msg.type === "query") {
    runQuery(msg.requestId, msg.observer, msg.windowHours);
  }
};
