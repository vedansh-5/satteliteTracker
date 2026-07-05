"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Observer, SatelliteCategory, SatelliteMeta } from "@/types/satellite";

const ALL_CATEGORIES: SatelliteCategory[] = [
  "stations",
  "starlink",
  "gps",
  "weather",
  "communications",
];

interface SatelliteStoreState {
  satellitesByCategory: Partial<Record<SatelliteCategory, SatelliteMeta[]>>;
  loadingCategories: SatelliteCategory[];
  loadedCategories: SatelliteCategory[];

  selectedId: string | null;
  followId: string | null;
  searchQuery: string;
  visibleCategories: SatelliteCategory[];

  showOrbitPath: boolean;
  showGroundTrack: boolean;
  dayNightShading: boolean;

  favorites: string[];
  observer: Observer | null;

  cameraAction: { type: "zoomIn" | "zoomOut" | "reset"; nonce: number } | null;

  setCategorySatellites: (category: SatelliteCategory, sats: SatelliteMeta[]) => void;
  setCategoryLoading: (category: SatelliteCategory, loading: boolean) => void;

  selectSatellite: (id: string | null) => void;
  setFollow: (id: string | null) => void;
  setSearchQuery: (query: string) => void;
  toggleCategoryVisible: (category: SatelliteCategory) => void;

  setOrbitPath: (value: boolean) => void;
  setGroundTrack: (value: boolean) => void;
  setDayNight: (value: boolean) => void;

  toggleFavorite: (id: string) => void;
  setObserver: (observer: Observer | null) => void;

  triggerCameraAction: (type: "zoomIn" | "zoomOut" | "reset") => void;
  clearCameraAction: () => void;
}

export const useSatelliteStore = create<SatelliteStoreState>()(
  persist(
    (set) => ({
      satellitesByCategory: {},
      loadingCategories: [],
      loadedCategories: [],

      selectedId: null,
      followId: null,
      searchQuery: "",
      visibleCategories: ALL_CATEGORIES,

      showOrbitPath: true,
      showGroundTrack: false,
      dayNightShading: true,

      favorites: [],
      observer: null,
      cameraAction: null,

      setCategorySatellites: (category, sats) =>
        set((state) => ({
          satellitesByCategory: { ...state.satellitesByCategory, [category]: sats },
          loadedCategories: state.loadedCategories.includes(category)
            ? state.loadedCategories
            : [...state.loadedCategories, category],
        })),

      setCategoryLoading: (category, loading) =>
        set((state) => ({
          loadingCategories: loading
            ? state.loadingCategories.includes(category)
              ? state.loadingCategories
              : [...state.loadingCategories, category]
            : state.loadingCategories.filter((c) => c !== category),
        })),

      selectSatellite: (id) => set({ selectedId: id }),
      setFollow: (id) => set({ followId: id }),
      setSearchQuery: (query) => set({ searchQuery: query }),

      toggleCategoryVisible: (category) =>
        set((state) => ({
          visibleCategories: state.visibleCategories.includes(category)
            ? state.visibleCategories.filter((c) => c !== category)
            : [...state.visibleCategories, category],
        })),

      setOrbitPath: (value) => set({ showOrbitPath: value }),
      setGroundTrack: (value) => set({ showGroundTrack: value }),
      setDayNight: (value) => set({ dayNightShading: value }),

      toggleFavorite: (id) =>
        set((state) => ({
          favorites: state.favorites.includes(id)
            ? state.favorites.filter((f) => f !== id)
            : [...state.favorites, id],
        })),

      setObserver: (observer) => set({ observer }),

      triggerCameraAction: (type) =>
        set((state) => ({
          cameraAction: { type, nonce: (state.cameraAction?.nonce ?? 0) + 1 },
        })),
      clearCameraAction: () => set({ cameraAction: null }),
    }),
    {
      name: "orbit-storage",
      partialize: (state) => ({
        favorites: state.favorites,
        showOrbitPath: state.showOrbitPath,
        dayNightShading: state.dayNightShading,
        observer: state.observer,
      }),
    }
  )
);

export function selectAllSatellites(state: SatelliteStoreState): SatelliteMeta[] {
  return ALL_CATEGORIES.flatMap((c) => state.satellitesByCategory[c] ?? []);
}

export function selectSatelliteById(
  state: SatelliteStoreState,
  id: string | null
): SatelliteMeta | null {
  if (!id) return null;
  for (const category of ALL_CATEGORIES) {
    const found = state.satellitesByCategory[category]?.find((s) => s.id === id);
    if (found) return found;
  }
  return null;
}
