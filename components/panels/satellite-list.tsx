"use client";

import { useMemo } from "react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { SatelliteListItem } from "@/components/shared/satellite-list-item";
import { useSatelliteStore } from "@/store/satellite-store";
import type { SatelliteMeta } from "@/types/satellite";

const MAX_RESULTS = 300;

export function SatelliteList() {
  const satellitesByCategory = useSatelliteStore((s) => s.satellitesByCategory);
  const visibleCategories = useSatelliteStore((s) => s.visibleCategories);
  const searchQuery = useSatelliteStore((s) => s.searchQuery);
  const selectedId = useSatelliteStore((s) => s.selectedId);
  const favorites = useSatelliteStore((s) => s.favorites);
  const selectSatellite = useSatelliteStore((s) => s.selectSatellite);
  const toggleFavorite = useSatelliteStore((s) => s.toggleFavorite);
  const loadingCategories = useSatelliteStore((s) => s.loadingCategories);

  const { results, total } = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const pool: SatelliteMeta[] = visibleCategories.flatMap(
      (c) => satellitesByCategory[c] ?? []
    );
    const filtered = query
      ? pool.filter((s) => s.name.toLowerCase().includes(query))
      : pool;
    return { results: filtered.slice(0, MAX_RESULTS), total: filtered.length };
  }, [satellitesByCategory, visibleCategories, searchQuery]);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <ScrollArea className="glass-scrollbar min-h-0 flex-1">
        <div className="flex flex-col gap-0.5 pr-2">
          {results.map((sat) => (
            <SatelliteListItem
              key={sat.id}
              satellite={sat}
              selected={sat.id === selectedId}
              favorite={favorites.includes(sat.id)}
              onSelect={selectSatellite}
              onToggleFavorite={toggleFavorite}
            />
          ))}
          {results.length === 0 && loadingCategories.length > 0 && (
            <p className="px-2.5 py-6 text-center text-xs text-muted-foreground">
              Loading satellites…
            </p>
          )}
          {results.length === 0 && loadingCategories.length === 0 && (
            <p className="px-2.5 py-6 text-center text-xs text-muted-foreground">
              No satellites match your search.
            </p>
          )}
        </div>
      </ScrollArea>
      {total > MAX_RESULTS && (
        <p className="px-1 pt-2 text-[11px] text-muted-foreground">
          Showing {MAX_RESULTS} of {total.toLocaleString()} — refine your search to narrow results.
        </p>
      )}
    </div>
  );
}
