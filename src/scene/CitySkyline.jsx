import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

// Varied architectural towers anchored directly into the greenery & terrain (no floating void)
const BUILDING_SPECS = [
  // Curved cylindrical glass skyscrapers (inspired by SHEIN & Douyin references)
  { type: 'cylinder', pos: [17.5, -2.6, -50], radius: 3.4, height: 34, color: '#0ea5e9', accent: '#67e8f9', spire: true },
  { type: 'cylinder', pos: [-17.5, -2.6, -52], radius: 3.6, height: 36, color: '#f59e0b', accent: '#fde047', spire: true },
  { type: 'cylinder', pos: [28.0, -2.6, -64], radius: 4.0, height: 30, color: '#8b5cf6', accent: '#c4b5fd', spire: false },
  { type: 'cylinder', pos: [-28.5, -2.6, -62], radius: 3.8, height: 31, color: '#06b6d4', accent: '#a5f3fc', spire: false },

  // Stepped commercial & landmark towers with billboards and storefront canopies
  { type: 'stepped', pos: [11.0, -2.6, -58], size: [5.6, 26, 5.6], rotY: 0.22, color: '#fb7185', accent: '#fcd34d', billboard: '#38bdf8' },
  { type: 'stepped', pos: [-11.2, -2.6, -58], size: [5.6, 27, 5.6], rotY: -0.2, color: '#38bdf8', accent: '#818cf8', billboard: '#fde047' },
  { type: 'stepped', pos: [24.0, -2.6, -42], size: [5.0, 20, 5.0], rotY: -0.24, color: '#fbbf24', accent: '#f97316', billboard: '#f472b6' },
  { type: 'stepped', pos: [-23.0, -2.6, -44], size: [5.2, 21, 5.2], rotY: 0.26, color: '#10b981', accent: '#34d399', billboard: '#fb923c' },
  { type: 'stepped', pos: [34.5, -2.6, -54], size: [6.0, 28, 6.0], rotY: -0.14, color: '#6366f1', accent: '#38bdf8', billboard: '#a78bfa' },
  { type: 'stepped', pos: [-35.0, -2.6, -56], size: [6.0, 29, 6.0], rotY: 0.16, color: '#f43f5e', accent: '#fbbf24', billboard: '#67e8f9' },
];

// Rolling green hills covering tower bases & horizon edges
const GREEN_HILLS = [
  { pos: [-28, -3.4, -38], scale: [24, 5.5, 16], color: '#22c55e' },
  { pos: [28, -3.4, -38], scale: [24, 5.5, 16], color: '#16a34a' },
  { pos: [-14, -3.6, -50], scale: [22, 6.2, 18], color: '#4ade80' },
  { pos: [14, -3.6, -50], scale: [22, 6.2, 18], color: '#22c55e' },
  { pos: [0, -3.8, -64], scale: [46, 7.2, 22], color: '#15803d' },
  { pos: [-48, -3.2, -58], scale: [28, 8.0, 20], color: '#16a34a' },
  { pos: [48, -3.2, -58], scale: [28, 8.0, 20], color: '#22c55e' },
];

// Distant layered mountain peaks
const MOUNTAINS = [
  { pos: [-56, -2.6, -92], radius: 28, height: 34, color: '#2563eb' },
  { pos: [-26, -2.6, -98], radius: 32, height: 38, color: '#3b82f6' },
  { pos: [4, -2.6, -104], radius: 36, height: 42, color: '#1d4ed8' },
  { pos: [34, -2.6, -96], radius: 30, height: 36, color: '#2563eb' },
  { pos: [62, -2.6, -90], radius: 26, height: 32, color: '#3b82f6' },
];

// Stylized trees lining the avenues, plaza, and hill edges
const TREES = [
  [-6.8, -2.6, -12, 1.15],
  [6.8, -2.6, -12, 1.2],
  [-8.5, -2.6, -22, 1.35],
  [8.5, -2.6, -22, 1.3],
  [-12.5, -2.6, -30, 1.45],
  [12.5, -2.6, -30, 1.4],
  [-16.0, -2.6, -34, 1.5],
  [16.0, -2.6, -34, 1.5],
  [-7.2, -2.6, -40, 1.25],
  [7.2, -2.6, -40, 1.25],
];

