"use client";

import { useEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { MathUtils, Vector3 } from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { getPosition } from "@/lib/orbital-mechanics";
import { getSatRec } from "@/lib/satrec-cache";
import { kmToSceneRadius, GLOBE_RADIUS } from "@/lib/constants";
import { latLonAltToVector3 } from "@/lib/geo";
import { useSatelliteStore } from "@/store/satellite-store";
import type { SatelliteMeta } from "@/types/satellite";

const DEFAULT_CAMERA_POSITION = new Vector3(0, 1.2, GLOBE_RADIUS * 3.2);
const MIN_DISTANCE = GLOBE_RADIUS * 1.15;
const MAX_DISTANCE = GLOBE_RADIUS * 20;

interface Props {
  followSat: SatelliteMeta | null;
}

export function CameraRig({ followSat }: Props) {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const prevTarget = useRef<Vector3 | null>(null);
  const resumeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const satrec = followSat ? getSatRec(followSat) : null;

  const cameraAction = useSatelliteStore((s) => s.cameraAction);
  const clearCameraAction = useSatelliteStore((s) => s.clearCameraAction);

  useEffect(() => {
    prevTarget.current = null;
  }, [followSat]);

  useEffect(() => () => {
    if (resumeTimer.current) clearTimeout(resumeTimer.current);
  }, []);

  useEffect(() => {
    const controls = controlsRef.current;
    if (!cameraAction || !controls) return;
    const camera = controls.object;

    if (cameraAction.type === "reset") {
      camera.position.copy(DEFAULT_CAMERA_POSITION);
      controls.target.set(0, 0, 0);
    } else {
      const offset = camera.position.clone().sub(controls.target);
      const factor = cameraAction.type === "zoomIn" ? 0.82 : 1.22;
      const newLength = MathUtils.clamp(offset.length() * factor, MIN_DISTANCE, MAX_DISTANCE);
      offset.setLength(newLength);
      camera.position.copy(controls.target).add(offset);
    }

    controls.update();
    clearCameraAction();
  }, [cameraAction, clearCameraAction]);

  useFrame(({ camera }) => {
    const controls = controlsRef.current;
    if (!controls) return;

    if (satrec) {
      const pos = getPosition(satrec, new Date());
      if (pos) {
        const worldPos = latLonAltToVector3(
          pos.latitude,
          pos.longitude,
          kmToSceneRadius(pos.altitude)
        );
        if (prevTarget.current) {
          const delta = worldPos.clone().sub(prevTarget.current);
          camera.position.add(delta);
          controls.target.add(delta);
        } else {
          controls.target.copy(worldPos);
        }
        prevTarget.current = worldPos;
      }
    }

    controls.update();
  });

  return (
    <OrbitControls
      ref={controlsRef}
      enableDamping
      dampingFactor={0.08}
      enablePan={false}
      minDistance={MIN_DISTANCE}
      maxDistance={MAX_DISTANCE}
      autoRotate={!followSat}
      autoRotateSpeed={0.35}
      rotateSpeed={0.5}
      zoomSpeed={0.8}
      onStart={() => {
        if (resumeTimer.current) clearTimeout(resumeTimer.current);
        if (controlsRef.current) controlsRef.current.autoRotate = false;
      }}
      onEnd={() => {
        if (followSat) return;
        resumeTimer.current = setTimeout(() => {
          if (controlsRef.current) controlsRef.current.autoRotate = true;
        }, 5000);
      }}
    />
  );
}
