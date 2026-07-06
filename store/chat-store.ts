"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export type ChatDock = "left" | "right" | "bottom" | "floating";

interface ChatStoreState {
  panelOpen: boolean;
  dock: ChatDock;
  floatPosition: { x: number; y: number };
  floatSize: { width: number; height: number };

  setPanelOpen: (open: boolean) => void;
  setDock: (dock: ChatDock) => void;
  setFloatPosition: (pos: { x: number; y: number }) => void;
  setFloatSize: (size: { width: number; height: number }) => void;
}

export const useChatStore = create<ChatStoreState>()(
  persist(
    (set) => ({
      panelOpen: false,
      dock: "floating",
      floatPosition: { x: 24, y: 96 },
      floatSize: { width: 380, height: 480 },

      setPanelOpen: (open) => set({ panelOpen: open }),
      setDock: (dock) => set({ dock }),
      setFloatPosition: (pos) => set({ floatPosition: pos }),
      setFloatSize: (size) => set({ floatSize: size }),
    }),
    {
      name: "orbit-chat-storage",
      partialize: (state) => ({
        dock: state.dock,
        floatPosition: state.floatPosition,
        floatSize: state.floatSize,
      }),
    }
  )
);