const SHUTTLE_LANES = [
  { x: -2.0, zStart: -68, zEnd: -8, speed: 7.5, offset: 0, color: '#38bdf8' },
  { x: -2.0, zStart: -68, zEnd: -8, speed: 7.5, offset: 30, color: '#fbbf24' },
  { x: -3.5, zStart: -68, zEnd: -8, speed: 9.2, offset: 15, color: '#ffffff' },
  { x: 2.0, zStart: -8, zEnd: -68, speed: 8.0, offset: 8, color: '#fb7185' },
  { x: 2.0, zStart: -8, zEnd: -68, speed: 8.0, offset: 38, color: '#34d399' },
  { x: 3.5, zStart: -8, zEnd: -68, speed: 9.8, offset: 22, color: '#a78bfa' },
];

const BOKEH_ORBS = [
  { pos: [-10.5, 4.5, -22], radius: 1.7, color: '#bae6fd', opacity: 0.28 },
  { pos: [-15.2, 7.2, -26], radius: 2.2, color: '#c7d2fe', opacity: 0.24 },
  { pos: [10.8, 4.8, -21], radius: 1.8, color: '#e0f2fe', opacity: 0.3 },
  { pos: [15.5, 8.0, -28], radius: 2.4, color: '#fbcfe8', opacity: 0.24 },
  { pos: [7.5, 2.2, -18], radius: 1.2, color: '#fef08a', opacity: 0.26 },
  { pos: [-7.5, 2.0, -18], radius: 1.25, color: '#ffffff', opacity: 0.26 },
];

const VECTOR_CLOUDS = [
  { pos: [-12.5, 10.2, -32], scale: [18.0, 8.5, 1], flip: false, opacity: 0.88 },
  { pos: [13.0, 10.8, -34], scale: [18.5, 8.8, 1], flip: true, opacity: 0.88 },
  { pos: [-20.0, 5.2, -38], scale: [16.0, 7.2, 1], flip: false, opacity: 0.78 },
  { pos: [20.5, 5.6, -38], scale: [16.5, 7.4, 1], flip: true, opacity: 0.78 },
];

