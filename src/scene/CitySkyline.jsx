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

function sampleTerrainHeight(wx, wz) {
  const roadCorridor = Math.exp(-Math.pow(wx / 9.5, 4));
  const crossCorridor = Math.exp(-Math.pow((wz + 36) / 8.0, 4));
  const plazaFlat = Math.exp(-((wx * wx + wz * wz) / 160));
  const flatMask = Math.max(roadCorridor, crossCorridor, plazaFlat);

  const hillNoise = fbm2(wx * 0.032 + 4.1, wz * 0.032 - 2.7, 5);
  const distFromCenter = Math.hypot(wx, wz);
  const rimMask = Math.min(1, Math.max(0, (distFromCenter - 26) / 28));
  const hills = hillNoise * 8.5 * rimMask;

  const mtnProgress = Math.min(1, Math.max(0, (-wz - 62) / 48));
  const ridge = ridgedFbm(wx * 0.022 + 11.3, wz * 0.024 + 5.7, 5);
  const mountain = mtnProgress * mtnProgress * (ridge * 38.0 + 4.0);

  const raw = (hills + mountain) * (1.0 - flatMask * 0.92);
  return -2.65 + raw;
}

function createTerrainGeometry() {
  const width = 280;
  const depth = 240;
  const segX = 140;
  const segZ = 120;
  const geo = new THREE.PlaneGeometry(width, depth, segX, segZ);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const c = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const wx = pos.getX(i);
    const wz = pos.getZ(i) - 60;
    pos.setZ(i, wz);

    const wy = sampleTerrainHeight(wx, wz);
    pos.setY(i, wy);

    const relH = wy + 2.65;
    const micro = fbm2(wx * 0.24, wz * 0.24, 4);
    if (relH < 2.5) {
      c.setRGB(0.18 + micro * 0.12, 0.34 + micro * 0.14, 0.15 + micro * 0.06);
    } else if (relH < 11.0) {
      const t = (relH - 2.5) / 8.5;
      c.setRGB(
        THREE.MathUtils.lerp(0.2, 0.16, t) + micro * 0.08,
        THREE.MathUtils.lerp(0.36, 0.28, t) + micro * 0.09,
        THREE.MathUtils.lerp(0.16, 0.2, t)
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
        THREE.MathUtils.lerp(0.5, 0.93, t),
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

// 6 distinct architectural silhouettes + 4 varied facade materials so no two buildings repeat
const BUILDING_SPECS = [
  // Left wrapping flank
  { type: 'slantedRoof', mat: 'chrome', roof: 'helipad', pos: [-18.5, -2.6, -24], w: 6.2, h: 24, d: 6.2, rotY: 0.45, glass: '#93c5fd', trim: '#e2e8f0' },
  { type: 'curvedRotunda', mat: 'limestone', roof: 'dome', pos: [-22.5, -2.6, -12], r: 4.8, h: 16, glass: '#d6cbb9', trim: '#cbd5e1' },
  { type: 'cantileverBox', mat: 'terracotta', roof: 'garden', pos: [-13.5, -2.6, -38], w: 5.4, h: 28, rotY: 0.22, glass: '#a1624f', trim: '#f1f5f9' },
  { type: 'taperedSpire', mat: 'tealGlass', roof: 'spire', pos: [-26.0, -2.6, -42], w: 6.6, h: 38, rotY: 0.15, glass: '#0f766e', trim: '#94a3b8' },
  { type: 'hexPrism', mat: 'chrome', roof: 'crown', pos: [-34.5, -2.6, -32], r: 3.8, h: 31, glass: '#64748b', trim: '#e2e8f0' },
  { type: 'twinBridge', mat: 'limestone', roof: 'masts', pos: [-40.0, -2.6, -48], w: 4.2, h: 33, rotY: 0.35, glass: '#cbd5e1', trim: '#94a3b8' },

  // Right wrapping flank
  { type: 'slantedRoof', mat: 'terracotta', roof: 'masts', pos: [18.8, -2.6, -22], w: 6.4, h: 25, d: 6.4, rotY: -0.45, glass: '#9a5b44', trim: '#e2e8f0' },
  { type: 'curvedRotunda', mat: 'chrome', roof: 'dome', pos: [23.0, -2.6, -11], r: 4.9, h: 17, glass: '#7dd3fc', trim: '#94a3b8' },
  { type: 'twinBridge', mat: 'tealGlass', roof: 'helipad', pos: [15.5, -2.6, -42], w: 3.8, h: 34, rotY: -0.22, glass: '#1e3a5f', trim: '#cbd5e1' },
  { type: 'taperedSpire', mat: 'limestone', roof: 'spire', pos: [27.5, -2.6, -46], w: 6.8, h: 40, rotY: -0.18, glass: '#e2d8c5', trim: '#94a3b8' },
  { type: 'hexPrism', mat: 'terracotta', roof: 'crown', pos: [35.0, -2.6, -30], r: 3.9, h: 29, glass: '#854d3b', trim: '#cbd5e1' },
  { type: 'cantileverBox', mat: 'tealGlass', roof: 'garden', pos: [41.5, -2.6, -44], w: 6.0, h: 32, rotY: -0.32, glass: '#164e63', trim: '#94a3b8' },

  // Mid-back skyline arc + stepped valley transition into mountains
  { type: 'hexPrism', mat: 'limestone', roof: 'crown', pos: [-9.5, -2.6, -54], r: 3.4, h: 32, glass: '#cfc4b2', trim: '#94a3b8' },
  { type: 'cantileverBox', mat: 'chrome', roof: 'garden', pos: [9.8, -2.6, -56], w: 5.2, h: 30, rotY: 0.14, glass: '#94a3b8', trim: '#cbd5e1' },
  { type: 'taperedSpire', mat: 'tealGlass', roof: 'spire', pos: [0.5, -2.6, -66], w: 6.2, h: 37, rotY: 0.05, glass: '#1e3a5f', trim: '#cbd5e1' },
  { type: 'slantedRoof', mat: 'chrome', roof: 'masts', pos: [-6.5, -2.6, -68], w: 5.0, h: 24, d: 5.0, rotY: 0.25, glass: '#64748b', trim: '#94a3b8' },
  { type: 'twinBridge', mat: 'terracotta', roof: 'helipad', pos: [7.2, -2.6, -70], w: 3.4, h: 26, rotY: -0.18, glass: '#9a5b44', trim: '#cbd5e1' },
  { type: 'curvedRotunda', mat: 'tealGlass', roof: 'dome', pos: [-16.0, -2.6, -66], r: 4.4, h: 18, glass: '#0f2942', trim: '#94a3b8' },
  { type: 'curvedRotunda', mat: 'limestone', roof: 'dome', pos: [16.5, -2.6, -68], r: 4.6, h: 19, glass: '#d6cbb9', trim: '#cbd5e1' },
  { type: 'hexPrism', mat: 'terracotta', roof: 'crown', pos: [-2.0, -2.6, -76], r: 3.6, h: 21, glass: '#8c533e', trim: '#94a3b8' },
  { type: 'cantileverBox', mat: 'limestone', roof: 'garden', pos: [-12.0, -2.6, -74], w: 4.8, h: 20, rotY: 0.3, glass: '#c7bba8', trim: '#cbd5e1' },
  { type: 'slantedRoof', mat: 'tealGlass', roof: 'masts', pos: [12.5, -2.6, -75], w: 5.2, h: 22, d: 5.2, rotY: -0.22, glass: '#164e63', trim: '#94a3b8' },
  { type: 'taperedSpire', mat: 'chrome', roof: 'spire', pos: [-22.0, -2.6, -74], w: 5.6, h: 25, rotY: 0.1, glass: '#94a3b8', trim: '#cbd5e1' },
  { type: 'twinBridge', mat: 'chrome', roof: 'helipad', pos: [23.0, -2.6, -74], w: 3.6, h: 24, rotY: -0.14, glass: '#64748b', trim: '#94a3b8' },
];

const TREES = [
  [-6.8, -11, 1.15],
  [6.8, -11, 1.2],
  [-8.6, -19, 1.35],
  [8.6, -19, 1.3],
  [-12.0, -27, 1.45],
  [12.0, -27, 1.4],
  [-15.5, -32, 1.55],
  [15.5, -32, 1.5],
  [-7.4, -39, 1.25],
  [7.4, -39, 1.25],
  [-11.2, 8, 1.2],
  [11.2, 8, 1.25],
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

// 4 distinct architectural facade texture sets so every building has a unique look
function makeFacadeSet(baseBg, ribColor, warmChance, coolChance, stepX, stepY, winW, winH) {
  const albedo = document.createElement('canvas');
  albedo.width = 512;
  albedo.height = 512;
  const ctxA = albedo.getContext('2d');
  ctxA.fillStyle = baseBg;
  ctxA.fillRect(0, 0, 512, 512);

  const emissive = document.createElement('canvas');
  emissive.width = 512;
  emissive.height = 512;
  const ctxE = emissive.getContext('2d');
  ctxE.fillStyle = '#000000';
  ctxE.fillRect(0, 0, 512, 512);

  for (let y = 8; y < 504; y += stepY) {
    ctxA.fillStyle = ribColor;
    ctxA.fillRect(0, y - 3, 512, 3);

    for (let x = 6; x < 504; x += stepX) {
      const r = hash2(x * 0.19 + stepX, y * 0.23 + stepY);
      const isWarm = r > warmChance;
      const isCool = r > coolChance && r <= warmChance;

      ctxA.fillStyle = isWarm ? '#fef3c7' : isCool ? '#bae6fd' : '#0f172a';
      ctxA.fillRect(x, y, winW, winH);

      if (isWarm || isCool) {
        ctxE.fillStyle = isWarm ? '#fde68a' : '#7dd3fc';
        ctxE.fillRect(x, y, winW, winH);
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

function createFacadePalette() {
  return {
    tealGlass: makeFacadeSet('#132a44', '#334155', 0.72, 0.42, 24, 20, 16, 11),
    limestone: makeFacadeSet('#cfc4b0', '#b3a58f', 0.68, 0.48, 30, 26, 14, 15),
    chrome: makeFacadeSet('#64748b', '#cbd5e1', 0.76, 0.36, 20, 18, 15, 10),
    terracotta: makeFacadeSet('#7f4635', '#5c3124', 0.64, 0.5, 28, 24, 13, 14),
  };
}

// Botanical alpha-masked leaf-sprig texture so trees look leafy instead of solid blobs
function createLeafClusterTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);

  for (let i = 0; i < 42; i++) {
    const ang = hash2(i, 1.7) * Math.PI * 2;
    const rad = hash2(i, 3.1) * 76;
    const lx = 128 + Math.cos(ang) * rad;
    const ly = 128 + Math.sin(ang) * rad * 0.88;
    const rot = hash2(i, 5.3) * Math.PI * 2;
    const len = 18 + hash2(i, 7.9) * 18;
    const wid = 9 + hash2(i, 9.1) * 8;

    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(rot);
    const shade = hash2(i, 11.4);
    ctx.fillStyle = shade > 0.65 ? '#4d8b31' : shade > 0.3 ? '#356c29' : '#244d1d';
    ctx.beginPath();
    ctx.ellipse(0, 0, len, wid, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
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

// Multi-plane crossed botanical leaf cards so trees have feathery realistic foliage
function RealisticTree({ position, scale = 1, leafTex }) {
  const planes = [
    { pos: [0, 2.25, 0], rot: [0, 0, 0], s: 2.3 },
    { pos: [0, 2.25, 0], rot: [0, Math.PI / 3, 0], s: 2.3 },
    { pos: [0, 2.25, 0], rot: [0, -Math.PI / 3, 0], s: 2.3 },
    { pos: [0.45, 2.75, 0.25], rot: [0.2, 0.5, 0], s: 1.65 },
    { pos: [-0.4, 2.55, -0.2], rot: [-0.15, -0.6, 0], s: 1.6 },
  ];

  return (
    <group position={position} scale={scale}>
      {/* Main trunk + angled limbs */}
      <mesh position={[0, 0.9, 0]} castShadow>
        <cylinderGeometry args={[0.1, 0.22, 1.8, 10]} />
        <meshStandardMaterial color="#6b4423" roughness={0.92} />
      </mesh>
      <mesh position={[0.32, 1.65, 0.12]} rotation={[0.2, 0, -0.55]}>
        <cylinderGeometry args={[0.04, 0.08, 0.95, 8]} />
        <meshStandardMaterial color="#6b4423" roughness={0.92} />
      </mesh>
      <mesh position={[-0.28, 1.55, -0.1]} rotation={[-0.15, 0, 0.5]}>
        <cylinderGeometry args={[0.04, 0.08, 0.88, 8]} />
        <meshStandardMaterial color="#6b4423" roughness={0.92} />
      </mesh>

      {planes.map((p, idx) => (
        <mesh key={idx} position={p.pos} rotation={p.rot}>
          <planeGeometry args={[p.s, p.s]} />
          <meshStandardMaterial
            map={leafTex}
            alphaTest={0.35}
            side={THREE.DoubleSide}
            roughness={0.82}
          />
        </mesh>
      ))}
    </group>
  );
}

function ArchitecturalBuilding({ spec, facadePalette }) {
  const texSet = facadePalette[spec.mat] || facadePalette.tealGlass;
  const matProps = {
    map: texSet.map,
    emissiveMap: texSet.emissiveMap,
    color: spec.glass,
    emissive: '#fffbeb',
    emissiveIntensity: 0.7,
    roughness: spec.mat === 'limestone' || spec.mat === 'terracotta' ? 0.55 : 0.18,
    metalness: spec.mat === 'chrome' ? 0.65 : 0.3,
    clearcoat: spec.mat === 'chrome' || spec.mat === 'tealGlass' ? 0.85 : 0.2,
  };

  if (spec.type === 'slantedRoof') {
    const { pos, w, h, d, rotY, trim } = spec;
    return (
      <group position={[pos[0], pos[1] + h / 2, pos[2]]} rotation={[0, rotY, 0]}>
        <mesh>
          <boxGeometry args={[w, h, d]} />
          <meshPhysicalMaterial {...matProps} />
        </mesh>
        {/* Diagonal sliced architectural crown */}
        <mesh position={[0, h / 2 + 1.2, 0]} rotation={[0.35, 0, 0]}>
          <boxGeometry args={[w * 0.96, 3.2, d * 0.96]} />
          <meshPhysicalMaterial {...matProps} />
        </mesh>
        <mesh position={[0, h / 2 + 2.8, -d * 0.1]} rotation={[0.35, 0, 0]}>
          <boxGeometry args={[w * 1.02, 0.35, d * 1.02]} />
          <meshStandardMaterial color={trim} emissive="#7dd3fc" emissiveIntensity={0.45} />
        </mesh>
      </group>
    );
  }

  if (spec.type === 'taperedSpire') {
    const { pos, w, h, rotY, trim } = spec;
    return (
      <group position={[pos[0], pos[1], pos[2]]} rotation={[0, rotY, 0]}>
        <mesh position={[0, h * 0.25, 0]}>
          <boxGeometry args={[w, h * 0.5, w]} />
          <meshPhysicalMaterial {...matProps} />
        </mesh>
        <mesh position={[0, h * 0.62, 0]}>
          <boxGeometry args={[w * 0.76, h * 0.28, w * 0.76]} />
          <meshPhysicalMaterial {...matProps} />
        </mesh>
        <mesh position={[0, h * 0.84, 0]}>
          <boxGeometry args={[w * 0.5, h * 0.18, w * 0.5]} />
          <meshPhysicalMaterial {...matProps} />
        </mesh>
        <mesh position={[0, h + 3.2, 0]}>
          <cylinderGeometry args={[0.05, 0.18, 6.4, 12]} />
          <meshStandardMaterial color={trim} emissive="#fde047" emissiveIntensity={0.7} />
        </mesh>
      </group>
    );
  }

  if (spec.type === 'twinBridge') {
    const { pos, w, h, rotY, trim } = spec;
    return (
      <group position={[pos[0], pos[1] + h / 2, pos[2]]} rotation={[0, rotY, 0]}>
        <mesh position={[-w * 0.72, 0, 0]}>
          <boxGeometry args={[w, h, w]} />
          <meshPhysicalMaterial {...matProps} />
        </mesh>
        <mesh position={[w * 0.72, -h * 0.06, 0]}>
          <boxGeometry args={[w, h * 0.88, w]} />
          <meshPhysicalMaterial {...matProps} />
        </mesh>
        {/* Illuminated skybridge connecting twin towers */}
        <mesh position={[0, h * 0.16, 0]}>
          <boxGeometry args={[w * 1.4, 1.5, w * 0.65]} />
          <meshStandardMaterial color={trim} emissive="#bae6fd" emissiveIntensity={0.6} />
        </mesh>
      </group>
    );
  }

  if (spec.type === 'curvedRotunda') {
    const { pos, r, h, trim } = spec;
    return (
      <group position={[pos[0], pos[1] + h / 2, pos[2]]}>
        <mesh>
          <cylinderGeometry args={[r, r * 1.08, h, 36]} />
          <meshPhysicalMaterial {...matProps} />
        </mesh>
        <mesh position={[0, h / 2 + 0.4, 0]}>
          <cylinderGeometry args={[r * 0.88, r * 1.02, 0.8, 36]} />
          <meshStandardMaterial color={trim} emissive="#7dd3fc" emissiveIntensity={0.45} />
        </mesh>
        <mesh position={[0, h / 2 + 1.2, 0]}>
          <sphereGeometry args={[r * 0.72, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshPhysicalMaterial color="#93c5fd" roughness={0.12} metalness={0.55} clearcoat={1} />
        </mesh>
      </group>
    );
  }

  if (spec.type === 'cantileverBox') {
    const { pos, w, h, rotY, trim } = spec;
    return (
      <group position={[pos[0], pos[1], pos[2]]} rotation={[0, rotY, 0]}>
        <mesh position={[0, h * 0.22, 0]}>
          <boxGeometry args={[w, h * 0.44, w]} />
          <meshPhysicalMaterial {...matProps} />
        </mesh>
        <mesh position={[w * 0.18, h * 0.58, 0]}>
          <boxGeometry args={[w * 1.06, h * 0.3, w * 0.88]} />
          <meshPhysicalMaterial {...matProps} />
        </mesh>
        <mesh position={[-w * 0.12, h * 0.86, 0]}>
          <boxGeometry args={[w * 0.74, h * 0.28, w * 0.74]} />
          <meshPhysicalMaterial {...matProps} />
        </mesh>
        <mesh position={[w * 0.18, h * 0.43, 0]}>
          <boxGeometry args={[w * 1.08, 0.22, w * 0.9]} />
          <meshStandardMaterial color={trim} emissive="#bae6fd" emissiveIntensity={0.4} />
        </mesh>
      </group>
    );
  }

  // hexPrism
  const { pos, r, h, trim } = spec;
  return (
    <group position={[pos[0], pos[1] + h / 2, pos[2]]}>
      <mesh>
        <cylinderGeometry args={[r * 0.92, r, h, 6]} />
        <meshPhysicalMaterial {...matProps} />
      </mesh>
      <mesh position={[0, h / 2 + 0.9, 0]}>
        <cylinderGeometry args={[r * 0.45, r * 0.9, 1.8, 6]} />
        <meshStandardMaterial color={trim} roughness={0.3} metalness={0.5} />
      </mesh>
    </group>
  );
}

export function CitySkyline({ motionEnabled = true }) {
  const bokehGroupRef = useRef(null);
  const cloudsRef = useRef(null);
  const shuttlesRef = useRef(null);
  const ferrisRef = useRef(null);
  const birdsRef = useRef(null);

  const terrainGeo = useMemo(() => createTerrainGeometry(), []);
  const leafTex = useMemo(() => createLeafClusterTexture(), []);
  const bokehTexture = useMemo(() => createSoftRadialTexture('rgba(255,255,255,0.85)'), []);
  const facadePalette = useMemo(() => createFacadePalette(), []);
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

      {/* Botanical leaf-card trees (not blobs) */}
      {TREES.map(([tx, tz, s], idx) => (
        <RealisticTree
          key={`tree-${idx}`}
          position={[tx, sampleTerrainHeight(tx, tz), tz]}
          scale={s}
          leafTex={leafTex}
        />
      ))}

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

      {/* Wrapping immersive skyline with unique architectural materials and shapes */}
      {BUILDING_SPECS.map((spec, idx) => (
        <ArchitecturalBuilding key={idx} spec={spec} facadePalette={facadePalette} />
      ))}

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
