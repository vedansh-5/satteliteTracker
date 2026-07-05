"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SearchFilterBar } from "./search-filter-bar";
import { SatelliteList } from "./satellite-list";
import { FavoritesList } from "./favorites-list";
import { LiveStatsPanel } from "./live-stats-panel";

export function Sidebar() {
  return (
    <Tabs defaultValue="browse" className="flex h-full min-h-0 flex-col gap-3">
      <TabsList className="w-full">
        <TabsTrigger value="browse">Browse</TabsTrigger>
        <TabsTrigger value="favorites">Favorites</TabsTrigger>
        <TabsTrigger value="stats">Stats</TabsTrigger>
      </TabsList>

      <TabsContent value="browse" className="flex min-h-0 flex-1 flex-col gap-3">
        <SearchFilterBar />
        <SatelliteList />
      </TabsContent>

      <TabsContent value="favorites" className="flex min-h-0 flex-1 flex-col">
        <FavoritesList />
      </TabsContent>

      <TabsContent value="stats" className="min-h-0 flex-1 overflow-y-auto glass-scrollbar">
        <LiveStatsPanel />
      </TabsContent>
    </Tabs>
  );
}
