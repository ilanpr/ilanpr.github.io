import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const TOWER_SPECS = [
  // Tall ribbed blue & cyan skyscrapers flanking left & right
  { pos: [14.5, -2.5, -34], size: [5.2, 24, 5.2], rotY: -0.18, color: '#60a5fa', accent: '#38bdf8', fins: true },
  { pos: [21.5, -3.5, -42], size: [6.0, 29, 6.0], rotY: 0.14, color: '#93c5fd', accent: '#f59e0b', fins: true },
  { pos: [9.8, -6.5, -44], size: [4.6, 17, 4.6], rotY: 0.28, color: '#3b82f6', accent: '#67e8f9', fins: false },
  { pos: [27.5, -4.5, -48], size: [5.8, 21, 5.8], rotY: -0.12, color: '#38bdf8', accent: '#fb923c', fins: true },
  { pos: [17.8, -7.2, -29], size: [4.2, 13, 4.2], rotY: -0.25, color: '#fcd34d', accent: '#67e8f9', fins: false },

  { pos: [-14.2, -3.5, -35], size: [5.4, 25, 5.4], rotY: 0.2, color: '#60a5fa', accent: '#e0f2fe', fins: true },
  { pos: [-21.0, -4.5, -43], size: [5.8, 22, 5.8], rotY: -0.16, color: '#3b82f6', accent: '#fb7185', fins: true },
  { pos: [-9.8, -7.0, -45], size: [4.4, 16, 4.4], rotY: 0.12, color: '#7dd3fc', accent: '#ffffff', fins: false },
  { pos: [-27.2, -5.2, -50], size: [6.2, 24, 6.2], rotY: 0.24, color: '#fda4af', accent: '#fed7aa', fins: true },
  { pos: [-17.5, -7.8, -30], size: [4.5, 12, 4.5], rotY: 0.28, color: '#2563eb', accent: '#38bdf8', fins: false },
];

const BOKEH_ORBS = [
  { pos: [-9.5, 1.8, -18], radius: 1.5, color: '#e0f2fe', opacity: 0.32 },
  { pos: [-14.2, 4.2, -22], radius: 2.1, color: '#bae6fd', opacity: 0.26 },
  { pos: [-6.8, -0.4, -15], radius: 1.2, color: '#fef9c3', opacity: 0.28 },
  { pos: [9.8, 2.2, -17], radius: 1.7, color: '#e0f2fe', opacity: 0.34 },
  { pos: [14.5, 5.0, -24], radius: 2.4, color: '#c7d2fe', opacity: 0.28 },
  { pos: [7.2, 0.2, -16], radius: 1.15, color: '#ffffff', opacity: 0.3 },
  { pos: [12.0, -1.0, -21], radius: 1.9, color: '#93c5fd', opacity: 0.26 },
  { pos: [-11.8, -1.2, -20], radius: 1.8, color: '#bfdbfe', opacity: 0.26 },
];

const CLOUD_PUFFS = [
  { pos: [-16, 7.5, -26], scale: [9.5, 4.8, 1], opacity: 0.72 },
  { pos: [17, 8.8, -28], scale: [10.5, 5.2, 1], opacity: 0.74 },
  { pos: [-7.5, 11.2, -32], scale: [12.0, 5.5, 1], opacity: 0.65 },
  { pos: [8.5, 12.4, -35], scale: [13.0, 6.0, 1], opacity: 0.62 },
  { pos: [-18, 2.2, -23], scale: [11.0, 4.6, 1], opacity: 0.68 },
  { pos: [18, 2.8, -24], scale: [11.5, 4.8, 1], opacity: 0.66 },
  { pos: [0, -1.5, -28], scale: [28.0, 7.2, 1], opacity: 0.72 },
  { pos: [-14, -4.5, -26], scale: [18.0, 6.5, 1], opacity: 0.78 },
  { pos: [14, -4.5, -26], scale: [18.0, 6.5, 1], opacity: 0.78 },
];

function createSoftRadialTexture(innerColor) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(128, 128, 8, 128, 128, 124);
  grad.addColorStop(0, innerColor);
  grad.addColorStop(0.45, innerColor);
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createFacadeWindowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#dff2ff';
  ctx.fillRect(0, 0, 256, 512);

  // Horizontal luminous window bands
  for (let y = 16; y < 500; y += 22) {
    ctx.fillStyle = y % 44 === 16 ? '#ffffff' : '#bae6fd';
    ctx.fillRect(18, y, 220, 11);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function CitySkyline({ motionEnabled = true }) {
  const cloudGroupRef = useRef(null);
  const bokehGroupRef = useRef(null);

  const cloudTexture = useMemo(() => createSoftRadialTexture('rgba(255,255,255,0.92)'), []);
  const bokehTexture = useMemo(() => createSoftRadialTexture('rgba(255,255,255,0.85)'), []);
  const windowTexture = useMemo(() => createFacadeWindowTexture(), []);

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
      {/* Stylized sunlit pastel-blue skyscrapers with vertical fins & luminous window bands */}
      {TOWER_SPECS.map((tower, idx) => {
        const [w, h, d] = tower.size;
        return (
          <group key={idx} position={tower.pos} rotation={[0, tower.rotY, 0]}>
            {/* Core glowing glass body */}
            <mesh>
              <boxGeometry args={[w * 0.88, h, d * 0.88]} />
              <meshStandardMaterial
                map={windowTexture}
                color={tower.color}
                emissive="#7dd3fc"
                emissiveIntensity={0.22}
                roughness={0.22}
                metalness={0.25}
              />
            </mesh>

            {/* Architectural vertical side fins / corner pillars */}
            {tower.fins && (
              <>
                <mesh position={[-w * 0.44, 0, d * 0.44]}>
                  <boxGeometry args={[w * 0.18, h * 1.04, d * 0.18]} />
                  <meshStandardMaterial color={tower.color} roughness={0.25} metalness={0.2} />
                </mesh>
                <mesh position={[w * 0.44, 0, d * 0.44]}>
                  <boxGeometry args={[w * 0.18, h * 1.04, d * 0.18]} />
                  <meshStandardMaterial color={tower.color} roughness={0.25} metalness={0.2} />
                </mesh>
              </>
            )}

            {/* Stepped rooftop crown + glowing cyan/coral trim */}
            <mesh position={[0, h / 2 + 1.2, 0]}>
              <boxGeometry args={[w * 0.68, 2.4, d * 0.68]} />
              <meshStandardMaterial color={tower.accent} roughness={0.2} metalness={0.2} />
            </mesh>
            <mesh position={[0, h / 2 + 0.15, 0]}>
              <boxGeometry args={[w * 0.94, 0.28, d * 0.94]} />
              <meshStandardMaterial color="#e0f2fe" emissive="#67e8f9" emissiveIntensity={0.65} />
            </mesh>
          </group>
        );
      })}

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
