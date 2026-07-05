"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Check, Navigation, Radar, Share2, Star, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useSatelliteStore } from "@/store/satellite-store";
import { useLivePosition } from "@/hooks/use-live-position";
import { getSatRec } from "@/lib/satrec-cache";
import { getOrbitalElements } from "@/lib/orbital-mechanics";
import { CATEGORY_COLORS, CATEGORY_LABELS, type SatelliteMeta } from "@/types/satellite";
import { PassPredictions } from "./pass-predictions";

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-2">
      <dt className="text-[10px] uppercase tracking-wide text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 font-mono text-sm tabular-nums">{value}</dd>
    </div>
  );
}

export function SatelliteDetailPanel({ satellite }: { satellite: SatelliteMeta }) {
  const followId = useSatelliteStore((s) => s.followId);
  const setFollow = useSatelliteStore((s) => s.setFollow);
  const favorites = useSatelliteStore((s) => s.favorites);
  const toggleFavorite = useSatelliteStore((s) => s.toggleFavorite);
  const showGroundTrack = useSatelliteStore((s) => s.showGroundTrack);
  const setGroundTrack = useSatelliteStore((s) => s.setGroundTrack);
  const selectSatellite = useSatelliteStore((s) => s.selectSatellite);

  const position = useLivePosition(satellite);
  const elements = useMemo(() => {
    const satrec = getSatRec(satellite);
    return satrec ? getOrbitalElements(satrec) : null;
  }, [satellite]);

  const [copied, setCopied] = useState(false);

  const isFollowing = followId === satellite.id;
  const isFavorite = favorites.includes(satellite.id);

  function handleShare() {
    navigator.clipboard?.writeText(window.location.href).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    });
  }

  function handleClose() {
    selectSatellite(null);
    if (isFollowing) setFollow(null);
  }

  return (
    <motion.div
      initial={{ opacity: 0, x: 24 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 24 }}
      transition={{ type: "spring", stiffness: 260, damping: 28 }}
      className="glass-panel pointer-events-auto flex h-full w-full flex-col overflow-hidden rounded-2xl p-4"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span
              className="h-2 w-2 shrink-0 rounded-full"
              style={{ backgroundColor: CATEGORY_COLORS[satellite.category] }}
            />
            <Badge variant="secondary" className="text-[10px]">
              {CATEGORY_LABELS[satellite.category]}
            </Badge>
          </div>
          <h2 className="mt-1.5 truncate text-lg font-semibold">{satellite.name}</h2>
          <p className="text-xs text-muted-foreground">{satellite.country}</p>
        </div>
        <Button variant="ghost" size="icon" className="shrink-0" onClick={handleClose}>
          <X className="h-4 w-4" />
        </Button>
      </div>

      <Separator className="my-3" />

      <Tabs defaultValue="overview" className="flex min-h-0 flex-1 flex-col gap-3">
        <TabsList className="w-full">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="passes">Passes</TabsTrigger>
        </TabsList>

        <TabsContent
          value="overview"
          className="min-h-0 flex-1 overflow-y-auto glass-scrollbar"
        >
          <dl className="grid grid-cols-2 gap-2.5 text-sm">
            <Stat label="Launch Date" value={satellite.launchDate ?? "Unknown"} />
            <Stat
              label="Altitude"
              value={position ? `${position.altitude.toFixed(0)} km` : "—"}
            />
            <Stat
              label="Velocity"
              value={position ? `${position.velocity.toFixed(2)} km/s` : "—"}
            />
            <Stat
              label="Inclination"
              value={elements ? `${elements.inclination.toFixed(2)}°` : "—"}
            />
            <Stat
              label="Orbit Period"
              value={elements ? `${elements.period.toFixed(1)} min` : "—"}
            />
            <Stat
              label="Eccentricity"
              value={elements ? elements.eccentricity.toFixed(4) : "—"}
            />
            <Stat
              label="Latitude"
              value={position ? `${position.latitude.toFixed(3)}°` : "—"}
            />
            <Stat
              label="Longitude"
              value={position ? `${position.longitude.toFixed(3)}°` : "—"}
            />
          </dl>

          <div className="mt-4 flex flex-wrap gap-2">
            <Button
              size="sm"
              variant={isFollowing ? "default" : "secondary"}
              onClick={() => setFollow(isFollowing ? null : satellite.id)}
            >
              <Navigation className="h-3.5 w-3.5" />
              {isFollowing ? "Following" : "Follow"}
            </Button>
            <Button
              size="sm"
              variant={showGroundTrack ? "default" : "secondary"}
              onClick={() => setGroundTrack(!showGroundTrack)}
            >
              <Radar className="h-3.5 w-3.5" />
              Ground Track
            </Button>
            <Button
              size="sm"
              variant={isFavorite ? "default" : "secondary"}
              onClick={() => toggleFavorite(satellite.id)}
            >
              <Star className="h-3.5 w-3.5" />
              {isFavorite ? "Favorited" : "Favorite"}
            </Button>
            <Button size="sm" variant="secondary" onClick={handleShare}>
              {copied ? <Check className="h-3.5 w-3.5" /> : <Share2 className="h-3.5 w-3.5" />}
              {copied ? "Copied" : "Share"}
            </Button>
          </div>
        </TabsContent>

        <TabsContent value="passes" className="min-h-0 flex-1 overflow-y-auto glass-scrollbar">
          <PassPredictions satellite={satellite} />
        </TabsContent>
      </Tabs>
    </motion.div>
  );
}
