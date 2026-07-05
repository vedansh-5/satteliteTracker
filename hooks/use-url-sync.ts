"use client";

import { useEffect, useRef } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useSatelliteStore } from "@/store/satellite-store";

export function useUrlSync() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const hydrated = useRef(false);

  const selectedId = useSatelliteStore((s) => s.selectedId);
  const followId = useSatelliteStore((s) => s.followId);
  const showOrbitPath = useSatelliteStore((s) => s.showOrbitPath);
  const showGroundTrack = useSatelliteStore((s) => s.showGroundTrack);
  const dayNightShading = useSatelliteStore((s) => s.dayNightShading);

  const selectSatellite = useSatelliteStore((s) => s.selectSatellite);
  const setFollow = useSatelliteStore((s) => s.setFollow);
  const setOrbitPath = useSatelliteStore((s) => s.setOrbitPath);
  const setGroundTrack = useSatelliteStore((s) => s.setGroundTrack);
  const setDayNight = useSatelliteStore((s) => s.setDayNight);

  useEffect(() => {
    if (hydrated.current) return;
    hydrated.current = true;

    const sat = searchParams.get("sat");
    if (sat) {
      selectSatellite(sat);
      if (searchParams.get("follow") === "1") setFollow(sat);
    }
    if (searchParams.get("orbit") === "0") setOrbitPath(false);
    if (searchParams.get("track") === "1") setGroundTrack(true);
    if (searchParams.get("night") === "0") setDayNight(false);
    // Intentionally run once on mount to hydrate from the initial URL.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!hydrated.current) return;

    const params = new URLSearchParams();
    if (selectedId) params.set("sat", selectedId);
    if (followId) params.set("follow", "1");
    if (!showOrbitPath) params.set("orbit", "0");
    if (showGroundTrack) params.set("track", "1");
    if (!dayNightShading) params.set("night", "0");

    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }, [
    selectedId,
    followId,
    showOrbitPath,
    showGroundTrack,
    dayNightShading,
    pathname,
    router,
  ]);
}
