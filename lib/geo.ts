import { Vector3 } from "three";
import type { GroundTrackPoint } from "@/types/satellite";

// Matches the default equirectangular UV unwrap of THREE.SphereGeometry, so
// lat/lon markers line up with the day/night Earth texture without any
// additional mesh rotation.
export function latLonAltToVector3(
  latDeg: number,
  lonDeg: number,
  radius: number,
  target: Vector3 = new Vector3()
): Vector3 {
  const phi = (90 - latDeg) * (Math.PI / 180);
  const theta = (lonDeg + 180) * (Math.PI / 180);
  target.x = -radius * Math.sin(phi) * Math.cos(theta);
  target.z = radius * Math.sin(phi) * Math.sin(theta);
  target.y = radius * Math.cos(phi);
  return target;
}

// Splits a lat/lon track into segments so lines don't stretch across the
// globe when the path crosses the antimeridian.
export function buildTrackSegments(
  points: GroundTrackPoint[],
  radiusFor: (point: GroundTrackPoint) => number
): Vector3[][] {
  const segments: Vector3[][] = [];
  let current: Vector3[] = [];

  for (let i = 0; i < points.length; i++) {
    const point = points[i];
    if (i > 0 && Math.abs(point.longitude - points[i - 1].longitude) > 180) {
      if (current.length > 1) segments.push(current);
      current = [];
    }
    current.push(latLonAltToVector3(point.latitude, point.longitude, radiusFor(point)));
  }

  if (current.length > 1) segments.push(current);
  return segments;
}