const SKY_BIRDS = [
  { pos: [6.8, 10.2, -26], speed: 0.7, scale: 0.22 },
  { pos: [7.9, 10.8, -28], speed: 0.65, scale: 0.18 },
  { pos: [5.7, 9.7, -25], speed: 0.75, scale: 0.2 },
  { pos: [-7.4, 11.2, -30], speed: 0.6, scale: 0.19 },
  { pos: [-6.3, 11.7, -31], speed: 0.62, scale: 0.16 },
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
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 256, 512);

  for (let y = 14; y < 498; y += 26) {
    for (let x = 16; x < 240; x += 46) {
      ctx.fillStyle = (x + y) % 3 === 0 ? 'rgba(255,255,255,0.95)' : 'rgba(15,23,42,0.24)';
      ctx.fillRect(x, y, 34, 15);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createCylinderGlassTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#e0f2fe';
  ctx.fillRect(0, 0, 512, 512);

  for (let y = 0; y < 512; y += 24) {
    ctx.fillStyle = y % 48 === 0 ? 'rgba(255,255,255,0.75)' : 'rgba(15,23,42,0.18)';
    ctx.fillRect(0, y, 512, 12);
  }
  for (let x = 0; x < 512; x += 32) {
    ctx.fillStyle = 'rgba(15,23,42,0.14)';
    ctx.fillRect(x, 0, 4, 512);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createRoadTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#334155';
  ctx.fillRect(0, 0, 256, 512);

  ctx.fillStyle = '#67e8f9';
  ctx.fillRect(0, 0, 10, 512);
  ctx.fillRect(246, 0, 10, 512);

  ctx.fillStyle = '#facc15';
  ctx.fillRect(122, 0, 4, 512);
  ctx.fillRect(130, 0, 4, 512);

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
      const dx = (u - 0.5) * 2.1;
      const dy = (v - 0.56) * 2.25;
      const baseDist = Math.sqrt(dx * dx * 0.85 + dy * dy * 1.35);
      const n = fbm(u * 4.8 + 1.7, v * 3.8 + 2.3);
      const detail = fbm(u * 10.5 + 5.1, v * 8.5 + 3.7);
      const density = (1.0 - baseDist) * 0.82 + n * 0.48 + detail * 0.16;
      const alpha = Math.max(0, Math.min(1, (density - 0.42) * 2.7));
      const shade = Math.max(0, Math.min(1, 1.15 - v * 1.1 + (n - 0.45) * 0.55));
      const idx = (py * w + px) * 4;
      data[idx] = Math.round(205 + shade * 50);
      data[idx + 1] = Math.round(224 + shade * 31);
      data[idx + 2] = Math.round(248 + shade * 7);
      data[idx + 3] = Math.round(alpha * 255);
    }
  }

  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function CitySkyline({ motionEnabled = true }) {
  const bokehGroupRef = useRef(null);
  const cloudsRef = useRef(null);
  const shuttlesRef = useRef(null);
  const ferrisRef = useRef(null);
  const birdsRef = useRef(null);

  const bokehTexture = useMemo(() => createSoftRadialTexture('rgba(255,255,255,0.85)'), []);
  const windowTexture = useMemo(() => createFacadeWindowTexture(), []);
  const cylinderGlassTexture = useMemo(() => createCylinderGlassTexture(), []);
  const roadTexture = useMemo(() => createRoadTexture(), []);
  const vectorCloudTex = useMemo(() => createPainterlyCloudTexture(false), []);
  const vectorCloudFlipTex = useMemo(() => createPainterlyCloudTexture(true), []);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    if (!motionEnabled) return;
    if (bokehGroupRef.current) {
      bokehGroupRef.current.children.forEach((child, idx) => {
        const spec = BOKEH_ORBS[idx];
        if (spec) {
          child.position.y = spec.pos[1] + Math.cos(t * 0.35 + idx * 1.3) * 0.35;
        }
      });
    }
    if (cloudsRef.current) {
      cloudsRef.current.children.forEach((cloud, idx) => {
        const spec = VECTOR_CLOUDS[idx];
        if (spec) {
          cloud.position.x = spec.pos[0] + Math.sin(t * 0.16 + idx * 1.1) * 0.5;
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
      ferrisRef.current.rotation.z += delta * 0.16;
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
      {/* Full grounded meadow terrain covering the entire floor (no empty void) */}
      <mesh position={[0, -2.65, -45]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[280, 280]} />
        <meshStandardMaterial color="#22c55e" roughness={0.85} />
      </mesh>

      {/* Rolling lush green hills covering the bottom of all buildings */}
      {GREEN_HILLS.map((hill, idx) => (
        <mesh key={`hill-${idx}`} position={hill.pos} scale={hill.scale} receiveShadow>
          <sphereGeometry args={[1, 28, 18]} />
          <meshStandardMaterial color={hill.color} roughness={0.82} />
        </mesh>
      ))}

      {/* Distant sunlit blue-indigo mountain peaks on the horizon */}
      {MOUNTAINS.map((mtn, idx) => (
        <mesh key={`mtn-${idx}`} position={[mtn.pos[0], mtn.pos[1] + mtn.height / 2, mtn.pos[2]]}>
          <coneGeometry args={[mtn.radius, mtn.height, 7]} />
          <meshStandardMaterial color={mtn.color} roughness={0.9} metalness={0.05} />
        </mesh>
      ))}

      {/* Stylized multi-tier green trees lining the plaza & avenues */}
      {TREES.map(([tx, ty, tz, s], idx) => (
        <group key={`tree-${idx}`} position={[tx, ty, tz]} scale={s}>
          <mesh position={[0, 0.7, 0]}>
            <cylinderGeometry args={[0.14, 0.22, 1.4, 10]} />
            <meshStandardMaterial color="#78350f" roughness={0.9} />
          </mesh>
          <mesh position={[0, 1.8, 0]}>
            <sphereGeometry args={[0.85, 16, 12]} />
            <meshStandardMaterial color="#16a34a" roughness={0.75} />
          </mesh>
          <mesh position={[0.35, 2.35, 0.1]}>
            <sphereGeometry args={[0.62, 14, 10]} />
            <meshStandardMaterial color="#4ade80" roughness={0.72} />
          </mesh>
        </group>
      ))}

      {/* Elevated urban avenue road, plaza & realistic multi-part moving vehicles */}
      <group position={[0, -2.6, 0]}>
        <mesh position={[0, 0.02, -40]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[10.5, 92]} />
          <meshStandardMaterial map={roadTexture} roughness={0.5} metalness={0.15} />
        </mesh>
        <mesh position={[0, 0.01, -36]} rotation={[-Math.PI / 2, 0, Math.PI / 2]} receiveShadow>
          <planeGeometry args={[8.5, 110]} />
          <meshStandardMaterial map={roadTexture} roughness={0.5} metalness={0.15} />
        </mesh>
        {/* Grounded plaza courtyard around signpost base */}
        <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[4.4, 48]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.55} />
        </mesh>
        <mesh position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[4.15, 4.4, 48]} />
          <meshStandardMaterial color="#38bdf8" emissive="#0ea5e9" emissiveIntensity={0.65} />
        </mesh>

        {/* Multi-part moving vehicles (chassis + tinted glass cabin + headlights/taillights) */}
        <group ref={shuttlesRef}>
          {SHUTTLE_LANES.map((lane, idx) => (
            <group key={idx} position={[lane.x, 0.24, lane.zStart]}>
              <mesh>
                <boxGeometry args={[0.72, 0.34, 1.55]} />
                <meshPhysicalMaterial color={lane.color} roughness={0.2} metalness={0.35} clearcoat={0.8} />
              </mesh>
              <mesh position={[0, 0.24, -0.05]}>
                <boxGeometry args={[0.58, 0.24, 0.85]} />
                <meshPhysicalMaterial color="#0f172a" roughness={0.1} metalness={0.6} clearcoat={1} />
              </mesh>
              <mesh position={[0, 0.02, lane.zEnd > lane.zStart ? 0.78 : -0.78]}>
                <boxGeometry args={[0.56, 0.1, 0.04]} />
                <meshBasicMaterial color={lane.zEnd > lane.zStart ? '#fef08a' : '#fb7185'} />
              </mesh>
            </group>
          ))}
        </group>
      </group>

      {/* Varied realistic-stylized skyscrapers anchored firmly into the terrain */}
      {BUILDING_SPECS.map((b, idx) => {
        if (b.type === 'cylinder') {
          return (
            <group key={idx} position={[b.pos[0], b.pos[1] + b.height / 2, b.pos[2]]}>
              {/* Curved glass cylinder core */}
              <mesh>
                <cylinderGeometry args={[b.radius * 0.92, b.radius, b.height, 32]} />
                <meshPhysicalMaterial
                  map={cylinderGlassTexture}
                  color={b.color}
                  emissive={b.color}
                  emissiveIntensity={0.22}
                  roughness={0.14}
                  metalness={0.35}
                  clearcoat={0.9}
                />
              </mesh>
              {/* Glowing mid & top accent rings */}
              <mesh position={[0, b.height * 0.28, 0]}>
                <cylinderGeometry args={[b.radius * 0.98, b.radius * 0.98, 0.55, 32]} />
                <meshStandardMaterial color={b.accent} emissive={b.accent} emissiveIntensity={0.8} />
              </mesh>
              <mesh position={[0, b.height / 2 + 0.8, 0]}>
                <cylinderGeometry args={[b.radius * 0.62, b.radius * 0.88, 1.6, 32]} />
                <meshStandardMaterial color={b.accent} roughness={0.2} />
              </mesh>
              {b.spire && (
                <mesh position={[0, b.height / 2 + 3.6, 0]}>
                  <cylinderGeometry args={[0.06, 0.18, 4.4, 12]} />
                  <meshStandardMaterial color="#fef08a" emissive="#fde047" emissiveIntensity={0.75} />
                </mesh>
              )}
            </group>
          );
        }

        const [w, h, d] = b.size;
        return (
          <group key={idx} position={[b.pos[0], b.pos[1] + h / 2, b.pos[2]]} rotation={[0, b.rotY, 0]}>
            {/* Lower commercial podium */}
            <mesh position={[0, -h * 0.32, 0]}>
              <boxGeometry args={[w * 1.18, h * 0.36, d * 1.18]} />
              <meshStandardMaterial color={b.accent} roughness={0.32} />
            </mesh>
            {/* Main tower body */}
            <mesh>
              <boxGeometry args={[w * 0.92, h, d * 0.92]} />
              <meshStandardMaterial
                map={windowTexture}
                color={b.color}
                emissive={b.color}
                emissiveIntensity={0.22}
                roughness={0.22}
                metalness={0.22}
              />
            </mesh>
            {/* Architectural corner ribs */}
            <mesh position={[-w * 0.46, 0, d * 0.46]}>
              <boxGeometry args={[w * 0.16, h * 1.03, d * 0.16]} />
              <meshStandardMaterial color={b.accent} roughness={0.25} />
            </mesh>
            <mesh position={[w * 0.46, 0, d * 0.46]}>
              <boxGeometry args={[w * 0.16, h * 1.03, d * 0.16]} />
              <meshStandardMaterial color={b.accent} roughness={0.25} />
            </mesh>
            {/* Upper setback & glowing crown */}
            <mesh position={[0, h / 2 + 1.3, 0]}>
              <boxGeometry args={[w * 0.64, 2.6, d * 0.64]} />
              <meshStandardMaterial color={b.accent} roughness={0.2} />
            </mesh>
            {b.billboard && (
              <mesh position={[0, h * 0.22, d * 0.48]}>
                <boxGeometry args={[w * 0.82, 2.2, 0.22]} />
                <meshStandardMaterial color={b.billboard} emissive={b.billboard} emissiveIntensity={0.55} />
              </mesh>
            )}
          </group>
        );
      })}

      {/* Geodesic reflective glass dome pavilion in mid-distance */}
      <group position={[-9.5, -2.6, -34]}>
        <mesh>
          <sphereGeometry args={[3.4, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshPhysicalMaterial
            color="#93c5fd"
            roughness={0.08}
            metalness={0.65}
            clearcoat={1}
            flatShading
          />
        </mesh>
      </group>

      {/* Detailed realistic Ferris wheel with A-frame truss, twin rims, spokes & suspended gondolas */}
      <group position={[11.8, 4.4, -42]}>
        {/* A-frame support legs */}
        <mesh position={[-2.2, -3.5, -0.6]} rotation={[0, 0, -0.28]}>
          <cylinderGeometry args={[0.14, 0.24, 8.2, 12]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.75} roughness={0.25} />
        </mesh>
        <mesh position={[2.2, -3.5, -0.6]} rotation={[0, 0, 0.28]}>
          <cylinderGeometry args={[0.14, 0.24, 8.2, 12]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.75} roughness={0.25} />
        </mesh>
        <mesh position={[-2.2, -3.5, 0.6]} rotation={[0, 0, -0.28]}>
          <cylinderGeometry args={[0.14, 0.24, 8.2, 12]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.75} roughness={0.25} />
        </mesh>
        <mesh position={[2.2, -3.5, 0.6]} rotation={[0, 0, 0.28]}>
          <cylinderGeometry args={[0.14, 0.24, 8.2, 12]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.75} roughness={0.25} />
        </mesh>
        {/* Central axle hub */}
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.42, 0.42, 1.5, 24]} />
          <meshStandardMaterial color="#fbbf24" metalness={0.6} roughness={0.25} />
        </mesh>

        <group ref={ferrisRef}>
          {/* Twin outer rim rings */}
          <mesh position={[0, 0, -0.45]}>
            <torusGeometry args={[4.6, 0.11, 12, 48]} />
            <meshStandardMaterial color="#ffffff" emissive="#7dd3fc" emissiveIntensity={0.55} />
          </mesh>
          <mesh position={[0, 0, 0.45]}>
            <torusGeometry args={[4.6, 0.11, 12, 48]} />
            <meshStandardMaterial color="#ffffff" emissive="#7dd3fc" emissiveIntensity={0.55} />
          </mesh>
          <mesh>
            <torusGeometry args={[2.8, 0.08, 10, 40]} />
            <meshStandardMaterial color="#bae6fd" />
          </mesh>
          {Array.from({ length: 12 }).map((_, i) => {
            const angle = (i / 12) * Math.PI * 2;
            const colors = ['#fb7185', '#fbbf24', '#38bdf8', '#a78bfa', '#34d399'];
            const c = colors[i % colors.length];
            return (
              <group key={i} rotation={[0, 0, angle]}>
                <mesh position={[0, 0, -0.45]}>
                  <cylinderGeometry args={[0.035, 0.035, 9.2, 8]} />
                  <meshStandardMaterial color="#e0f2fe" />
                </mesh>
                <mesh position={[0, 0, 0.45]}>
                  <cylinderGeometry args={[0.035, 0.035, 9.2, 8]} />
                  <meshStandardMaterial color="#e0f2fe" />
                </mesh>
                {/* Crossbar & rounded passenger gondola */}
                <group position={[0, 4.6, 0]} rotation={[0, 0, -angle]}>
                  <mesh position={[0, -0.35, 0]}>
                    <cylinderGeometry args={[0.26, 0.22, 0.5, 14]} />
                    <meshStandardMaterial color={c} emissive={c} emissiveIntensity={0.35} roughness={0.25} />
                  </mesh>
                  <mesh position={[0, -0.05, 0]}>
                    <sphereGeometry args={[0.28, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
                    <meshStandardMaterial color="#ffffff" roughness={0.2} />
                  </mesh>
                </group>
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

      {/* Soft-focus bokeh orbs floating in front of the city */}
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

      {/* Painterly FBM cumulus clouds flanking the skyline */}
      <group ref={cloudsRef}>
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
