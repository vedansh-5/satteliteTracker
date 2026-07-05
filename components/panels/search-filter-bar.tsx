"use client";

import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { useSatelliteStore } from "@/store/satellite-store";
import { CATEGORY_COLORS, CATEGORY_LABELS, type SatelliteCategory } from "@/types/satellite";

const CATEGORIES = Object.keys(CATEGORY_LABELS) as SatelliteCategory[];

export function SearchFilterBar() {
  const searchQuery = useSatelliteStore((s) => s.searchQuery);
  const setSearchQuery = useSatelliteStore((s) => s.setSearchQuery);
  const visibleCategories = useSatelliteStore((s) => s.visibleCategories);
  const toggleCategoryVisible = useSatelliteStore((s) => s.toggleCategoryVisible);
  const satellitesByCategory = useSatelliteStore((s) => s.satellitesByCategory);

  return (
    <div className="space-y-3">
      <div className="relative">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search satellites…"
          className="h-8 pl-8 text-sm"
        />
      </div>
      <div className="flex flex-wrap gap-1.5">
        {CATEGORIES.map((category) => {
          const active = visibleCategories.includes(category);
          const count = satellitesByCategory[category]?.length;
          return (
            <button
              key={category}
              type="button"
              onClick={() => toggleCategoryVisible(category)}
              className={cn(
                "flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors",
                active
                  ? "border-white/15 bg-white/10 text-foreground"
                  : "border-white/5 bg-transparent text-muted-foreground opacity-50"
              )}
            >
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: CATEGORY_COLORS[category] }}
              />
              {CATEGORY_LABELS[category]}
              {count !== undefined && (
                <span className="text-muted-foreground/70">{count}</span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
