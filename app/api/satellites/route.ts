import { NextRequest, NextResponse } from "next/server";
import {
  CELESTRAK_GROUPS,
  fetchAllSatellites,
  fetchSatellitesByCategory,
} from "@/lib/celestrak";
import type { SatelliteCategory } from "@/types/satellite";

export const revalidate = 3600;

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const category = searchParams.get("category") as SatelliteCategory | null;

  try {
    if (category) {
      if (!(category in CELESTRAK_GROUPS)) {
        return NextResponse.json({ error: "Invalid category" }, { status: 400 });
      }
      const satellites = await fetchSatellitesByCategory(category);
      return NextResponse.json({ satellites });
    }

    const satellites = await fetchAllSatellites();
    return NextResponse.json({ satellites });
  } catch {
    return NextResponse.json(
      { error: "Failed to fetch satellite data from CelesTrak" },
      { status: 502 }
    );
  }
}
