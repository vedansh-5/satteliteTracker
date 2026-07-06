"use client";

import { Minus, MoonStar, Plus, RotateCcw, Route, Sparkles, Waypoints } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { useSatelliteStore } from "@/store/satellite-store";
import { useChatStore } from "@/store/chat-store";

function ControlButton({
  label,
  active,
  onClick,
  children,
}: {
  label: string;
  active?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          type="button"
          size="icon"
          variant="ghost"
          aria-label={label}
          onClick={onClick}
          className={cn("h-8 w-8", active && "bg-primary/20 text-primary")}
        >
          {children}
        </Button>
      </TooltipTrigger>
      <TooltipContent side="left">{label}</TooltipContent>
    </Tooltip>
  );
}

export function GlobeControls() {
  const showOrbitPath = useSatelliteStore((s) => s.showOrbitPath);
  const setOrbitPath = useSatelliteStore((s) => s.setOrbitPath);
  const showGroundTrack = useSatelliteStore((s) => s.showGroundTrack);
  const setGroundTrack = useSatelliteStore((s) => s.setGroundTrack);
  const dayNightShading = useSatelliteStore((s) => s.dayNightShading);
  const setDayNight = useSatelliteStore((s) => s.setDayNight);
  const triggerCameraAction = useSatelliteStore((s) => s.triggerCameraAction);
  const chatOpen = useChatStore((s) => s.panelOpen);
  const setChatOpen = useChatStore((s) => s.setPanelOpen);

  return (
    <div className="glass-panel pointer-events-auto flex flex-col gap-1 rounded-xl p-1">
      <ControlButton
        label="Ask Orbit about a location"
        active={chatOpen}
        onClick={() => setChatOpen(!chatOpen)}
      >
        <Sparkles className="h-4 w-4" />
      </ControlButton>
      <Separator className="my-0.5" />
      <ControlButton label="Zoom in" onClick={() => triggerCameraAction("zoomIn")}>
        <Plus className="h-4 w-4" />
      </ControlButton>
      <ControlButton label="Zoom out" onClick={() => triggerCameraAction("zoomOut")}>
        <Minus className="h-4 w-4" />
      </ControlButton>
      <ControlButton label="Reset view" onClick={() => triggerCameraAction("reset")}>
        <RotateCcw className="h-4 w-4" />
      </ControlButton>
      <Separator className="my-0.5" />
      <ControlButton
        label="Toggle orbit path"
        active={showOrbitPath}
        onClick={() => setOrbitPath(!showOrbitPath)}
      >
        <Route className="h-4 w-4" />
      </ControlButton>
      <ControlButton
        label="Toggle ground track"
        active={showGroundTrack}
        onClick={() => setGroundTrack(!showGroundTrack)}
      >
        <Waypoints className="h-4 w-4" />
      </ControlButton>
      <ControlButton
        label="Toggle day / night shading"
        active={dayNightShading}
        onClick={() => setDayNight(!dayNightShading)}
      >
        <MoonStar className="h-4 w-4" />
      </ControlButton>
    </div>
  );
}
