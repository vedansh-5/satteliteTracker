export const GLOBE_RADIUS = 2;
export const EARTH_RADIUS_KM = 6378.135;

export function kmToSceneRadius(altitudeKm: number): number {
  return (GLOBE_RADIUS * (EARTH_RADIUS_KM + altitudeKm)) / EARTH_RADIUS_KM;
}
