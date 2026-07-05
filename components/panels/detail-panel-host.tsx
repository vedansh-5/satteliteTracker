"use client";

import { AnimatePresence } from "framer-motion";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { useMediaQuery } from "@/hooks/use-media-query";
import { useSatelliteById } from "@/hooks/use-satellite-lookup";
import { useSatelliteStore } from "@/store/satellite-store";
import { SatelliteDetailPanel } from "./satellite-detail-panel";

export function DetailPanelHost() {
  const selectedId = useSatelliteStore((s) => s.selectedId);
  const selectSatellite = useSatelliteStore((s) => s.selectSatellite);
  const selectedSat = useSatelliteById(selectedId);
  const isDesktop = useMediaQuery("(min-width: 768px)");

  if (isDesktop) {
    return (
      <div className="w-96 shrink-0">
        <AnimatePresence mode="wait">
          {selectedSat && <SatelliteDetailPanel key={selectedSat.id} satellite={selectedSat} />}
        </AnimatePresence>
      </div>
    );
  }

  return (
    <Sheet
      open={Boolean(selectedSat)}
      onOpenChange={(open) => {
        if (!open) selectSatellite(null);
      }}
    >
      <SheetContent
        side="bottom"
        showCloseButton={false}
        className="h-[75vh] border-white/10 bg-background/95 p-3 backdrop-blur-xl"
      >
        <SheetTitle className="sr-only">Satellite details</SheetTitle>
        {selectedSat && <SatelliteDetailPanel satellite={selectedSat} />}
      </SheetContent>
    </Sheet>
  );
}
