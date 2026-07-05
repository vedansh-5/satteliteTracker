"use client";

import { useMemo } from "react";
import { Star } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { SatelliteListItem } from "@/components/shared/satellite-list-item";
import { useSatelliteStore } from "@/store/satellite-store";
import type { SatelliteMeta } from "@/types/satellite";

export function FavoritesList() {
  const satellitesByCategory = useSatelliteStore((s) => s.satellitesByCategory);
  const favorites = useSatelliteStore((s) => s.favorites);
  const selectedId = useSatelliteStore((s) => s.selectedId);
  const selectSatellite = useSatelliteStore((s) => s.selectSatellite);
  const toggleFavorite = useSatelliteStore((s) => s.toggleFavorite);

  const favoriteSats = useMemo(() => {
    const all: SatelliteMeta[] = Object.values(satellitesByCategory).flatMap(
      (list) => list ?? []
    );
    const byId = new Map(all.map((s) => [s.id, s]));
    return favorites.map((id) => byId.get(id)).filter((s): s is SatelliteMeta => Boolean(s));
  }, [satellitesByCategory, favorites]);

  if (favoriteSats.length === 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-2 px-4 text-center text-muted-foreground">
        <Star className="h-6 w-6 opacity-40" />
        <p className="text-xs">
          Star a satellite from the browse list to pin it here for quick access.
        </p>
      </div>
    );
  }

  return (
    <ScrollArea className="glass-scrollbar min-h-0 flex-1">
      <div className="flex flex-col gap-0.5 pr-2">
        {favoriteSats.map((sat) => (
          <SatelliteListItem
            key={sat.id}
            satellite={sat}
            selected={sat.id === selectedId}
            favorite
            onSelect={selectSatellite}
            onToggleFavorite={toggleFavorite}
          />
        ))}
      </div>
    </ScrollArea>
  );
}
