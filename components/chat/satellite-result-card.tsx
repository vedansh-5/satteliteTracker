"use client";

import { useSatelliteById } from "@/hooks/use-satellite-lookup";
import { useSatelliteStore } from "@/store/satellite-store";
import { CATEGORY_COLORS } from "@/types/satellite";
import type { OverheadMatch } from "@/lib/overhead-query-worker";
import { cn } from "@/lib/utils";

function formatDuration(ms: number): string {
  const totalMinutes = Math.round(Math.abs(ms) / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0) return `${minutes}m`;
  return `${hours}h ${minutes}m`;
}

function describeStatus(match: OverheadMatch): string {
  if (match.currentlyOverhead) {
    const elevation = match.currentElevation !== null ? Math.round(match.currentElevation) : null;
    return elevation !== null ? `Overhead now — ${elevation}° elevation` : "Overhead now";
  }

  const now = Date.now();
  const upcoming = match.passes
    .filter((p) => new Date(p.aos).getTime() > now)
    .sort((a, b) => new Date(a.aos).getTime() - new Date(b.aos).getTime())[0];
  if (upcoming) {
    const inMs = new Date(upcoming.aos).getTime() - now;
    return `Next pass in ${formatDuration(inMs)} — peaks at ${Math.round(upcoming.maxElevation)}°`;
  }

  const past = match.passes
    .filter((p) => new Date(p.los).getTime() <= now)
    .sort((a, b) => new Date(b.los).getTime() - new Date(a.los).getTime())[0];
  if (past) {
    const agoMs = now - new Date(past.los).getTime();
    return `Last pass ${formatDuration(agoMs)} ago — peaked at ${Math.round(past.maxElevation)}°`;
  }

  return "No pass in this window";
}

export function SatelliteResultCard({ match }: { match: OverheadMatch }) {
  const satellite = useSatelliteById(match.id);
  const selectedId = useSatelliteStore((s) => s.selectedId);
  const selectSatellite = useSatelliteStore((s) => s.selectSatellite);

  if (!satellite) return null;
  const selected = selectedId === satellite.id;

  return (
    <button
      type="button"
      onClick={() => selectSatellite(satellite.id)}
      className={cn(
        "flex w-full flex-col gap-0.5 rounded-lg px-2.5 py-2 text-left text-sm transition-colors",
        selected ? "bg-primary/15 text-foreground" : "hover:bg-white/5 text-foreground/85"
      )}
    >
      <span className="flex items-center gap-2">
        <span
          className="h-2 w-2 shrink-0 rounded-full"
          style={{ backgroundColor: CATEGORY_COLORS[satellite.category] }}
        />
        <span className="min-w-0 flex-1 truncate font-medium">{satellite.name}</span>
      </span>
      <span
        className={cn(
          "pl-4 text-xs",
          match.currentlyOverhead ? "text-primary" : "text-muted-foreground"
        )}
      >
        {describeStatus(match)}
      </span>
    </button>
  );
}
