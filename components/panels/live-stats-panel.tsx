"use client";

import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { useSatelliteStore } from "@/store/satellite-store";
import { CATEGORY_COLORS, CATEGORY_LABELS, type SatelliteCategory } from "@/types/satellite";

const CATEGORIES = Object.keys(CATEGORY_LABELS) as SatelliteCategory[];

export function LiveStatsPanel() {
  const satellitesByCategory = useSatelliteStore((s) => s.satellitesByCategory);
  const loadingCategories = useSatelliteStore((s) => s.loadingCategories);
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const total = CATEGORIES.reduce(
    (sum, c) => sum + (satellitesByCategory[c]?.length ?? 0),
    0
  );

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-white/10 bg-white/5 p-3">
        <p className="text-[11px] uppercase tracking-wide text-muted-foreground">
          Coordinated Universal Time
        </p>
        <p className="mt-1 font-mono text-lg tabular-nums">
          {now ? now.toISOString().slice(11, 19) : "--:--:--"}
          <span className="text-sm text-muted-foreground"> UTC</span>
        </p>
      </div>

      <div className="rounded-xl border border-white/10 bg-white/5 p-3">
        <p className="text-[11px] uppercase tracking-wide text-muted-foreground">
          Satellites Tracked
        </p>
        <p className="mt-1 text-2xl font-semibold tabular-nums">{total.toLocaleString()}</p>
      </div>

      <div className="space-y-1.5">
        {CATEGORIES.map((category) => {
          const count = satellitesByCategory[category]?.length;
          const loading = loadingCategories.includes(category);
          return (
            <div
              key={category}
              className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-sm hover:bg-white/5"
            >
              <span className="flex items-center gap-2">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: CATEGORY_COLORS[category] }}
                />
                {CATEGORY_LABELS[category]}
              </span>
              <Badge variant="secondary" className="tabular-nums">
                {loading ? "…" : (count ?? 0).toLocaleString()}
              </Badge>
            </div>
          );
        })}
      </div>
    </div>
  );
}
