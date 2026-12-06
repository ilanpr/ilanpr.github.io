import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

function hash2(x, y) {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function noise2(x, y) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy);
  const b = hash2(ix + 1, iy);
  const c = hash2(ix, iy + 1);
  const d = hash2(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm2(x, y, octaves = 5) {
  let v = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    v += amp * noise2(x * freq, y * freq);
    freq *= 2.05;
    amp *= 0.5;
  }
  return v;
}

function ridgedFbm(x, y, octaves = 5) {
  let v = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    const n = 1.0 - Math.abs(noise2(x * freq, y * freq) * 2.0 - 1.0);
    v += amp * n * n;
    freq *= 2.1;
    amp *= 0.5;
  }
  return v;
}

// Compute natural terrain height at world (wx, wz)
function sampleTerrainHeight(wx, wz) {
  // Keep central boulevard & plaza corridor flat
  const roadCorridor = Math.exp(-Math.pow(wx / 9.5, 4));
  const crossCorridor = Math.exp(-Math.pow((wz + 36) / 8.0, 4));
  const plazaFlat = Math.exp(-((wx * wx + wz * wz) / 110));
  const flatMask = Math.max(roadCorridor, crossCorridor, plazaFlat);

  // Rolling midground meadow hills
  const hillNoise = fbm2(wx * 0.032 + 4.1, wz * 0.032 - 2.7, 5);
  const sideMask = Math.min(1, Math.max(0, (Math.abs(wx) - 8) / 22));
  const hills = hillNoise * 8.5 * sideMask;

  // Distant multi-ridge alpine mountain range (z < -58)
  const mtnProgress = Math.min(1, Math.max(0, (-wz - 56) / 48));
  const ridge = ridgedFbm(wx * 0.022 + 11.3, wz * 0.024 + 5.7, 5);
  const mountain = mtnProgress * mtnProgress * (ridge * 38.0 + 4.0);

  const raw = (hills + mountain) * (1.0 - flatMask * 0.92);
  return -2.65 + raw;
}

