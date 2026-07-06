"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { Header } from "@/components/layout/header";
import { Sidebar } from "@/components/panels/sidebar";
import { DetailPanelHost } from "@/components/panels/detail-panel-host";
import { GlobeControls } from "@/components/panels/globe-controls";
import { ChatPanel } from "@/components/chat/chat-panel";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { useSatelliteData } from "@/hooks/use-satellite-data";
import { useUrlSync } from "@/hooks/use-url-sync";

const SatelliteGlobe = dynamic(() => import("@/components/globe/satellite-globe"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center text-sm text-muted-foreground">
      Loading globe…
    </div>
  ),
});

export function HomeClient() {
  useSatelliteData();
  useUrlSync();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <main className="relative h-dvh w-full overflow-hidden bg-background">
      <div className="absolute inset-0">
        <SatelliteGlobe />
      </div>

      <div className="pointer-events-none absolute inset-0 flex flex-col gap-3 p-3 md:p-4">
        <Header onOpenMenu={() => setMobileMenuOpen(true)} />

        <div className="flex min-h-0 flex-1 justify-between gap-3">
          <aside className="glass-panel pointer-events-auto hidden w-80 shrink-0 rounded-2xl p-3 md:flex md:flex-col">
            <Sidebar />
          </aside>

          <div className="flex-1" />

          <DetailPanelHost />
        </div>

        <div className="pointer-events-none absolute bottom-3 right-3 md:bottom-4 md:right-4">
          <GlobeControls />
        </div>
      </div>

      <ChatPanel />

      <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
        <SheetContent
          side="left"
          className="w-80 border-white/10 bg-background/95 p-3 backdrop-blur-xl"
        >
          <SheetTitle className="sr-only">Browse satellites</SheetTitle>
          <Sidebar />
        </SheetContent>
      </Sheet>
    </main>
  );
}
