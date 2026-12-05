import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const TOWER_SPECS = [
  // Raised skyline towers rising prominently behind the signpost
  { pos: [17.5, 11.5, -52], size: [6.4, 38, 6.4], rotY: -0.18, color: '#fbbf24', accent: '#f97316', fins: true, billboard: '#38bdf8', spire: true },
  { pos: [26.5, 13.0, -62], size: [7.4, 44, 7.4], rotY: 0.14, color: '#38bdf8', accent: '#818cf8', fins: true, billboard: '#fde047' },
  { pos: [11.0, 8.0, -60], size: [5.4, 30, 5.4], rotY: 0.28, color: '#fb7185', accent: '#fcd34d', fins: false },
  { pos: [33.5, 10.5, -68], size: [6.8, 36, 6.8], rotY: -0.12, color: '#a78bfa', accent: '#38bdf8', fins: true },
  { pos: [21.0, 5.5, -44], size: [5.0, 26, 5.0], rotY: -0.25, color: '#f59e0b', accent: '#4ade80', fins: false, billboard: '#f472b6' },

  { pos: [-17.2, 11.0, -54], size: [6.4, 39, 6.4], rotY: 0.2, color: '#f59e0b', accent: '#a78bfa', fins: true, billboard: '#67e8f9', spire: true },
  { pos: [-25.5, 10.0, -64], size: [7.0, 38, 7.0], rotY: -0.16, color: '#fb7185', accent: '#fbbf24', fins: true },
  { pos: [-10.8, 7.5, -62], size: [5.2, 29, 5.2], rotY: 0.12, color: '#06b6d4', accent: '#e0f2fe', fins: false },
  { pos: [-32.5, 11.0, -70], size: [7.2, 40, 7.2], rotY: 0.24, color: '#818cf8', accent: '#fda4af', fins: true },
  { pos: [-20.5, 5.0, -46], size: [5.2, 25, 5.2], rotY: 0.28, color: '#34d399', accent: '#fde047', fins: false, billboard: '#fb923c' },
];

// Distant flat-shaded city skyline silhouettes receding into horizon haze
const HORIZON_SILHOUETTES = [
  [-44, 10, -84, 7.5, 36],
  [-34, 9, -86, 6.8, 40],
  [-23, 9, -85, 7.2, 34],
  [-12, 8, -88, 6.6, 32],
  [0, 7, -90, 8.0, 28],
  [12, 8, -88, 6.8, 33],
  [23, 9, -85, 7.4, 37],
  [34, 9, -86, 7.0, 40],
  [44, 10, -84, 7.8, 35],
];

