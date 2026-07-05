export type SatelliteCategory =
  | "stations"
  | "starlink"
  | "gps"
  | "weather"
  | "communications";

export interface SatelliteMeta {
  id: string;
  name: string;
  category: SatelliteCategory;
  country: string;
  launchDate: string | null;
  // Raw Orbit Mean-Elements Message from CelesTrak, fed to satellite.js'
  // json2satrec on the client to build a SatRec for propagation.
  omm: Record<string, unknown>;
}

export interface SatellitePosition {
  latitude: number;
  longitude: number;
  altitude: number;
  velocity: number;
}

export interface OrbitalElements {
  inclination: number;
  eccentricity: number;
  period: number;
  apogee: number;
  perigee: number;
}

export interface GroundTrackPoint {
  latitude: number;
  longitude: number;
  altitude: number;
}

export interface Observer {
  latitude: number;
  longitude: number;
  altitude: number;
}

export interface PassPrediction {
  aos: string;
  los: string;
  maxElevationTime: string;
  maxElevation: number;
  startAzimuth: number;
  endAzimuth: number;
  duration: number;
}

export const CATEGORY_LABELS: Record<SatelliteCategory, string> = {
  stations: "Space Stations",
  starlink: "Starlink",
  gps: "GPS / Navigation",
  weather: "Weather",
  communications: "Communications",
};

export const CATEGORY_COLORS: Record<SatelliteCategory, string> = {
  stations: "#ff5c5c",
  starlink: "#4cc9f0",
  gps: "#ffd166",
  weather: "#8ac926",
  communications: "#c77dff",
};
