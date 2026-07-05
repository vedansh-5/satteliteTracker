"use client";

import { Star } from "lucide-react";
import { cn } from "@/lib/utils";
import { CATEGORY_COLORS } from "@/types/satellite";
import type { SatelliteMeta } from "@/types/satellite";

interface Props {
  satellite: SatelliteMeta;
  selected: boolean;
  favorite: boolean;
  onSelect: (id: string) => void;
  onToggleFavorite: (id: string) => void;
}

export function SatelliteListItem({
  satellite,
  selected,
  favorite,
  onSelect,
  onToggleFavorite,
}: Props) {
  return (
    <button
      type="button"
      onClick={() => onSelect(satellite.id)}
      className={cn(
        "group flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm transition-colors",
        selected ? "bg-primary/15 text-foreground" : "hover:bg-white/5 text-foreground/85"
      )}
    >
      <span
        className="h-2 w-2 shrink-0 rounded-full"
        style={{ backgroundColor: CATEGORY_COLORS[satellite.category] }}
      />
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium">{satellite.name}</span>
        <span className="block truncate text-xs text-muted-foreground">
          {satellite.country}
        </span>
      </span>
      <span
        role="button"
        tabIndex={-1}
        onClick={(e) => {
          e.stopPropagation();
          onToggleFavorite(satellite.id);
        }}
        className={cn(
          "shrink-0 rounded-md p-1 transition-opacity hover:bg-white/10",
          favorite ? "opacity-100" : "opacity-0 group-hover:opacity-100"
        )}
      >
        <Star
          className={cn(
            "h-3.5 w-3.5",
            favorite ? "fill-amber-400 text-amber-400 opacity-100" : "text-muted-foreground"
          )}
        />
      </span>
    </button>
  );
}
