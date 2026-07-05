import type { SatelliteCategory, SatelliteMeta } from "@/types/satellite";

export const CELESTRAK_GROUPS: Record<SatelliteCategory, string> = {
  stations: "stations",
  starlink: "starlink",
  gps: "gps-ops",
  weather: "weather",
  communications: "intelsat",
};

const GP_URL = (group: string) =>
  `https://celestrak.org/NORAD/elements/gp.php?GROUP=${group}&FORMAT=json`;

const SATCAT_URL = "https://celestrak.org/pub/satcat.csv";

const OWNER_COUNTRY_MAP: Record<string, string> = {
  US: "United States",
  USA: "United States",
  CIS: "Russia",
  RUS: "Russia",
  PRC: "China",
  CHN: "China",
  IND: "India",
  JPN: "Japan",
  ESA: "European Space Agency",
  FR: "France",
  UK: "United Kingdom",
  GER: "Germany",
  CA: "Canada",
  ISS: "International (ISS)",
  ISRA: "Israel",
  BRAZ: "Brazil",
  KOR: "South Korea",
  ROK: "South Korea",
  PRK: "North Korea",
  UAE: "United Arab Emirates",
  LUXE: "Luxembourg",
  NETH: "Netherlands",
  ITSO: "Intelsat (International)",
  SES: "SES (Luxembourg)",
  ABS: "ABS (Bermuda)",
  ORB: "Orbcomm (International)",
  IRID: "Iridium (International)",
  SPN: "Spain",
  ARGN: "Argentina",
  AUS: "Australia",
  TURK: "Turkey",
  SAFR: "South Africa",
  MEX: "Mexico",
  INDO: "Indonesia",
  THAI: "Thailand",
  MALA: "Malaysia",
  SING: "Singapore",
  EUME: "EUMETSAT (International)",
  NATO: "NATO",
};

export function ownerToCountry(owner: string | undefined): string {
  if (!owner) return "Unknown";
  return OWNER_COUNTRY_MAP[owner] ?? owner;
}

interface SatcatEntry {
  owner: string;
  launchDate: string | null;
}

function parseCsvRow(row: string): string[] {
  const fields: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < row.length; i++) {
    const char = row[i];
    if (inQuotes) {
      if (char === '"') {
        if (row[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        current += char;
      }
    } else if (char === '"') {
      inQuotes = true;
    } else if (char === ",") {
      fields.push(current);
      current = "";
    } else {
      current += char;
    }
  }
  fields.push(current);
  return fields;
}

// CelesTrak's satcat.csv (~9MB) exceeds Next's 2MB fetch-cache entry limit,
// which makes `next: { revalidate }` silently fail and refetch on every
// call. Both this and the per-group GP payloads are cached by hand instead,
// with in-flight de-duping so concurrent requests share one fetch.
interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const SATCAT_TTL_MS = 24 * 60 * 60 * 1000;
const GP_TTL_MS = 2 * 60 * 60 * 1000;

let satcatCache: CacheEntry<Map<string, SatcatEntry>> | null = null;
let satcatInflight: Promise<Map<string, SatcatEntry>> | null = null;

const gpCache = new Map<string, CacheEntry<OMMRecord[]>>();
const gpInflight = new Map<string, Promise<OMMRecord[]>>();

async function loadSatcatMap(): Promise<Map<string, SatcatEntry>> {
  const map = new Map<string, SatcatEntry>();

  try {
    const res = await fetch(SATCAT_URL);
    if (!res.ok) return map;
    const text = await res.text();
    const lines = text.split("\n");
    const header = parseCsvRow(lines[0]);
    const noradIdx = header.indexOf("NORAD_CAT_ID");
    const ownerIdx = header.indexOf("OWNER");
    const launchIdx = header.indexOf("LAUNCH_DATE");

    for (let i = 1; i < lines.length; i++) {
      const line = lines[i];
      if (!line.trim()) continue;
      const cols = parseCsvRow(line);
      const noradId = cols[noradIdx];
      if (!noradId) continue;
      map.set(noradId, {
        owner: cols[ownerIdx] ?? "",
        launchDate: cols[launchIdx] || null,
      });
    }
  } catch {
    // If SATCAT is unreachable, satellites still work without country/launch metadata.
  }

  return map;
}

export async function fetchSatcatMap(): Promise<Map<string, SatcatEntry>> {
  const now = Date.now();
  if (satcatCache && satcatCache.expiresAt > now) return satcatCache.value;
  if (satcatInflight) return satcatInflight;

  satcatInflight = loadSatcatMap().then((value) => {
    satcatCache = { value, expiresAt: Date.now() + SATCAT_TTL_MS };
    satcatInflight = null;
    return value;
  });

  return satcatInflight;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type OMMRecord = Record<string, any>;

async function loadGroupOmm(group: string): Promise<OMMRecord[]> {
  const res = await fetch(GP_URL(group));
  if (!res.ok) throw new Error(`CelesTrak fetch failed for group ${group}: ${res.status}`);
  return res.json();
}

async function fetchGroupOmm(group: string): Promise<OMMRecord[]> {
  const now = Date.now();
  const cached = gpCache.get(group);
  if (cached && cached.expiresAt > now) return cached.value;

  const inflight = gpInflight.get(group);
  if (inflight) return inflight;

  const promise = loadGroupOmm(group).then((value) => {
    gpCache.set(group, { value, expiresAt: Date.now() + GP_TTL_MS });
    gpInflight.delete(group);
    return value;
  });
  gpInflight.set(group, promise);

  return promise;
}

export async function fetchCategory(
  category: SatelliteCategory,
  satcatMap: Map<string, SatcatEntry>
): Promise<SatelliteMeta[]> {
  const group = CELESTRAK_GROUPS[category];
  const records = await fetchGroupOmm(group);

  return records
    .filter((r) => r.NORAD_CAT_ID != null)
    .map((r): SatelliteMeta => {
      const id = String(r.NORAD_CAT_ID);
      const satcat = satcatMap.get(id);
      return {
        id,
        name: String(r.OBJECT_NAME ?? `SAT-${id}`).trim(),
        category,
        country: ownerToCountry(satcat?.owner),
        launchDate: satcat?.launchDate ?? null,
        omm: r,
      };
    });
}

export async function fetchSatellitesByCategory(
  category: SatelliteCategory
): Promise<SatelliteMeta[]> {
  const satcatMap = await fetchSatcatMap();
  return fetchCategory(category, satcatMap);
}

export async function fetchAllSatellites(): Promise<SatelliteMeta[]> {
  const satcatMap = await fetchSatcatMap();
  const categories = Object.keys(CELESTRAK_GROUPS) as SatelliteCategory[];
  const results = await Promise.all(
    categories.map((category) => fetchCategory(category, satcatMap))
  );
  return results.flat();
}
