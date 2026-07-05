# Orbit

A real-time satellite tracker: an interactive 3D globe showing the ISS, Starlink, GPS, weather, and communications satellites orbiting Earth, powered by live TLE data from [CelesTrak](https://celestrak.org) and SGP4 propagation.

**Live app:** https://satellitetracker-rust.vercel.app
**Repo:** https://github.com/vedansh-5/satteliteTracker

## Stack

- Next.js 15 (App Router) + TypeScript
- Tailwind CSS + shadcn/ui
- Three.js + `@react-three/fiber`/`drei` for the globe, `satellite.js` for orbital mechanics
- Zustand for app state, Framer Motion for UI motion
- A Web Worker propagates the full satellite swarm off the main thread; the selected/followed satellite gets smooth per-frame propagation on the main thread

## Getting started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). No API keys or environment variables are required — satellite data is fetched live from CelesTrak's public endpoints and cached in-memory on the server.

## Architecture

### Data flow

1. **`/api/satellites?category=<stations|starlink|gps|weather|communications>`** (`app/api/satellites/route.ts`) proxies CelesTrak's GP (Orbit Mean-Elements Message, JSON) endpoint per category, and enriches each record with country/launch date from CelesTrak's SATCAT file.
   - `lib/celestrak.ts` fetches both sources and caches them **in-memory on the server** (`Map` + TTL: 2h for GP data, 24h for SATCAT), with in-flight de-duping so concurrent requests share one fetch. This exists because SATCAT is ~9MB — over Next's 2MB fetch-cache limit — so Next's own `fetch` cache silently no-ops on it; without a manual cache every request would re-download and re-parse the whole file.
2. **`hooks/use-satellite-data.ts`** fetches categories client-side in size order (stations → gps → weather → communications → starlink last, since Starlink alone is ~10,700 objects) and populates the Zustand store as each arrives, so the globe and sidebar populate progressively instead of blocking on the largest catalog.
3. Each `SatelliteMeta` carries the raw OMM JSON. `lib/satrec-cache.ts` lazily turns it into a `satellite.js` `SatRec` on first use and caches it by NORAD ID (`lib/orbital-mechanics.ts` wraps `satellite.js` for position/velocity/orbital-element/pass-prediction math).

### Rendering & propagation (`components/globe/`)

- **Earth** (`earth.tsx`): a custom GLSL shader blends day/night textures based on the real subsolar point (`getSubsolarPoint` in `lib/orbital-mechanics.ts`), plus a separate slowly-rotating cloud layer and a Fresnel-glow atmosphere shell (`atmosphere.tsx`).
- **Satellite field** (`satellite-field.tsx`): all visible satellites render as one `InstancedMesh` (not one mesh per satellite) so 10k+ Starlink satellites cost one draw call. Positions are written directly into the instance matrix buffer in a `useFrame` loop — no React re-renders per satellite.
- **Propagation split by cost**:
  - The full swarm is propagated in a **Web Worker** (`lib/propagation-worker.ts`) on a ~1.5s interval, off the main thread. That cadence is invisible at globe scale (a satellite moves ~11km between ticks against a 6,378km-radius Earth) but keeps the main thread free.
  - The **selected/followed satellite** (`selected-marker.tsx`, `camera-rig.tsx`) is propagated on the main thread every animation frame — cheap for one object, and gives smooth per-frame motion for the satellite the user is actually watching.
- **Orbit path / ground track** (`orbit-path-line.tsx`, `ground-track-line.tsx`): both sample one full orbital period via `getGroundTrack`, then split into segments wherever longitude jumps >180° so tracks don't draw a line straight across the globe at the antimeridian.
- **Camera** (`camera-rig.tsx`): wraps `drei`'s `OrbitControls` with idle auto-rotate (paused on interaction, resumed after 5s), a follow mode that translates the camera by the satellite's frame-to-frame position delta (preserving the user's viewing angle/distance), and zoom/reset commands dispatched through the Zustand store from the UI (`globe-controls.tsx`) since those buttons live outside the R3F `<Canvas>` tree.

### State & URL sync

- **`store/satellite-store.ts`** (Zustand): satellite catalogs by category, selection/follow/search/filter state, view toggles, favorites, and camera commands. Favorites and a few view preferences persist to `localStorage` via `zustand/middleware/persist`.
- **`hooks/use-url-sync.ts`** hydrates selection/follow/toggle state from the URL once on mount, then mirrors state changes back into the URL (`?sat=25544&follow=1&orbit=0&track=1&night=0`) for shareable links — without fighting React over who owns the state.

### UI

- Homepage is split into a server shell (`app/page.tsx`) that wraps a `"use client"` component (`components/home/home-client.tsx`) in `<Suspense>`, since `useUrlSync` calls `useSearchParams()`, which Next.js requires a Suspense boundary for.
- Panels (`components/panels/`) are plain shadcn/ui + Tailwind, with Framer Motion only on the detail panel's enter/exit. Desktop shows the sidebar and detail panel as floating glass panels; both become bottom/side sheets on mobile (`hooks/use-media-query.ts` picks the layout, avoiding a shared Radix `Dialog` overlay dimming the screen on desktop).

## Project structure

```
app/                 Routes: homepage shell + /api/satellites (CelesTrak proxy)
components/globe/    Three.js scene: Earth, atmosphere, satellite field, orbit/ground track lines, camera rig
components/panels/   Sidebar, search/filter, satellite list, detail panel, pass predictions, globe controls
components/layout/   Header
hooks/               Data loading, satellite position tracking, URL sync, media queries
lib/                 Orbital mechanics (satellite.js wrappers), CelesTrak client, geo helpers, propagation worker
store/               Zustand store (selection, filters, favorites, toggles)
types/               Shared satellite/category types
```

## Notes

- Satellite selection, follow mode, and view toggles are synced to the URL (`?sat=25544&follow=1`) for shareable links.
- Favorites and a few view preferences persist to `localStorage`.
- Deploys to Vercel with zero configuration; pushes to `main` auto-deploy via the connected GitHub repo.
