import type { SatRec } from "satellite.js";
import type { SatelliteMeta } from "@/types/satellite";
import { buildSatRec } from "./orbital-mechanics";

const cache = new Map<string, SatRec | null>();

export function getSatRec(sat: SatelliteMeta): SatRec | null {
  const cached = cache.get(sat.id);
  if (cached !== undefined) return cached;

  const rec = buildSatRec(sat.omm);
  cache.set(sat.id, rec);
  return rec;
}
