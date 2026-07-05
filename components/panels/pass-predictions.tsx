"use client";

import { useState, useTransition } from "react";
import { LocateFixed, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { predictPasses } from "@/lib/orbital-mechanics";
import { getSatRec } from "@/lib/satrec-cache";
import { useSatelliteStore } from "@/store/satellite-store";
import type { PassPrediction, SatelliteMeta } from "@/types/satellite";

function formatTime(iso: string) {
  return new Date(iso).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatDuration(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  return `${m}m ${s}s`;
}

export function PassPredictions({ satellite }: { satellite: SatelliteMeta }) {
  const observer = useSatelliteStore((s) => s.observer);
  const setObserver = useSatelliteStore((s) => s.setObserver);
  const [lat, setLat] = useState(observer?.latitude?.toString() ?? "");
  const [lon, setLon] = useState(observer?.longitude?.toString() ?? "");
  const [passes, setPasses] = useState<PassPrediction[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function useMyLocation() {
    if (!navigator.geolocation) {
      setError("Geolocation isn't available in this browser.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLat(pos.coords.latitude.toFixed(4));
        setLon(pos.coords.longitude.toFixed(4));
      },
      () => setError("Couldn't get your location. Enter coordinates manually.")
    );
  }

  function handlePredict() {
    const latitude = Number(lat);
    const longitude = Number(lon);
    if (Number.isNaN(latitude) || Number.isNaN(longitude)) {
      setError("Enter valid latitude and longitude values.");
      return;
    }
    setError(null);
    const nextObserver = { latitude, longitude, altitude: 0 };
    setObserver(nextObserver);

    startTransition(() => {
      const satrec = getSatRec(satellite);
      if (!satrec) {
        setError("Orbital data unavailable for this satellite.");
        return;
      }
      const result = predictPasses(satrec, nextObserver, {
        hours: 72,
        minElevation: 10,
      });
      setPasses(result);
    });
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-1">
          <Label htmlFor="pass-lat" className="text-[11px] text-muted-foreground">
            Latitude
          </Label>
          <Input
            id="pass-lat"
            value={lat}
            onChange={(e) => setLat(e.target.value)}
            placeholder="e.g. 40.7128"
            className="h-8 text-sm"
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="pass-lon" className="text-[11px] text-muted-foreground">
            Longitude
          </Label>
          <Input
            id="pass-lon"
            value={lon}
            onChange={(e) => setLon(e.target.value)}
            placeholder="e.g. -74.0060"
            className="h-8 text-sm"
          />
        </div>
      </div>

      <div className="flex gap-2">
        <Button size="sm" variant="secondary" onClick={useMyLocation} className="flex-1">
          <LocateFixed className="h-3.5 w-3.5" />
          Use My Location
        </Button>
        <Button size="sm" onClick={handlePredict} disabled={isPending} className="flex-1">
          {isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
          Predict Passes
        </Button>
      </div>

      {error && <p className="text-xs text-destructive">{error}</p>}

      {passes && (
        <div className="flex flex-col gap-2">
          {passes.length === 0 && (
            <p className="text-xs text-muted-foreground">
              No passes above 10° elevation in the next 72 hours from this location.
            </p>
          )}
          {passes.map((pass, i) => (
            <div
              key={i}
              className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs"
            >
              <div className="flex items-center justify-between">
                <span className="font-medium">{formatTime(pass.aos)}</span>
                <span className="text-muted-foreground">{formatDuration(pass.duration)}</span>
              </div>
              <div className="mt-1 flex items-center justify-between text-muted-foreground">
                <span>Max elevation {pass.maxElevation.toFixed(0)}°</span>
                <span>
                  Az {pass.startAzimuth.toFixed(0)}° → {pass.endAzimuth.toFixed(0)}°
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
