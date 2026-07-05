"use client";

import { useMemo, useRef } from "react";
import { useFrame, useLoader } from "@react-three/fiber";
import * as THREE from "three";
import { GLOBE_RADIUS } from "@/lib/constants";
import { latLonAltToVector3 } from "@/lib/geo";
import { getSubsolarPoint } from "@/lib/orbital-mechanics";

const vertexShader = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormal;

  void main() {
    vUv = uv;
    vNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  uniform sampler2D dayMap;
  uniform sampler2D nightMap;
  uniform sampler2D specularMap;
  uniform vec3 sunDirection;
  varying vec2 vUv;
  varying vec3 vNormal;

  void main() {
    float intensity = dot(normalize(vNormal), normalize(sunDirection));
    float mixAmount = smoothstep(-0.2, 0.15, intensity);

    vec3 dayColor = texture2D(dayMap, vUv).rgb;
    vec3 nightColor = texture2D(nightMap, vUv).rgb * 1.8;
    float ocean = 1.0 - texture2D(specularMap, vUv).r;
    dayColor *= 1.0 - ocean * 0.15;

    vec3 color = mix(nightColor, dayColor, mixAmount);
    gl_FragColor = vec4(color, 1.0);
  }
`;

interface EarthProps {
  dayNightShading: boolean;
}

export function Earth({ dayNightShading }: EarthProps) {
  const [dayMap, nightMap, specularMap, cloudsMap] = useLoader(THREE.TextureLoader, [
    "/textures/earth_atmos_2048.jpg",
    "/textures/earth_lights_2048.png",
    "/textures/earth_specular_2048.jpg",
    "/textures/earth_clouds_1024.png",
  ]);

  const materialRef = useRef<THREE.ShaderMaterial>(null);
  const cloudsRef = useRef<THREE.Mesh>(null);
  const sunDirection = useMemo(() => new THREE.Vector3(1, 0, 0), []);

  const uniforms = useMemo(
    () => ({
      dayMap: { value: dayMap },
      nightMap: { value: nightMap },
      specularMap: { value: specularMap },
      sunDirection: { value: sunDirection },
    }),
    [dayMap, nightMap, specularMap, sunDirection]
  );

  useFrame((_, delta) => {
    const sun = getSubsolarPoint(new Date());
    latLonAltToVector3(sun.latitude, sun.longitude, 1, sunDirection);

    if (materialRef.current) {
      materialRef.current.uniforms.sunDirection.value = dayNightShading
        ? sunDirection
        : new THREE.Vector3(1, 1, 1).normalize();
    }
    if (cloudsRef.current) {
      cloudsRef.current.rotation.y += delta * 0.006;
    }
  });

  return (
    <group>
      <mesh>
        <sphereGeometry args={[GLOBE_RADIUS, 64, 64]} />
        <shaderMaterial
          ref={materialRef}
          vertexShader={vertexShader}
          fragmentShader={fragmentShader}
          uniforms={uniforms}
        />
      </mesh>
      <mesh ref={cloudsRef}>
        <sphereGeometry args={[GLOBE_RADIUS * 1.006, 64, 64]} />
        <meshStandardMaterial
          map={cloudsMap}
          transparent
          opacity={0.28}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}
