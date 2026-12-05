import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const TOWER_SPECS = [
  // Right skyline cluster (pushed deep behind bokeh & clouds)
  { pos: [15.5, -3.5, -34], size: [5.4, 22, 5.4], rotY: -0.22, tint: '#7ab8ff', crown: true },
  { pos: [22.0, -4.5, -42], size: [6.2, 26, 6.2], rotY: 0.18, tint: '#a4d4ff', crown: true },
  { pos: [10.8, -6.0, -46], size: [4.8, 17, 4.8], rotY: 0.32, tint: '#92c8ff', crown: false },
  { pos: [28.5, -5.5, -52], size: [6.8, 22, 6.8], rotY: -0.1, tint: '#c5e3ff', crown: false },
  // Left skyline cluster
  { pos: [-14.8, -5.0, -36], size: [5.2, 18, 5.2], rotY: 0.24, tint: '#f6e7bd', crown: true },
  { pos: [-21.5, -5.8, -44], size: [6.0, 21, 6.0], rotY: -0.18, tint: '#8cc4ff', crown: true },
  { pos: [-10.2, -7.2, -48], size: [4.5, 15, 4.5], rotY: 0.12, tint: '#b4daff', crown: false },
  { pos: [-27.0, -6.2, -54], size: [6.4, 20, 6.4], rotY: 0.28, tint: '#d4eaff', crown: false },
];

const BOKEH_ORBS = [
  { pos: [-9.5, 1.8, -18], radius: 1.5, color: '#e0f2fe', opacity: 0.32 },
  { pos: [-14.2, 4.2, -22], radius: 2.1, color: '#bae6fd', opacity: 0.26 },
  { pos: [-6.8, -0.4, -15], radius: 1.2, color: '#fef9c3', opacity: 0.28 },
  { pos: [9.8, 2.2, -17], radius: 1.7, color: '#e0f2fe', opacity: 0.34 },
  { pos: [14.5, 5.0, -24], radius: 2.4, color: '#c7d2fe', opacity: 0.28 },
  { pos: [7.2, 0.2, -16], radius: 1.15, color: '#ffffff', opacity: 0.30 },
  { pos: [12.0, -1.0, -21], radius: 1.9, color: '#93c5fd', opacity: 0.26 },
  { pos: [-11.8, -1.2, -20], radius: 1.8, color: '#bfdbfe', opacity: 0.26 },
];

const CLOUD_PUFFS = [
  { pos: [-16, 7.5, -26], scale: [9.5, 4.8, 1], speed: 0.16, opacity: 0.72 },
  { pos: [17, 8.8, -28], scale: [10.5, 5.2, 1], speed: -0.14, opacity: 0.74 },
  { pos: [-7.5, 11.2, -32], scale: [12.0, 5.5, 1], speed: 0.11, opacity: 0.65 },
  { pos: [8.5, 12.4, -35], scale: [13.0, 6.0, 1], speed: -0.1, opacity: 0.62 },
  { pos: [-18, 2.2, -23], scale: [11.0, 4.6, 1], speed: 0.18, opacity: 0.68 },
  { pos: [18, 2.8, -24], scale: [11.5, 4.8, 1], speed: -0.15, opacity: 0.66 },
  { pos: [0, 0.2, -30], scale: [22.0, 6.2, 1], speed: 0.08, opacity: 0.56 },
];

function createSoftRadialTexture(innerColor, outerAlpha = 0) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(128, 128, 8, 128, 128, 124);
  grad.addColorStop(0, innerColor);
  grad.addColorStop(0.45, innerColor);
  grad.addColorStop(1, `rgba(255,255,255,${outerAlpha})`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function CitySkyline({ motionEnabled = true }) {
  const cloudGroupRef = useRef(null);
  const bokehGroupRef = useRef(null);

  const cloudTexture = useMemo(() => createSoftRadialTexture('rgba(255,255,255,0.92)'), []);
  const bokehTexture = useMemo(() => createSoftRadialTexture('rgba(255,255,255,0.85)'), []);

  const towers = useMemo(
    () =>
      TOWER_SPECS.map((spec, idx) => ({
        ...spec,
        id: idx,
        color: new THREE.Color(spec.tint),
      })),
    []
  );

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (!motionEnabled) return;
    if (cloudGroupRef.current) {
      cloudGroupRef.current.children.forEach((child, idx) => {
        const spec = CLOUD_PUFFS[idx];
        if (spec) {
          child.position.x = spec.pos[0] + Math.sin(t * 0.14 + idx) * 1.4;
        }
      });
    }
    if (bokehGroupRef.current) {
      bokehGroupRef.current.children.forEach((child, idx) => {
        const spec = BOKEH_ORBS[idx];
        if (spec) {
          child.position.y = spec.pos[1] + Math.cos(t * 0.35 + idx * 1.3) * 0.35;
        }
      });
    }
  });

  return (
    <group name="city-skyline">
      {/* Sleek stepped glass towers in background */}
      {towers.map((tower) => (
        <group key={tower.id} position={tower.pos} rotation={[0, tower.rotY, 0]}>
          <mesh>
            <boxGeometry args={tower.size} />
            <meshPhysicalMaterial
              color={tower.color}
              roughness={0.14}
              metalness={0.35}
              clearcoat={1}
              clearcoatRoughness={0.08}
              reflectivity={0.95}
              envMapIntensity={1.5}
            />
          </mesh>
          {/* Setback upper tier */}
          <mesh position={[0, tower.size[1] / 2 + 1.4, 0]}>
            <boxGeometry args={[tower.size[0] * 0.72, 2.8, tower.size[2] * 0.72]} />
            <meshPhysicalMaterial color="#dbeafe" roughness={0.12} metalness={0.4} clearcoat={1} />
          </mesh>
          {tower.crown && (
            <mesh position={[0, tower.size[1] / 2 + 3.6, 0]}>
              <cylinderGeometry args={[0.08, 0.16, 2.0, 12]} />
              <meshStandardMaterial color="#ffffff" emissive="#e0f2fe" emissiveIntensity={0.65} />
            </mesh>
          )}
        </group>
      ))}

      {/* Soft-focus bokeh orbs floating directly in front of the city */}
      <group ref={bokehGroupRef}>
        {BOKEH_ORBS.map((orb, idx) => (
          <mesh key={idx} position={orb.pos}>
            <planeGeometry args={[orb.radius * 2.4, orb.radius * 2.4]} />
            <meshBasicMaterial
              map={bokehTexture}
              color={orb.color}
              transparent
              opacity={orb.opacity}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </mesh>
        ))}
      </group>

      {/* Drifting 3D cloud puffs & horizon mist */}
      <group ref={cloudGroupRef}>
        {CLOUD_PUFFS.map((puff, idx) => (
          <mesh key={idx} position={puff.pos} scale={puff.scale}>
            <planeGeometry args={[1, 1]} />
            <meshBasicMaterial
              map={cloudTexture}
              transparent
              opacity={puff.opacity}
              depthWrite={false}
            />
          </mesh>
        ))}
      </group>
    </group>
  );
}