function createTerrainGeometry() {
  const width = 260;
  const depth = 220;
  const segX = 140;
  const segZ = 110;
  const geo = new THREE.PlaneGeometry(width, depth, segX, segZ);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const c = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const wx = pos.getX(i);
    // Offset Z so terrain spans from z = +35 back to z = -185
    const wz = pos.getZ(i) - 75;
    pos.setZ(i, wz);

    const wy = sampleTerrainHeight(wx, wz);
    pos.setY(i, wy);

    // Natural, realistic earthy meadow -> deep pine forest -> slate granite rock -> sunlit snow ridge
    const relH = wy + 2.65;
    const micro = fbm2(wx * 0.24, wz * 0.24, 4);
    if (relH < 2.5) {
      c.setRGB(0.18 + micro * 0.12, 0.34 + micro * 0.14, 0.15 + micro * 0.06);
    } else if (relH < 11.0) {
      const t = (relH - 2.5) / 8.5;
      c.setRGB(
        THREE.MathUtils.lerp(0.20, 0.16, t) + micro * 0.08,
        THREE.MathUtils.lerp(0.36, 0.28, t) + micro * 0.09,
        THREE.MathUtils.lerp(0.16, 0.20, t)
      );
    } else if (relH < 24.0) {
      const t = (relH - 11.0) / 13.0;
      c.setRGB(
        THREE.MathUtils.lerp(0.22, 0.34, t) + micro * 0.06,
        THREE.MathUtils.lerp(0.29, 0.39, t) + micro * 0.06,
        THREE.MathUtils.lerp(0.34, 0.56, t)
      );
    } else {
      const t = Math.min(1, (relH - 24.0) / 14.0);
      c.setRGB(
        THREE.MathUtils.lerp(0.42, 0.88, t),
        THREE.MathUtils.lerp(0.50, 0.93, t),
        THREE.MathUtils.lerp(0.68, 0.98, t)
      );
    }

    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

function createOrganicFoliageGeometry(radius = 0.9) {
  const geo = new THREE.IcosahedronGeometry(radius, 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const n = 0.84 + fbm2(vx * 2.1 + vy, vz * 2.1, 3) * 0.36;
    pos.setXYZ(i, vx * n, vy * n * 0.9, vz * n);
  }
  geo.computeVertexNormals();
  return geo;
}

// Realistic architectural glass & steel skyscraper specs spanning wide across the horizon
const BUILDING_SPECS = [
  { type: 'curtainCylinder', pos: [17.5, -2.6, -48], radius: 3.3, height: 34, glass: '#1e3a5f', trim: '#94a3b8', spire: true },
  { type: 'curtainCylinder', pos: [-17.5, -2.6, -50], radius: 3.5, height: 36, glass: '#0f2942', trim: '#cbd5e1', spire: true },
  { type: 'curtainCylinder', pos: [28.0, -2.6, -62], radius: 3.9, height: 30, glass: '#1e293b', trim: '#64748b', spire: false },
  { type: 'curtainCylinder', pos: [-28.5, -2.6, -60], radius: 3.7, height: 31, glass: '#164e63', trim: '#94a3b8', spire: false },
  { type: 'curtainCylinder', pos: [45.0, -2.6, -56], radius: 4.2, height: 35, glass: '#1e3a5f', trim: '#cbd5e1', spire: true },
  { type: 'curtainCylinder', pos: [-46.0, -2.6, -58], radius: 4.2, height: 34, glass: '#0f2942', trim: '#94a3b8', spire: true },
  { type: 'curtainCylinder', pos: [60.0, -2.6, -66], radius: 4.4, height: 29, glass: '#164e63', trim: '#64748b', spire: false },
  { type: 'curtainCylinder', pos: [-61.0, -2.6, -64], radius: 4.4, height: 30, glass: '#1e293b', trim: '#94a3b8', spire: false },

  { type: 'detailedTower', pos: [11.2, -2.6, -54], size: [5.4, 26, 5.4], rotY: 0.22, glass: '#1e3a5f', trim: '#64748b' },
  { type: 'detailedTower', pos: [-11.4, -2.6, -54], size: [5.4, 27, 5.4], rotY: -0.2, glass: '#172554', trim: '#94a3b8' },
  { type: 'detailedTower', pos: [24.0, -2.6, -40], size: [5.0, 21, 5.0], rotY: -0.24, glass: '#334155', trim: '#cbd5e1' },
  { type: 'detailedTower', pos: [-23.0, -2.6, -42], size: [5.2, 22, 5.2], rotY: 0.26, glass: '#1e293b', trim: '#94a3b8' },
  { type: 'detailedTower', pos: [35.5, -2.6, -50], size: [6.0, 28, 6.0], rotY: -0.14, glass: '#0f172a', trim: '#64748b' },
  { type: 'detailedTower', pos: [-36.0, -2.6, -52], size: [6.0, 29, 6.0], rotY: 0.16, glass: '#1e3a5f', trim: '#cbd5e1' },
  { type: 'detailedTower', pos: [41.0, -2.6, -42], size: [5.8, 22, 5.8], rotY: -0.28, glass: '#172554', trim: '#94a3b8' },
  { type: 'detailedTower', pos: [-41.5, -2.6, -44], size: [5.8, 23, 5.8], rotY: 0.24, glass: '#334155', trim: '#cbd5e1' },
  { type: 'detailedTower', pos: [53.0, -2.6, -54], size: [6.6, 32, 6.6], rotY: -0.18, glass: '#0f172a', trim: '#94a3b8' },
  { type: 'detailedTower', pos: [-53.5, -2.6, -54], size: [6.6, 31, 6.6], rotY: 0.18, glass: '#1e3a5f', trim: '#cbd5e1' },
  { type: 'detailedTower', pos: [68.0, -2.6, -60], size: [7.0, 26, 7.0], rotY: -0.12, glass: '#1e293b', trim: '#64748b' },
  { type: 'detailedTower', pos: [-68.0, -2.6, -60], size: [7.0, 27, 7.0], rotY: 0.12, glass: '#172554', trim: '#94a3b8' },
];

const TREES = [
  [-6.8, -11, 1.1],
  [6.8, -11, 1.15],
  [-8.6, -19, 1.3],
  [8.6, -19, 1.25],
  [-12.0, -27, 1.4],
  [12.0, -27, 1.35],
  [-15.5, -32, 1.5],
  [15.5, -32, 1.45],
  [-7.4, -39, 1.2],
  [7.4, -39, 1.2],
  [-21.0, -26, 1.6],
  [21.0, -26, 1.55],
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
  { pos: [-10.5, 4.5, -22], radius: 1.7, color: '#bae6fd', opacity: 0.24 },
  { pos: [-15.2, 7.2, -26], radius: 2.2, color: '#c7d2fe', opacity: 0.2 },
  { pos: [10.8, 4.8, -21], radius: 1.8, color: '#e0f2fe', opacity: 0.26 },
  { pos: [15.5, 8.0, -28], radius: 2.4, color: '#fbcfe8', opacity: 0.2 },
  { pos: [7.5, 2.2, -18], radius: 1.2, color: '#fef08a', opacity: 0.22 },
  { pos: [-7.5, 2.0, -18], radius: 1.25, color: '#ffffff', opacity: 0.22 },
];

// Naturally asymmetric painterly cloud clusters at varied altitudes & depths
const VECTOR_CLOUDS = [
  { pos: [-16.5, 9.6, -30], scale: [19.5, 8.8, 1], flip: false, opacity: 0.86, rot: 0.06 },
  { pos: [-6.8, 4.2, -26], scale: [14.5, 6.2, 1], flip: true, opacity: 0.72, rot: -0.04 },
  { pos: [14.8, 12.2, -38], scale: [22.0, 9.6, 1], flip: true, opacity: 0.88, rot: -0.05 },
  { pos: [8.4, 6.8, -24], scale: [13.0, 5.8, 1], flip: false, opacity: 0.74, rot: 0.03 },
  { pos: [-24.0, 2.8, -42], scale: [18.0, 7.6, 1], flip: false, opacity: 0.8, rot: 0.02 },
  { pos: [23.5, 3.6, -44], scale: [16.5, 7.0, 1], flip: true, opacity: 0.76, rot: -0.03 },
  { pos: [-1.5, 1.8, -36], scale: [21.0, 6.5, 1], flip: false, opacity: 0.58, rot: 0.01 },
  { pos: [19.2, 8.4, -52], scale: [24.0, 10.2, 1], flip: false, opacity: 0.78, rot: 0.04 },
  { pos: [-12.0, 13.4, -48], scale: [17.5, 7.8, 1], flip: true, opacity: 0.74, rot: -0.04 },
  { pos: [4.2, 14.2, -56], scale: [20.0, 8.4, 1], flip: false, opacity: 0.68, rot: 0.02 },
];

const SKY_BIRDS = [
  { pos: [6.8, 10.6, -26], speed: 0.7, scale: 0.22 },
  { pos: [7.9, 11.2, -28], speed: 0.65, scale: 0.18 },
  { pos: [5.7, 10.1, -25], speed: 0.75, scale: 0.2 },
  { pos: [-7.4, 11.6, -30], speed: 0.6, scale: 0.19 },
  { pos: [-6.3, 12.1, -31], speed: 0.62, scale: 0.16 },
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

function createFacadeWindowTextures() {
  const albedo = document.createElement('canvas');
  albedo.width = 512;
  albedo.height = 1024;
  const ctxA = albedo.getContext('2d');
  ctxA.fillStyle = '#1e293b';
  ctxA.fillRect(0, 0, 512, 1024);

  const emissive = document.createElement('canvas');
  emissive.width = 512;
  emissive.height = 1024;
  const ctxE = emissive.getContext('2d');
  ctxE.fillStyle = '#000000';
  ctxE.fillRect(0, 0, 512, 1024);

  for (let y = 16; y < 1004; y += 34) {
    // Architectural concrete floor spandrel
    ctxA.fillStyle = '#475569';
    ctxA.fillRect(0, y - 8, 512, 7);

    for (let x = 14; x < 494; x += 52) {
      const r = hash2(x * 0.13, y * 0.17);
      const isWarmLit = r > 0.56;
      const isCoolLit = r > 0.28 && r <= 0.56;

      ctxA.fillStyle = isWarmLit ? '#fef3c7' : isCoolLit ? '#bae6fd' : '#0f172a';
      ctxA.fillRect(x, y, 36, 20);

      if (isWarmLit || isCoolLit) {
        ctxE.fillStyle = isWarmLit ? '#fde68a' : '#7dd3fc';
        ctxE.fillRect(x, y, 36, 20);
      }
    }
  }

  const map = new THREE.CanvasTexture(albedo);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;

  const emissiveMap = new THREE.CanvasTexture(emissive);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.wrapS = THREE.RepeatWrapping;
  emissiveMap.wrapT = THREE.RepeatWrapping;

  return { map, emissiveMap };
}

function createCylinderGlassTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#0f2942';
  ctx.fillRect(0, 0, 512, 512);

  for (let y = 0; y < 512; y += 22) {
    ctx.fillStyle = '#334155';
    ctx.fillRect(0, y, 512, 5);
    for (let x = 0; x < 512; x += 32) {
      const r = hash2(x * 0.21, y * 0.19);
      ctx.fillStyle = r > 0.5 ? '#bae6fd' : r > 0.25 ? '#fef3c7' : '#1e3a5f';
      ctx.fillRect(x + 2, y + 6, 24, 14);
    }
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

  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 0, 256, 512);

  ctx.fillStyle = '#38bdf8';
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

  for (let py = 0; py < h; py++) {
    for (let px = 0; px < w; px++) {
      const u = (flip ? w - 1 - px : px) / w;
      const v = py / h;
      const dx = (u - 0.5) * 2.1;
      const dy = (v - 0.56) * 2.25;
      const baseDist = Math.sqrt(dx * dx * 0.85 + dy * dy * 1.35);
      const n = fbm2(u * 4.8 + 1.7, v * 3.8 + 2.3, 5);
      const detail = fbm2(u * 10.5 + 5.1, v * 8.5 + 3.7, 4);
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

function GrassField({ motionEnabled }) {
  const meshRef = useRef(null);
  const count = 1600;

  const bladeData = useMemo(() => {
    const items = [];
    for (let i = 0; i < count; i++) {
      const angle = hash2(i, 1.3) * Math.PI * 2;
      const dist = 4.8 + hash2(i, 2.7) * 34.0;
      const wx = Math.cos(angle) * dist * 1.35;
      const wz = Math.sin(angle) * dist - 14;
      // Skip paved boulevard lanes
      if (Math.abs(wx) < 5.6 && wz < 4 && wz > -68) continue;
      if (Math.abs(wz + 36) < 4.8 && Math.abs(wx) < 55) continue;
      if (wx * wx + wz * wz < 22) continue;

      const wy = sampleTerrainHeight(wx, wz);
      items.push({
        x: wx,
        y: wy + 0.24,
        z: wz,
        rotY: hash2(i, 3.9) * Math.PI,
        scaleY: 0.75 + hash2(i, 5.1) * 0.95,
        phase: hash2(i, 7.3) * Math.PI * 2,
      });
    }
    return items;
  }, []);

  const dummy = useMemo(() => new THREE.Object3D(), []);

  useEffect(() => {
    if (!meshRef.current) return;
    bladeData.forEach((b, i) => {
      dummy.position.set(b.x, b.y, b.z);
      dummy.rotation.set(0, b.rotY, 0);
      dummy.scale.set(1, b.scaleY, 1);
      dummy.updateMatrix();
      meshRef.current.setMatrixAt(i, dummy.matrix);
    });
    meshRef.current.count = bladeData.length;
    meshRef.current.instanceMatrix.needsUpdate = true;
  }, [bladeData, dummy]);

  useFrame((state) => {
    if (!meshRef.current || !motionEnabled) return;
    const t = state.clock.elapsedTime;
    const limit = Math.min(bladeData.length, 600);
    for (let i = 0; i < limit; i++) {
      const b = bladeData[i];
      dummy.position.set(b.x, b.y, b.z);
      dummy.rotation.set(Math.sin(t * 1.8 + b.phase) * 0.14, b.rotY, 0);
      dummy.scale.set(1, b.scaleY, 1);
      dummy.updateMatrix();
      meshRef.current.setMatrixAt(i, dummy.matrix);
    }
    meshRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[null, null, count]} receiveShadow>
      <coneGeometry args={[0.075, 0.58, 3]} />
      <meshStandardMaterial color="#3f6e34" roughness={0.85} />
    </instancedMesh>
  );
}

export function CitySkyline({ motionEnabled = true }) {
  const bokehGroupRef = useRef(null);
  const cloudsRef = useRef(null);
  const shuttlesRef = useRef(null);
  const ferrisRef = useRef(null);
  const birdsRef = useRef(null);

  const terrainGeo = useMemo(() => createTerrainGeometry(), []);
  const foliageGeo = useMemo(() => createOrganicFoliageGeometry(0.95), []);
  const bokehTexture = useMemo(() => createSoftRadialTexture('rgba(255,255,255,0.85)'), []);
  const windowTextures = useMemo(() => createFacadeWindowTextures(), []);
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
      {/* High-poly displaced valley, rolling meadow hills, and ridged alpine mountain range */}
      <mesh geometry={terrainGeo} receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.86} metalness={0.04} />
      </mesh>

      {/* Swaying instanced 3D grass blades */}
      <GrassField motionEnabled={motionEnabled} />

      {/* Detailed multi-cluster organic trees grounded on terrain */}
      {TREES.map(([tx, tz, s], idx) => {
        const ty = sampleTerrainHeight(tx, tz);
        return (
          <group key={`tree-${idx}`} position={[tx, ty, tz]} scale={s}>
            <mesh position={[0, 0.75, 0]} castShadow>
              <cylinderGeometry args={[0.12, 0.22, 1.5, 10]} />
              <meshStandardMaterial color="#78350f" roughness={0.92} />
            </mesh>
            <mesh geometry={foliageGeo} position={[0, 1.85, 0]} castShadow>
              <meshStandardMaterial color="#15803d" roughness={0.78} />
            </mesh>
            <mesh geometry={foliageGeo} position={[0.42, 2.35, 0.18]} scale={0.72} castShadow>
              <meshStandardMaterial color="#22c55e" roughness={0.74} />
            </mesh>
            <mesh geometry={foliageGeo} position={[-0.36, 2.2, -0.15]} scale={0.68} castShadow>
              <meshStandardMaterial color="#4ade80" roughness={0.74} />
            </mesh>
          </group>
        );
      })}

      {/* Grounded urban avenue road, plaza & multi-part moving vehicles */}
      <group position={[0, -2.58, 0]}>
        <mesh position={[0, 0.02, -40]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[10.5, 92]} />
          <meshStandardMaterial map={roadTexture} roughness={0.5} metalness={0.15} />
        </mesh>
        <mesh position={[0, 0.01, -36]} rotation={[-Math.PI / 2, 0, Math.PI / 2]} receiveShadow>
          <planeGeometry args={[8.5, 110]} />
          <meshStandardMaterial map={roadTexture} roughness={0.5} metalness={0.15} />
        </mesh>
        <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[4.4, 48]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.55} />
        </mesh>
        <mesh position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[4.15, 4.4, 48]} />
          <meshStandardMaterial color="#38bdf8" emissive="#0ea5e9" emissiveIntensity={0.65} />
        </mesh>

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

      {/* Realistic glass & architectural steel skyscrapers with glowing windows on all sides */}
      {BUILDING_SPECS.map((b, idx) => {
        if (b.type === 'curtainCylinder') {
          return (
            <group key={idx} position={[b.pos[0], b.pos[1] + b.height / 2, b.pos[2]]}>
              <mesh>
                <cylinderGeometry args={[b.radius * 0.92, b.radius, b.height, 40]} />
                <meshPhysicalMaterial
                  map={cylinderGlassTexture}
                  emissiveMap={cylinderGlassTexture}
                  color={b.glass}
                  emissive="#bae6fd"
                  emissiveIntensity={0.85}
                  roughness={0.14}
                  metalness={0.5}
                  clearcoat={0.95}
                />
              </mesh>
              {[0, 1, 2, 3, 4, 5].map((m) => {
                const ang = (m / 6) * Math.PI * 2;
                return (
                  <mesh
                    key={m}
                    position={[Math.cos(ang) * b.radius * 0.96, 0, Math.sin(ang) * b.radius * 0.96]}
                  >
                    <boxGeometry args={[0.24, b.height, 0.24]} />
                    <meshStandardMaterial color={b.trim} metalness={0.65} roughness={0.3} />
                  </mesh>
                );
              })}
              {[0.28, -0.1].map((f, fi) => (
                <mesh key={fi} position={[0, b.height * f, 0]}>
                  <cylinderGeometry args={[b.radius * 0.99, b.radius * 0.99, 0.42, 40]} />
                  <meshStandardMaterial color="#e0f2fe" emissive="#7dd3fc" emissiveIntensity={0.9} />
                </mesh>
              ))}
              <mesh position={[0, b.height / 2 + 0.9, 0]}>
                <cylinderGeometry args={[b.radius * 0.58, b.radius * 0.88, 1.8, 40]} />
                <meshStandardMaterial color={b.trim} metalness={0.6} roughness={0.3} />
              </mesh>
              {b.spire && (
                <mesh position={[0, b.height / 2 + 3.8, 0]}>
                  <cylinderGeometry args={[0.05, 0.16, 4.6, 14]} />
                  <meshStandardMaterial color="#fef08a" emissive="#fde047" emissiveIntensity={0.8} />
                </mesh>
              )}
            </group>
          );
        }

        const [w, h, d] = b.size;
        return (
          <group key={idx} position={[b.pos[0], b.pos[1] + h / 2, b.pos[2]]} rotation={[0, b.rotY, 0]}>
            {/* Ground-floor architectural stone podium */}
            <mesh position={[0, -h * 0.34, 0]}>
              <boxGeometry args={[w * 1.18, h * 0.32, d * 1.18]} />
              <meshStandardMaterial color="#475569" roughness={0.55} metalness={0.25} />
            </mesh>
            <mesh position={[0, -h * 0.18, 0]}>
              <boxGeometry args={[w * 1.22, 0.35, d * 1.22]} />
              <meshStandardMaterial color="#e0f2fe" emissive="#bae6fd" emissiveIntensity={0.65} />
            </mesh>

            {/* Recessed glass curtain-wall core glowing from windows on all 4 sides */}
            <mesh>
              <boxGeometry args={[w * 0.9, h, d * 0.9]} />
              <meshPhysicalMaterial
                map={windowTextures.map}
                emissiveMap={windowTextures.emissiveMap}
                color={b.glass}
                emissive="#fffbeb"
                emissiveIntensity={1.25}
                roughness={0.18}
                metalness={0.42}
                clearcoat={0.75}
              />
            </mesh>

            {/* Projecting horizontal concrete floor-slab ledges */}
            {[-0.25, 0.05, 0.35].map((fy, fi) => (
              <mesh key={fi} position={[0, h * fy, 0]}>
                <boxGeometry args={[w * 0.98, 0.32, d * 0.98]} />
                <meshStandardMaterial color={b.trim} roughness={0.4} metalness={0.35} />
              </mesh>
            ))}

            {/* 4 Corner steel structural columns */}
            {[
              [-1, -1],
              [1, -1],
              [-1, 1],
              [1, 1],
            ].map(([sx, sz], pi) => (
              <mesh key={pi} position={[sx * w * 0.46, 0, sz * d * 0.46]}>
                <boxGeometry args={[w * 0.14, h * 1.03, d * 0.14]} />
                <meshStandardMaterial color={b.trim} roughness={0.35} metalness={0.55} />
              </mesh>
            ))}

            {/* Upper setback + rooftop HVAC penthouse */}
            <mesh position={[0, h / 2 + 1.4, 0]}>
              <boxGeometry args={[w * 0.62, 2.8, d * 0.62]} />
              <meshStandardMaterial color="#334155" roughness={0.45} metalness={0.4} />
            </mesh>
            <mesh position={[w * 0.14, h / 2 + 3.1, 0]}>
              <boxGeometry args={[w * 0.28, 0.9, d * 0.28]} />
              <meshStandardMaterial color="#94a3b8" metalness={0.55} roughness={0.35} />
            </mesh>
          </group>
        );
      })}

      {/* Geodesic glass pavilion dome */}
      <group position={[-9.5, -2.6, -34]}>
        <mesh>
          <sphereGeometry args={[3.4, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshPhysicalMaterial
            color="#60a5fa"
            roughness={0.08}
            metalness={0.65}
            clearcoat={1}
            flatShading
          />
        </mesh>
      </group>

      {/* Detailed Ferris wheel */}
      <group position={[11.8, 4.4, -42]}>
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
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.42, 0.42, 1.5, 24]} />
          <meshStandardMaterial color="#fbbf24" metalness={0.6} roughness={0.25} />
        </mesh>

        <group ref={ferrisRef}>
          <mesh position={[0, 0, -0.45]}>
            <torusGeometry args={[4.6, 0.11, 14, 56]} />
            <meshStandardMaterial color="#ffffff" emissive="#7dd3fc" emissiveIntensity={0.55} />
          </mesh>
          <mesh position={[0, 0, 0.45]}>
            <torusGeometry args={[4.6, 0.11, 14, 56]} />
            <meshStandardMaterial color="#ffffff" emissive="#7dd3fc" emissiveIntensity={0.55} />
          </mesh>
          <mesh>
            <torusGeometry args={[2.8, 0.08, 12, 48]} />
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
                <group position={[0, 4.6, 0]} rotation={[0, 0, -angle]}>
                  <mesh position={[0, -0.35, 0]}>
                    <cylinderGeometry args={[0.26, 0.22, 0.5, 16]} />
                    <meshStandardMaterial color={c} emissive={c} emissiveIntensity={0.35} roughness={0.25} />
                  </mesh>
                  <mesh position={[0, -0.05, 0]}>
                    <sphereGeometry args={[0.28, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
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

      {/* Soft-focus bokeh orbs */}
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

      {/* Asymmetric painterly FBM cumulus clouds */}
      <group ref={cloudsRef}>
        {VECTOR_CLOUDS.map((cloud, idx) => (
          <mesh
            key={idx}
            position={cloud.pos}
            scale={cloud.scale}
            rotation={[0, 0, cloud.rot || 0]}
            renderOrder={2}
          >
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
