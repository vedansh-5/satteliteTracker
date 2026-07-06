"use client";

import { useRef, useState } from "react";
import { PanelBottom, PanelLeft, PanelRight, Send, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { useChatStore, type ChatDock } from "@/store/chat-store";
import { useSatelliteStore } from "@/store/satellite-store";
import { useOverheadQuery } from "@/hooks/use-overhead-query";
import type { OverheadMatch } from "@/lib/overhead-query-worker";
import { SatelliteResultCard } from "@/components/chat/satellite-result-card";

interface ResultsPayload {
  locationName: string;
  windowHours: number;
  matches: OverheadMatch[];
  processed: number;
  total: number;
  complete: boolean;
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  results?: ResultsPayload;
}

const DROP_ZONE_THRESHOLD = 56;
const MIN_WIDTH = 300;
const MAX_WIDTH = 720;
const MIN_HEIGHT = 320;
const MAX_HEIGHT = 820;

function computeDropZone(x: number, y: number): ChatDock | null {
  if (typeof window === "undefined") return null;
  if (x < DROP_ZONE_THRESHOLD) return "left";
  if (x > window.innerWidth - DROP_ZONE_THRESHOLD) return "right";
  if (y > window.innerHeight - DROP_ZONE_THRESHOLD) return "bottom";
  return null;
}

function sortMatches(matches: OverheadMatch[]): OverheadMatch[] {
  const now = Date.now();
  const score = (m: OverheadMatch) => {
    if (m.currentlyOverhead) return -1000 - (m.currentElevation ?? 0);
    const upcoming = m.passes
      .filter((p) => new Date(p.aos).getTime() > now)
      .sort((a, b) => new Date(a.aos).getTime() - new Date(b.aos).getTime())[0];
    if (upcoming) return new Date(upcoming.aos).getTime() - now;
    const past = m.passes
      .filter((p) => new Date(p.los).getTime() <= now)
      .sort((a, b) => new Date(b.los).getTime() - new Date(a.los).getTime())[0];
    return past ? 1e15 + (now - new Date(past.los).getTime()) : Infinity;
  };
  return [...matches].sort((a, b) => score(a) - score(b));
}

export function ChatPanel() {
  const panelOpen = useChatStore((s) => s.panelOpen);
  const setPanelOpen = useChatStore((s) => s.setPanelOpen);
  const dock = useChatStore((s) => s.dock);
  const setDock = useChatStore((s) => s.setDock);
  const floatPosition = useChatStore((s) => s.floatPosition);
  const setFloatPosition = useChatStore((s) => s.setFloatPosition);
  const floatSize = useChatStore((s) => s.floatSize);
  const setFloatSize = useChatStore((s) => s.setFloatSize);

  const { query } = useOverheadQuery();

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);

  const [liveFloatPos, setLiveFloatPos] = useState<{ x: number; y: number } | null>(null);
  const [liveFloatSize, setLiveFloatSize] = useState<{ width: number; height: number } | null>(null);
  const [activeDropZone, setActiveDropZone] = useState<ChatDock | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const dragOffsetRef = useRef({ x: 0, y: 0 });

  if (!panelOpen) return null;

  function updateMessage(id: string, patch: Partial<ChatMessage>) {
    setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, ...patch } : m)));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const text = input.trim();
    if (!text || sending) return;
    setInput("");
    setSending(true);

    setMessages((prev) => [...prev, { id: crypto.randomUUID(), role: "user", content: text }]);
    const assistantId = crypto.randomUUID();
    setMessages((prev) => [...prev, { id: assistantId, role: "assistant", content: "Thinking…" }]);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text }),
      });
      const data = await res.json();

      if (!res.ok || data.error) {
        updateMessage(assistantId, { content: data.error || "Something went wrong." });
        return;
      }

      if (data.intent !== "location_query" || !data.location) {
        updateMessage(assistantId, { content: data.reply });
        return;
      }

      const stillLoading = useSatelliteStore.getState().loadingCategories.length > 0;
      updateMessage(assistantId, {
        content: stillLoading
          ? `${data.reply} (still loading part of the satellite catalog, so results may be incomplete)`
          : data.reply,
        results: {
          locationName: data.location.displayName,
          windowHours: data.windowHours,
          matches: [],
          processed: 0,
          total: 0,
          complete: false,
        },
      });

      query(
        { latitude: data.location.latitude, longitude: data.location.longitude, altitude: 0 },
        data.windowHours,
        {
          onProgress: (processed, total, matches) => {
            updateMessage(assistantId, {
              results: {
                locationName: data.location.displayName,
                windowHours: data.windowHours,
                matches: sortMatches(matches),
                processed,
                total,
                complete: false,
              },
            });
          },
          onDone: (matches) => {
            updateMessage(assistantId, {
              results: {
                locationName: data.location.displayName,
                windowHours: data.windowHours,
                matches: sortMatches(matches),
                processed: matches.length,
                total: matches.length,
                complete: true,
              },
            });
          },
        }
      );
    } catch {
      updateMessage(assistantId, { content: "Couldn't reach the server. Try again." });
    } finally {
      setSending(false);
    }
  }

  function onTitlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (e.button !== 0) return;
    const rect = panelRef.current?.getBoundingClientRect();
    if (!rect) return;

    if (dock !== "floating") {
      setFloatSize({ width: rect.width, height: rect.height });
      setDock("floating");
    }

    const rectWidth = rect.width;
    const rectHeight = rect.height;
    dragOffsetRef.current = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    setLiveFloatPos({ x: rect.left, y: rect.top });

    function onMove(ev: PointerEvent) {
      const x = ev.clientX - dragOffsetRef.current.x;
      const y = ev.clientY - dragOffsetRef.current.y;
      setLiveFloatPos({ x, y });
      setActiveDropZone(computeDropZone(ev.clientX, ev.clientY));
    }

    function onUp(ev: PointerEvent) {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);

      const zone = computeDropZone(ev.clientX, ev.clientY);
      if (zone) {
        setDock(zone);
      } else {
        const x = ev.clientX - dragOffsetRef.current.x;
        const y = ev.clientY - dragOffsetRef.current.y;
        const maxX = window.innerWidth - rectWidth - 8;
        const maxY = window.innerHeight - rectHeight - 8;
        setFloatPosition({ x: Math.min(Math.max(x, 8), Math.max(8, maxX)), y: Math.min(Math.max(y, 8), Math.max(8, maxY)) });
      }
      setLiveFloatPos(null);
      setActiveDropZone(null);
    }

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  }

  function onResizePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    e.stopPropagation();
    const rect = panelRef.current?.getBoundingClientRect();
    if (!rect) return;
    const startX = e.clientX;
    const startY = e.clientY;
    const startWidth = rect.width;
    const startHeight = rect.height;

    function compute(ev: PointerEvent) {
      const width = Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, startWidth + (ev.clientX - startX)));
      const height = Math.min(MAX_HEIGHT, Math.max(MIN_HEIGHT, startHeight + (ev.clientY - startY)));
      return { width, height };
    }

    function onMove(ev: PointerEvent) {
      setLiveFloatSize(compute(ev));
    }
    function onUp(ev: PointerEvent) {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      setFloatSize(compute(ev));
      setLiveFloatSize(null);
    }

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  }

  const renderPos = liveFloatPos ?? floatPosition;
  const renderSize = liveFloatSize ?? floatSize;
  const isDragging = liveFloatPos !== null;

  const style: React.CSSProperties =
    dock === "left"
      ? { left: 12, top: 84, bottom: 12, width: 360 }
      : dock === "right"
        ? { right: 12, top: 84, bottom: 12, width: 360 }
        : dock === "bottom"
          ? { left: 12, right: 12, bottom: 12, height: 320 }
          : { left: renderPos.x, top: renderPos.y, width: renderSize.width, height: renderSize.height };

  return (
    <>
      {isDragging && (
        <>
          <div
            className={cn(
              "pointer-events-none fixed inset-y-0 left-0 z-50 w-28 border-r-2 border-primary/0 bg-primary/0 transition-colors",
              activeDropZone === "left" && "border-primary/60 bg-primary/10"
            )}
          />
          <div
            className={cn(
              "pointer-events-none fixed inset-y-0 right-0 z-50 w-28 border-l-2 border-primary/0 bg-primary/0 transition-colors",
              activeDropZone === "right" && "border-primary/60 bg-primary/10"
            )}
          />
          <div
            className={cn(
              "pointer-events-none fixed inset-x-0 bottom-0 z-50 h-28 border-t-2 border-primary/0 bg-primary/0 transition-colors",
              activeDropZone === "bottom" && "border-primary/60 bg-primary/10"
            )}
          />
        </>
      )}

      <div
        ref={panelRef}
        style={{ position: "fixed", zIndex: 40, ...style }}
        className="glass-panel pointer-events-auto flex flex-col rounded-2xl"
      >
        <div
          onPointerDown={onTitlePointerDown}
          className="flex cursor-grab select-none items-center gap-2 rounded-t-2xl border-b border-white/10 px-3 py-2 active:cursor-grabbing"
        >
          <Sparkles className="h-3.5 w-3.5 text-primary" />
          <span className="flex-1 text-sm font-semibold">Ask Orbit</span>
          <Button
            type="button"
            size="icon"
            variant="ghost"
            className={cn("h-6 w-6", dock === "left" && "bg-primary/20 text-primary")}
            onClick={() => setDock("left")}
          >
            <PanelLeft className="h-3.5 w-3.5" />
          </Button>
          <Button
            type="button"
            size="icon"
            variant="ghost"
            className={cn("h-6 w-6", dock === "bottom" && "bg-primary/20 text-primary")}
            onClick={() => setDock("bottom")}
          >
            <PanelBottom className="h-3.5 w-3.5" />
          </Button>
          <Button
            type="button"
            size="icon"
            variant="ghost"
            className={cn("h-6 w-6", dock === "right" && "bg-primary/20 text-primary")}
            onClick={() => setDock("right")}
          >
            <PanelRight className="h-3.5 w-3.5" />
          </Button>
          <Button
            type="button"
            size="icon"
            variant="ghost"
            className="h-6 w-6"
            onClick={() => setPanelOpen(false)}
          >
            <X className="h-3.5 w-3.5" />
          </Button>
        </div>

        <ScrollArea className="glass-scrollbar min-h-0 flex-1">
          <div className="flex flex-col gap-3 p-3">
            {messages.length === 0 && (
              <p className="px-1 text-xs text-muted-foreground">
                Ask things like &ldquo;what&apos;s flying over Uttarakhand, India right now?&rdquo;
              </p>
            )}
            {messages.map((m) => (
              <div key={m.id} className={cn("flex flex-col gap-1.5", m.role === "user" && "items-end")}>
                <div
                  className={cn(
                    "max-w-[92%] rounded-xl px-3 py-1.5 text-sm",
                    m.role === "user" ? "bg-primary/20 text-foreground" : "bg-white/5 text-foreground/90"
                  )}
                >
                  {m.content}
                </div>
                {m.results && (
                  <div className="w-full rounded-xl bg-white/[0.03] p-1.5">
                    {!m.results.complete && (
                      <p className="px-1.5 py-1 text-xs text-muted-foreground">
                        Crunching orbital data
                        {m.results.total > 0 ? ` — ${m.results.processed}/${m.results.total} checked` : "…"}
                      </p>
                    )}
                    {m.results.complete && m.results.matches.length === 0 && (
                      <p className="px-1.5 py-1 text-xs text-muted-foreground">
                        Nothing found over {m.results.locationName} in this window.
                      </p>
                    )}
                    {m.results.matches.map((match) => (
                      <SatelliteResultCard key={match.id} match={match} />
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </ScrollArea>

        <form onSubmit={handleSubmit} className="flex items-center gap-2 border-t border-white/10 p-2">
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about a location…"
            className="h-8 flex-1 text-sm"
          />
          <Button type="submit" size="icon" className="h-8 w-8 shrink-0" disabled={sending || !input.trim()}>
            <Send className="h-3.5 w-3.5" />
          </Button>
        </form>

        {dock === "floating" && (
          <div
            onPointerDown={onResizePointerDown}
            className="absolute bottom-0 right-0 h-4 w-4 cursor-nwse-resize touch-none"
          />
        )}
      </div>
    </>
  );
}
