# Orbit

A real-time satellite tracker: an interactive 3D globe showing the ISS, Starlink, GPS, weather, and communications satellites orbiting Earth, powered by live TLE data from [CelesTrak](https://celestrak.org) and SGP4 propagation.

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
- Deploys to Vercel with zero configuration.
