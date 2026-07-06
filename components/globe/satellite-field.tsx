"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import { kmToSceneRadius } from "@/lib/constants";
import { latLonAltToVector3 } from "@/lib/geo";
import { CATEGORY_COLORS } from "@/types/satellite";
import type { SatelliteMeta } from "@/types/satellite";
import type { PositionsBuffer } from "@/hooks/use-satellite-positions";

interface Props {
  satellites: SatelliteMeta[];
  positionsRef: React.MutableRefObject<PositionsBuffer>;
  onSelect: (id: string) => void;
  highlightId: string | null;
}

const DUMMY = new THREE.Object3D();
const HIDDEN_MATRIX = new THREE.Matrix4().makeScale(0, 0, 0);

// The rendered dot is tiny at globe scale (a few screen pixels) — nowhere
// near enough for a mouse/touch to reliably hit via exact geometric
// raycasting. A separate, invisible, much larger instanced mesh is used
// purely as the click/tap target, so the swarm can stay visually small
// without being unclickable.
const DOT_RADIUS = 0.011;
const HIT_RADIUS = 0.035;

// InstancedMesh lazily computes and caches its boundingSphere on first
// raycast (see three's InstancedMesh.raycast), then never recomputes it —
// even though every instance moves every frame. If that first raycast
// happens before real satellite positions have loaded (e.g. a pointer move
// over the canvas while every instance still sits at HIDDEN_MATRIX), the
// cached sphere permanently collapses to ~zero radius at the origin and all
// future clicks silently miss. Pinning a fixed, generously-sized sphere up
// front sidesteps the lazy (re)computation entirely.
const HIT_BOUNDING_SPHERE = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 25);

export function SatelliteField({ satellites, positionsRef, onSelect, highlightId }: Props) {
  const dotMeshRef = useRef<THREE.InstancedMesh>(null);
  const hitMeshRef = useRef<THREE.InstancedMesh>(null);
  const lastVersion = useRef(-1);
  const ids = useMemo(() => satellites.map((s) => s.id), [satellites]);

  const dotGeometry = useMemo(() => new THREE.SphereGeometry(DOT_RADIUS, 6, 6), []);
  const dotMaterial = useMemo(
    () => new THREE.MeshBasicMaterial({ toneMapped: false }),
    []
  );

  const hitGeometry = useMemo(() => new THREE.SphereGeometry(HIT_RADIUS, 6, 6), []);
  const hitMaterial = useMemo(
    () => new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }),
    []
  );

  useEffect(() => {
    const dotMesh = dotMeshRef.current;
    const hitMesh = hitMeshRef.current;
    if (!dotMesh || !hitMesh) return;

    hitMesh.boundingSphere = HIT_BOUNDING_SPHERE;

    const color = new THREE.Color();
    satellites.forEach((sat, i) => {
      color.set(CATEGORY_COLORS[sat.category]);
      dotMesh.setColorAt(i, color);
    });
    if (dotMesh.instanceColor) dotMesh.instanceColor.needsUpdate = true;

    // Hide every instance until the first real position tick lands, so the
    // swarm doesn't flash bunched up at the globe's center.
    for (let i = 0; i < satellites.length; i++) {
      dotMesh.setMatrixAt(i, HIDDEN_MATRIX);
      hitMesh.setMatrixAt(i, HIDDEN_MATRIX);
    }
    dotMesh.instanceMatrix.needsUpdate = true;
    hitMesh.instanceMatrix.needsUpdate = true;
  }, [satellites]);

  useFrame(() => {
    const dotMesh = dotMeshRef.current;
    const hitMesh = hitMeshRef.current;
    if (!dotMesh || !hitMesh) return;
    const positions = positionsRef.current;
    if (positions.version === lastVersion.current) return;
    lastVersion.current = positions.version;

    for (let i = 0; i < ids.length; i++) {
      const idx = positions.index.get(ids[i]);
      if (idx === undefined) continue;
      const lat = positions.lat[idx];
      const lon = positions.lon[idx];
      const alt = positions.alt[idx];
      const scale = ids[i] === highlightId ? 1.8 : 1;

      latLonAltToVector3(lat, lon, kmToSceneRadius(alt), DUMMY.position);
      DUMMY.scale.setScalar(scale);
      DUMMY.updateMatrix();
      dotMesh.setMatrixAt(i, DUMMY.matrix);
      hitMesh.setMatrixAt(i, DUMMY.matrix);
    }
    dotMesh.instanceMatrix.needsUpdate = true;
    hitMesh.instanceMatrix.needsUpdate = true;
  });

  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    if (event.instanceId === undefined) return;
    const sat = satellites[event.instanceId];
    if (sat) onSelect(sat.id);
  };

  if (satellites.length === 0) return null;

  return (
    <>
      <instancedMesh ref={dotMeshRef} args={[dotGeometry, dotMaterial, satellites.length]} />
      <instancedMesh
        ref={hitMeshRef}
        args={[hitGeometry, hitMaterial, satellites.length]}
        onClick={handleClick}
      />
    </>
  );
}
