import {
  json2satrec,
  propagate,
  gstime,
  eciToEcf,
  ecfToLookAngles,
  degreesLat,
  degreesLong,
  degreesToRadians,
  radiansToDegrees,
  constants,
  type SatRec,
} from "satellite.js";
import { eciToGeodetic } from "satellite.js";
import type {
  GroundTrackPoint,
  Observer,
  OrbitalElements,
  PassPrediction,
  SatellitePosition,
} from "@/types/satellite";

export function buildSatRec(omm: Record<string, unknown>): SatRec | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return json2satrec(omm as any);
  } catch {
    return null;
  }
}

export function getPosition(satrec: SatRec, date: Date): SatellitePosition | null {
  const pv = propagate(satrec, date);
  if (!pv) return null;

  const gmst = gstime(date);
  const geo = eciToGeodetic(pv.position, gmst);
  const { velocity } = pv;
  const speed = velocity
    ? Math.sqrt(velocity.x ** 2 + velocity.y ** 2 + velocity.z ** 2)
    : 0;

  return {
    latitude: degreesLat(geo.latitude),
    longitude: degreesLong(geo.longitude),
    altitude: geo.height,
    velocity: speed,
  };
}

export function getOrbitalElements(satrec: SatRec): OrbitalElements {
  const period = (2 * Math.PI) / satrec.no;
  const inclination = radiansToDegrees(satrec.inclo);
  const eccentricity = satrec.ecco;
  const meanMotionRadPerSec = satrec.no / 60;
  const semiMajorAxis = Math.cbrt(constants.mu / meanMotionRadPerSec ** 2);
  const apogee = semiMajorAxis * (1 + eccentricity) - constants.earthRadius;
  const perigee = semiMajorAxis * (1 - eccentricity) - constants.earthRadius;

  return { inclination, eccentricity, period, apogee, perigee };
}

export function getGroundTrack(
  satrec: SatRec,
  date: Date,
  periodMinutes: number,
  points = 180
): GroundTrackPoint[] {
  const track: GroundTrackPoint[] = [];
  const stepMs = (periodMinutes * 60 * 1000) / points;

  for (let i = 0; i <= points; i++) {
    const t = new Date(date.getTime() + i * stepMs);
    const pos = getPosition(satrec, t);
    if (pos) {
      track.push({ latitude: pos.latitude, longitude: pos.longitude, altitude: pos.altitude });
    }
  }

  return track;
}

interface LookAngleResult {
  azimuth: number;
  elevation: number;
  range: number;
}

export function getLookAngles(
  satrec: SatRec,
  observer: Observer,
  date: Date
): LookAngleResult | null {
  const pv = propagate(satrec, date);
  if (!pv) return null;

  const gmst = gstime(date);
  const positionEcf = eciToEcf(pv.position, gmst);
  const observerGd = {
    longitude: degreesToRadians(observer.longitude),
    latitude: degreesToRadians(observer.latitude),
    height: observer.altitude,
  };
  const look = ecfToLookAngles(observerGd, positionEcf);

  return {
    azimuth: radiansToDegrees(look.azimuth),
    elevation: radiansToDegrees(look.elevation),
    range: look.rangeSat,
  };
}

function refineCrossing(
  satrec: SatRec,
  observer: Observer,
  t0: Date,
  t1: Date,
  threshold: number,
  rising: boolean
): Date {
  let lo = t0.getTime();
  let hi = t1.getTime();

  for (let i = 0; i < 15; i++) {
    const mid = (lo + hi) / 2;
    const look = getLookAngles(satrec, observer, new Date(mid));
    const elevation = look ? look.elevation : -90;
    const above = elevation >= threshold;
    if (above === rising) {
      hi = mid;
    } else {
      lo = mid;
    }
  }

  return new Date(hi);
}

function buildPass(
  satrec: SatRec,
  observer: Observer,
  aos: Date,
  los: Date
): PassPrediction | null {
  const durationMs = los.getTime() - aos.getTime();
  if (durationMs <= 0) return null;

  const steps = 60;
  let maxElevation = -90;
  let maxElevationTime = aos;

  for (let i = 0; i <= steps; i++) {
    const t = new Date(aos.getTime() + (durationMs * i) / steps);
    const look = getLookAngles(satrec, observer, t);
    if (look && look.elevation > maxElevation) {
      maxElevation = look.elevation;
      maxElevationTime = t;
    }
  }

  const aosLook = getLookAngles(satrec, observer, aos);
  const losLook = getLookAngles(satrec, observer, los);

  return {
    aos: aos.toISOString(),
    los: los.toISOString(),
    maxElevationTime: maxElevationTime.toISOString(),
    maxElevation,
    startAzimuth: aosLook?.azimuth ?? 0,
    endAzimuth: losLook?.azimuth ?? 0,
    duration: durationMs / 1000,
  };
}

export function predictPasses(
  satrec: SatRec,
  observer: Observer,
  options: {
    start?: Date;
    hours?: number;
    minElevation?: number;
    coarseStepSeconds?: number;
  } = {}
): PassPrediction[] {
  const start = options.start ?? new Date();
  const hours = options.hours ?? 72;
  const minElevation = options.minElevation ?? 0;
  const coarseStepMs = (options.coarseStepSeconds ?? 30) * 1000;
  const end = new Date(start.getTime() + hours * 3600 * 1000);

  const passes: PassPrediction[] = [];
  let prevElevation: number | null = null;
  let prevTime: Date | null = null;
  let windowStart: Date | null = null;

  for (let ms = start.getTime(); ms <= end.getTime(); ms += coarseStepMs) {
    const t = new Date(ms);
    const look = getLookAngles(satrec, observer, t);
    if (!look) continue;

    const { elevation } = look;
    if (prevElevation !== null && prevTime) {
      if (prevElevation < minElevation && elevation >= minElevation) {
        windowStart = refineCrossing(satrec, observer, prevTime, t, minElevation, true);
      } else if (
        prevElevation >= minElevation &&
        elevation < minElevation &&
        windowStart
      ) {
        const losTime = refineCrossing(satrec, observer, prevTime, t, minElevation, false);
        const pass = buildPass(satrec, observer, windowStart, losTime);
        if (pass) passes.push(pass);
        windowStart = null;
      }
    }

    prevElevation = elevation;
    prevTime = t;
  }

  return passes;
}

export function getSubsolarPoint(date: Date): { latitude: number; longitude: number } {
  const rad = Math.PI / 180;
  const jd = date.getTime() / 86400000 + 2440587.5;
  const d = jd - 2451545.0;

  const g = (357.529 + 0.98560028 * d) * rad;
  const q = 280.459 + 0.98564736 * d;
  const eclipticLongitude = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * rad;
  const obliquity = (23.439 - 0.00000036 * d) * rad;

  const rightAscension = Math.atan2(
    Math.cos(obliquity) * Math.sin(eclipticLongitude),
    Math.cos(eclipticLongitude)
  );
  const declination = Math.asin(Math.sin(obliquity) * Math.sin(eclipticLongitude));

  const gmstDeg = (280.46061837 + 360.98564736629 * d) % 360;
  let longitude = rightAscension / rad - gmstDeg;
  longitude = ((longitude + 180) % 360 + 360) % 360 - 180;

  return { latitude: declination / rad, longitude };
}