const BOKEH_ORBS = [
  { pos: [-9.5, 1.8, -18], radius: 1.5, color: '#e0f2fe', opacity: 0.3 },
  { pos: [-14.2, 4.2, -22], radius: 2.1, color: '#bae6fd', opacity: 0.24 },
  { pos: [-6.8, -0.4, -15], radius: 1.2, color: '#fef9c3', opacity: 0.26 },
  { pos: [9.8, 2.2, -17], radius: 1.7, color: '#e0f2fe', opacity: 0.32 },
  { pos: [14.5, 5.0, -24], radius: 2.4, color: '#c7d2fe', opacity: 0.26 },
  { pos: [7.2, 0.2, -16], radius: 1.15, color: '#ffffff', opacity: 0.28 },
  { pos: [12.0, -1.0, -21], radius: 1.9, color: '#93c5fd', opacity: 0.24 },
  { pos: [-11.8, -1.2, -20], radius: 1.8, color: '#bfdbfe', opacity: 0.24 },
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

const VECTOR_CLOUDS = [
  // Painterly cumulus cloud banks flanking the lower frame & skyline
  { pos: [-6.4, 0.3, 0.5], scale: [8.6, 4.4, 1], flip: false, opacity: 0.9 },
  { pos: [6.6, 0.0, 0.7], scale: [9.0, 4.6, 1], flip: true, opacity: 0.9 },
  { pos: [0.2, -1.35, 1.3], scale: [11.0, 4.4, 1], flip: false, opacity: 0.85 },
  { pos: [-11.0, 6.2, -16.0], scale: [15.5, 7.6, 1], flip: false, opacity: 0.88 },
  { pos: [11.5, 6.8, -17.0], scale: [16.0, 7.8, 1], flip: true, opacity: 0.88 },
];

function createPainterlyCloudTexture(flip = false) {
  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(w, h);
  const data = img.data;

  const hash = (x, y) => {
    const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
    return n - Math.floor(n);
  };
  const noise = (x, y) => {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = x - ix;
    const fy = y - iy;
    const ux = fx * fx * (3 - 2 * fx);
    const uy = fy * fy * (3 - 2 * fy);
    const a = hash(ix, iy);
    const b = hash(ix + 1, iy);
    const c = hash(ix, iy + 1);
    const d = hash(ix + 1, iy + 1);
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
  };
  const fbm = (x, y) => {
    let v = 0;
    let amp = 0.5;
    for (let i = 0; i < 5; i++) {
      v += amp * noise(x, y);
      x *= 2.04;
      y *= 2.04;
      amp *= 0.5;
    }
    return v;
  };

  for (let py = 0; py < h; py++) {
    for (let px = 0; px < w; px++) {
      const u = (flip ? w - 1 - px : px) / w;
      const v = py / h;

      // Sweeping organic cumulus silhouette mask
      const dx = (u - 0.5) * 2.1;
      const dy = (v - 0.56) * 2.25;
      const baseDist = Math.sqrt(dx * dx * 0.85 + dy * dy * 1.35);
      const n = fbm(u * 4.8 + 1.7, v * 3.8 + 2.3);
      const detail = fbm(u * 10.5 + 5.1, v * 8.5 + 3.7);
      const density = (1.0 - baseDist) * 0.82 + n * 0.48 + detail * 0.16;
      const alpha = Math.max(0, Math.min(1, (density - 0.42) * 2.7));

      // Painterly shading: warm sunlit cream-white top, cool sky-periwinkle shadow underside
      const shade = Math.max(0, Math.min(1, 1.15 - v * 1.1 + (n - 0.45) * 0.55));
      const r = Math.round(205 + shade * 50);
      const g = Math.round(224 + shade * 31);
      const b = Math.round(248 + shade * 7);

      const idx = (py * w + px) * 4;
      data[idx] = r;
      data[idx + 1] = g;
      data[idx + 2] = b;
      data[idx + 3] = Math.round(alpha * 255);
    }
  }

  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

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
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 256, 512);

  // Neutral-bright window grid so each building's own vibrant color shines through
  for (let y = 14; y < 498; y += 26) {
    for (let x = 16; x < 240; x += 46) {
      ctx.fillStyle = (x + y) % 3 === 0 ? 'rgba(255,255,255,0.95)' : 'rgba(15,23,42,0.22)';
      ctx.fillRect(x, y, 34, 15);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createGradientVeilTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, 'rgba(99, 102, 241, 0.24)');
  grad.addColorStop(0.45, 'rgba(56, 189, 248, 0.2)');
  grad.addColorStop(0.78, 'rgba(244, 114, 182, 0.24)');
  grad.addColorStop(1, 'rgba(251, 146, 60, 0.3)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const SHUTTLE_LANES = [
  { x: -1.8, zStart: -68, zEnd: -10, speed: 7.5, offset: 0, color: '#38bdf8' },
  { x: -1.8, zStart: -68, zEnd: -10, speed: 7.5, offset: 28, color: '#fbbf24' },
  { x: -3.2, zStart: -68, zEnd: -10, speed: 9.2, offset: 14, color: '#ffffff' },
  { x: 1.8, zStart: -10, zEnd: -68, speed: 8.0, offset: 8, color: '#fb7185' },
  { x: 1.8, zStart: -10, zEnd: -68, speed: 8.0, offset: 36, color: '#34d399' },
  { x: 3.2, zStart: -10, zEnd: -68, speed: 9.8, offset: 22, color: '#67e8f9' },
];

const SKY_BIRDS = [
  { pos: [6.5, 9.2, -26], speed: 0.7, scale: 0.22 },
  { pos: [7.6, 9.8, -28], speed: 0.65, scale: 0.18 },
  { pos: [5.4, 8.7, -25], speed: 0.75, scale: 0.2 },
  { pos: [-7.2, 10.4, -30], speed: 0.6, scale: 0.19 },
  { pos: [-6.1, 10.9, -31], speed: 0.62, scale: 0.16 },
];

function createRoadTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  // Clean slate-blue asphalt
  ctx.fillStyle = '#334155';
  ctx.fillRect(0, 0, 256, 512);

  // Glowing cyan curb edges
  ctx.fillStyle = '#67e8f9';
  ctx.fillRect(0, 0, 10, 512);
  ctx.fillRect(246, 0, 10, 512);

  // Warm yellow double center line
  ctx.fillStyle = '#facc15';
  ctx.fillRect(122, 0, 4, 512);
  ctx.fillRect(130, 0, 4, 512);

  // Crisp white dashed lane markers
  ctx.fillStyle = '#f8fafc';
  for (let y = 16; y < 512; y += 64) {
    ctx.fillRect(62, y, 5, 32);
    ctx.fillRect(189, y, 5, 32);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 8);
  return tex;
}

export function CitySkyline({ motionEnabled = true }) {
  const cloudGroupRef = useRef(null);
  const bokehGroupRef = useRef(null);
  const sculptedCloudsRef = useRef(null);
  const shuttlesRef = useRef(null);
  const ferrisRef = useRef(null);
  const birdsRef = useRef(null);

  const cloudTexture = useMemo(() => createSoftRadialTexture('rgba(255,255,255,0.92)'), []);
  const bokehTexture = useMemo(() => createSoftRadialTexture('rgba(255,255,255,0.85)'), []);
  const windowTexture = useMemo(() => createFacadeWindowTexture(), []);
  const gradientVeilTexture = useMemo(() => createGradientVeilTexture(), []);
  const vectorCloudTex = useMemo(() => createPainterlyCloudTexture(false), []);
  const vectorCloudFlipTex = useMemo(() => createPainterlyCloudTexture(true), []);
  const roadTexture = useMemo(() => createRoadTexture(), []);

  useFrame((state, delta) => {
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
    if (sculptedCloudsRef.current) {
      sculptedCloudsRef.current.children.forEach((cloud, idx) => {
        const spec = VECTOR_CLOUDS[idx];
        if (spec) {
          cloud.position.x = spec.pos[0] + Math.sin(t * 0.2 + idx * 1.1) * 0.25;
        }
      });
    }
    if (shuttlesRef.current) {
      shuttlesRef.current.children.forEach((shuttle, idx) => {
        const lane = SHUTTLE_LANES[idx];
        if (!lane) return;
        const span = Math.abs(lane.zEnd - lane.zStart);
        const dir = lane.zEnd > lane.zStart ? 1 : -1;
        const dist = (t * lane.speed + lane.offset) % span;
        shuttle.position.z = lane.zStart + dir * dist;
      });
    }
    if (ferrisRef.current) {
      ferrisRef.current.rotation.z += delta * 0.18;
    }
    if (birdsRef.current) {
      birdsRef.current.children.forEach((bird, idx) => {
        const spec = SKY_BIRDS[idx];
        if (!spec) return;
        bird.position.x = spec.pos[0] + Math.sin(t * spec.speed + idx) * 1.8;
        bird.position.y = spec.pos[1] + Math.cos(t * 1.4 + idx * 0.9) * 0.22;
      });
    }
  });

  return (
    <group name="city-skyline">
      {/* Distant horizon silhouette skyline */}
      {HORIZON_SILHOUETTES.map(([x, y, z, w, h], idx) => (
        <mesh key={`sil-${idx}`} position={[x, y, z]}>
          <boxGeometry args={[w, h, w]} />
          <meshBasicMaterial color="#38bdf8" transparent opacity={0.45} />
        </mesh>
      ))}

      {/* Stylized anime-modern cyan & white skyscrapers */}
      {TOWER_SPECS.map((tower, idx) => {
        const [w, h, d] = tower.size;
        return (
          <group key={idx} position={tower.pos} rotation={[0, tower.rotY, 0]}>
            <mesh>
              <boxGeometry args={[w * 0.88, h, d * 0.88]} />
              <meshStandardMaterial
                map={windowTexture}
                color={tower.color}
                emissive={tower.color}
                emissiveIntensity={0.22}
                roughness={0.22}
                metalness={0.18}
              />
            </mesh>

            {tower.fins && (
              <>
                <mesh position={[-w * 0.44, 0, d * 0.44]}>
                  <boxGeometry args={[w * 0.18, h * 1.04, d * 0.18]} />
                  <meshStandardMaterial color={tower.accent} roughness={0.25} metalness={0.18} />
                </mesh>
                <mesh position={[w * 0.44, 0, d * 0.44]}>
                  <boxGeometry args={[w * 0.18, h * 1.04, d * 0.18]} />
                  <meshStandardMaterial color={tower.accent} roughness={0.25} metalness={0.18} />
                </mesh>
              </>
            )}

            {/* Rooftop parapet & crown */}
            <mesh position={[0, h / 2 + 1.1, 0]}>
              <boxGeometry args={[w * 0.68, 2.2, d * 0.68]} />
              <meshStandardMaterial color={tower.accent} roughness={0.2} />
            </mesh>
            {tower.spire && (
              <mesh position={[0, h / 2 + 4.2, 0]}>
                <cylinderGeometry args={[0.05, 0.14, 4.2, 12]} />
                <meshStandardMaterial color="#fde047" emissive="#fef08a" emissiveIntensity={0.6} />
              </mesh>
            )}
            <mesh position={[0, h / 2 + 0.15, 0]}>
              <boxGeometry args={[w * 0.94, 0.28, d * 0.94]} />
              <meshStandardMaterial color="#e0f2fe" emissive="#67e8f9" emissiveIntensity={0.7} />
            </mesh>

            {/* Colorful rooftop billboard accent */}
            {tower.billboard && (
              <mesh position={[0, h / 2 + 2.8, d * 0.25]}>
                <boxGeometry args={[w * 0.75, 1.4, 0.22]} />
                <meshStandardMaterial
                  color={tower.billboard}
                  emissive={tower.billboard}
                  emissiveIntensity={0.35}
                />
              </mesh>
            )}
          </group>
        );
      })}

      {/* Elevated urban avenue road, roundabout plaza & moving shuttles */}
      <group position={[0, -2.6, 0]}>
        {/* Main sweeping avenue */}
        <mesh position={[0, 0, -40]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[10.5, 68]} />
          <meshStandardMaterial map={roadTexture} roughness={0.5} metalness={0.15} />
        </mesh>
        {/* Cross avenue */}
        <mesh position={[0, -0.02, -36]} rotation={[-Math.PI / 2, 0, Math.PI / 2]} receiveShadow>
          <planeGeometry args={[8.5, 90]} />
          <meshStandardMaterial map={roadTexture} roughness={0.5} metalness={0.15} />
        </mesh>
        {/* Circular plaza ring around signpost base */}
        <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1.4, 3.6, 48]} />
          <meshStandardMaterial color="#475569" roughness={0.45} />
        </mesh>
        <mesh position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[3.5, 3.72, 48]} />
          <meshStandardMaterial color="#67e8f9" emissive="#38bdf8" emissiveIntensity={0.65} />
        </mesh>

        {/* Moving traffic light-shuttles */}
        <group ref={shuttlesRef}>
          {SHUTTLE_LANES.map((lane, idx) => (
            <group key={idx} position={[lane.x, 0.22, lane.zStart]}>
              <mesh>
                <boxGeometry args={[0.62, 0.34, 1.35]} />
                <meshStandardMaterial
                  color={lane.color}
                  emissive={lane.color}
                  emissiveIntensity={0.65}
                  roughness={0.2}
                />
              </mesh>
            </group>
          ))}
        </group>
      </group>

      {/* Slowly rotating pastel Ferris wheel landmark on right skyline */}
      <group position={[12.5, 5.5, -46]}>
        <mesh position={[-1.8, -4.5, 0]} rotation={[0, 0, -0.22]}>
          <cylinderGeometry args={[0.14, 0.22, 10, 12]} />
          <meshStandardMaterial color="#e2e8f0" metalness={0.5} roughness={0.3} />
        </mesh>
        <mesh position={[1.8, -4.5, 0]} rotation={[0, 0, 0.22]}>
          <cylinderGeometry args={[0.14, 0.22, 10, 12]} />
          <meshStandardMaterial color="#e2e8f0" metalness={0.5} roughness={0.3} />
        </mesh>
        <group ref={ferrisRef}>
          <mesh>
            <torusGeometry args={[4.6, 0.14, 12, 40]} />
            <meshStandardMaterial color="#ffffff" emissive="#7dd3fc" emissiveIntensity={0.45} />
          </mesh>
          <mesh>
            <torusGeometry args={[2.6, 0.08, 10, 32]} />
            <meshStandardMaterial color="#bae6fd" />
          </mesh>
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
            const angle = (i / 8) * Math.PI * 2;
            const colors = ['#fb7185', '#fbbf24', '#38bdf8', '#a78bfa'];
            return (
              <group key={i} rotation={[0, 0, angle]}>
                <mesh>
                  <cylinderGeometry args={[0.04, 0.04, 9.2, 8]} />
                  <meshStandardMaterial color="#e0f2fe" />
                </mesh>
                <mesh position={[0, 4.6, 0]}>
                  <boxGeometry args={[0.55, 0.55, 0.55]} />
                  <meshStandardMaterial
                    color={colors[i % colors.length]}
                    emissive={colors[i % colors.length]}
                    emissiveIntensity={0.35}
                  />
                </mesh>
              </group>
            );
          })}
        </group>
      </group>

      {/* Distant soaring white birds */}
      <group ref={birdsRef}>
        {SKY_BIRDS.map((bird, idx) => (
          <group key={idx} position={bird.pos} scale={bird.scale}>
            <mesh position={[-0.45, 0.1, 0]} rotation={[0, 0, 0.35]}>
              <boxGeometry args={[1.0, 0.12, 0.25]} />
              <meshBasicMaterial color="#ffffff" />
            </mesh>
            <mesh position={[0.45, 0.1, 0]} rotation={[0, 0, -0.35]}>
              <boxGeometry args={[1.0, 0.12, 0.25]} />
              <meshBasicMaterial color="#ffffff" />
            </mesh>
          </group>
        ))}
      </group>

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

      {/* Custom-opacity Klook-style gradient veil layered in front of the city */}
      <mesh position={[0, 4, -25]} renderOrder={1}>
        <planeGeometry args={[120, 72]} />
        <meshBasicMaterial
          map={gradientVeilTexture}
          transparent
          opacity={0.48}
          depthWrite={false}
        />
      </mesh>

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

      {/* Artistic 2D vector clouds hugging the lower frame & flanking the pole */}
      <group ref={sculptedCloudsRef}>
        {VECTOR_CLOUDS.map((cloud, idx) => (
          <mesh key={idx} position={cloud.pos} scale={cloud.scale} renderOrder={2}>
            <planeGeometry args={[1, 1]} />
            <meshBasicMaterial
              map={cloud.flip ? vectorCloudFlipTex : vectorCloudTex}
              transparent
              opacity={cloud.opacity}
              depthWrite={false}
            />
          </mesh>
        ))}
      </group>
    </group>
  );
}
