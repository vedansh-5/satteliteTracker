"use client";

import { useCallback, useEffect, useRef } from "react";
import { useSatelliteStore } from "@/store/satellite-store";
import type { Observer } from "@/types/satellite";
import type { OverheadMatch } from "@/lib/overhead-query-worker";

interface QueryCallbacks {
  onProgress?: (processed: number, total: number, matches: OverheadMatch[]) => void;
  onDone: (matches: OverheadMatch[]) => void;
}

type WorkerOutboundMessage =
  | { type: "progress"; requestId: string; processed: number; total: number; matches: OverheadMatch[] }
  | { type: "done"; requestId: string; matches: OverheadMatch[] };

export function useOverheadQuery() {
  const satellitesByCategory = useSatelliteStore((s) => s.satellitesByCategory);
  const workerRef = useRef<Worker | null>(null);
  const callbacksRef = useRef<Map<string, QueryCallbacks>>(new Map());

  useEffect(() => {
    const worker = new Worker(new URL("../lib/overhead-query-worker.ts", import.meta.url));
    workerRef.current = worker;

    worker.onmessage = (event: MessageEvent<WorkerOutboundMessage>) => {
      const msg = event.data;
      const callbacks = callbacksRef.current.get(msg.requestId);
      if (!callbacks) return;

      if (msg.type === "progress") {
        callbacks.onProgress?.(msg.processed, msg.total, msg.matches);
      } else {
        callbacks.onDone(msg.matches);
        callbacksRef.current.delete(msg.requestId);
      }
    };

    return () => worker.terminate();
  }, []);

  useEffect(() => {
    const all = Object.values(satellitesByCategory).flatMap((list) => list ?? []);
    workerRef.current?.postMessage({
      type: "load",
      satellites: all.map((s) => ({ id: s.id, omm: s.omm })),
    });
  }, [satellitesByCategory]);

  const query = useCallback((observer: Observer, windowHours: number, callbacks: QueryCallbacks) => {
    const requestId = crypto.randomUUID();
    callbacksRef.current.set(requestId, callbacks);
    workerRef.current?.postMessage({ type: "query", requestId, observer, windowHours });
    return requestId;
  }, []);

  return { query };
}
