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
  const roadCorridor = wz > -104 && wz < 16 ? Math.exp(-Math.pow(wx / 7.8, 6)) : 0;
  const crossCorridor = Math.abs(wx) < 68 ? Math.exp(-Math.pow((wz + 56) / 6.8, 6)) : 0;
  const plazaFlat = Math.exp(-((wx * wx + wz * wz) / 145));
  const flatMask = Math.min(1, Math.max(roadCorridor, crossCorridor, plazaFlat));

  const hillNoise = fbm2(wx * 0.025 + 4.1, wz * 0.025 - 2.7, 5);
  const distFromPark = Math.hypot(wx, wz + 22);
  const rimMask = Math.min(1, Math.max(0, (distFromPark - 44) / 36));
  const hills = hillNoise * 9.5 * rimMask;

  const mtnProgress = Math.min(1, Math.max(0, (-wz - 126) / 74));
  const ridge = ridgedFbm(wx * 0.015 + 11.3, wz * 0.017 + 5.7, 5);
  const mountain = mtnProgress * mtnProgress * (ridge * 68.0 + 12.0);

  const raw = (hills + mountain) * (1.0 - flatMask);
  return -2.7 + raw;
}

function createTerrainGeometry() {
  const width = 360;
  const depth = 380;
  const segX = 160;
  const segZ = 160;
  const geo = new THREE.PlaneGeometry(width, depth, segX, segZ);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const c = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const wx = pos.getX(i);
    const wz = pos.getZ(i) - 110;
    pos.setZ(i, wz);

    const wy = sampleTerrainHeight(wx, wz);
    pos.setY(i, wy);

    const relH = wy + 2.7;
    const micro = fbm2(wx * 0.2, wz * 0.2, 4);
    if (relH < 3.0) {
      c.setRGB(0.2 + micro * 0.1, 0.37 + micro * 0.12, 0.17 + micro * 0.05);
    } else if (relH < 14.0) {
      const t = (relH - 3.0) / 11.0;
      c.setRGB(
        THREE.MathUtils.lerp(0.21, 0.17, t) + micro * 0.07,
        THREE.MathUtils.lerp(0.38, 0.29, t) + micro * 0.08,
        THREE.MathUtils.lerp(0.18, 0.21, t)
      );
    } else if (relH < 38.0) {
      const t = (relH - 14.0) / 24.0;
      c.setRGB(
        THREE.MathUtils.lerp(0.23, 0.36, t) + micro * 0.06,
        THREE.MathUtils.lerp(0.31, 0.42, t) + micro * 0.06,
        THREE.MathUtils.lerp(0.36, 0.58, t)
      );
    } else {
      const t = Math.min(1, (relH - 38.0) / 22.0);
      c.setRGB(
        THREE.MathUtils.lerp(0.44, 0.9, t),
        THREE.MathUtils.lerp(0.52, 0.94, t),
        THREE.MathUtils.lerp(0.7, 0.99, t)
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

// Distant, grand-scale panoramic city arc pushed far back (z = -62 .. -138) with 6 distinct daytime architectural styles
const BUILDING_SPECS = [
  // Left distant skyline wing
  { type: 'slantedRoof', mat: 'curtainSilver', pos: [-38, -2.7, -64], w: 9.0, h: 42, d: 9.0, rotY: 0.36, glass: '#e2e8f0', trim: '#cbd5e1' },
  { type: 'curvedRotunda', mat: 'ribbonLimestone', pos: [-56, -2.7, -68], r: 6.8, h: 32, glass: '#e5ddd0', trim: '#cbd5e1' },
  { type: 'cantileverBox', mat: 'bronzeTower', pos: [-26, -2.7, -76], w: 8.2, h: 48, rotY: 0.2, glass: '#d2c2b2', trim: '#94a3b8' },
  { type: 'taperedSpire', mat: 'diagridCharcoal', pos: [-48, -2.7, -86], w: 10.2, h: 66, rotY: 0.14, glass: '#94a3b8', trim: '#e2e8f0' },
  { type: 'hexPrism', mat: 'sageCurtain', pos: [-72, -2.7, -82], r: 6.2, h: 52, glass: '#b8c9c2', trim: '#cbd5e1' },
  { type: 'twinBridge', mat: 'sandstoneLoft', pos: [-88, -2.7, -96], w: 6.5, h: 56, rotY: 0.28, glass: '#d8c9b8', trim: '#cbd5e1' },
  { type: 'cantileverBox', mat: 'curtainSilver', pos: [-106, -2.7, -108], w: 9.5, h: 48, rotY: 0.34, glass: '#cbd5e1', trim: '#e2e8f0' },

  // Right distant skyline wing
  { type: 'slantedRoof', mat: 'sandstoneLoft', pos: [40, -2.7, -66], w: 9.2, h: 44, d: 9.2, rotY: -0.36, glass: '#d8c7b6', trim: '#e2e8f0' },
  { type: 'curvedRotunda', mat: 'curtainSilver', pos: [58, -2.7, -70], r: 6.8, h: 34, glass: '#dbe2ea', trim: '#cbd5e1' },
  { type: 'twinBridge', mat: 'sageCurtain', pos: [28, -2.7, -80], w: 6.0, h: 52, rotY: -0.2, glass: '#b5c7c0', trim: '#e2e8f0' },
  { type: 'taperedSpire', mat: 'ribbonLimestone', pos: [50, -2.7, -88], w: 10.6, h: 68, rotY: -0.16, glass: '#e6dfd3', trim: '#cbd5e1' },
  { type: 'hexPrism', mat: 'bronzeTower', pos: [74, -2.7, -84], r: 6.4, h: 54, glass: '#cbb7a3', trim: '#cbd5e1' },
  { type: 'cantileverBox', mat: 'diagridCharcoal', pos: [92, -2.7, -98], w: 9.2, h: 56, rotY: -0.28, glass: '#a1adb8', trim: '#cbd5e1' },
  { type: 'slantedRoof', mat: 'ribbonLimestone', pos: [110, -2.7, -110], w: 9.6, h: 46, d: 9.6, rotY: -0.32, glass: '#e0d6c6', trim: '#cbd5e1' },

  // Center distant downtown core & valley transition into the alpine ridges
  { type: 'hexPrism', mat: 'ribbonLimestone', pos: [-16, -2.7, -94], r: 5.8, h: 54, glass: '#dfd6c7', trim: '#cbd5e1' },
  { type: 'cantileverBox', mat: 'curtainSilver', pos: [17, -2.7, -96], w: 8.4, h: 52, rotY: 0.14, glass: '#d1d9e2', trim: '#e2e8f0' },
  { type: 'taperedSpire', mat: 'curtainSilver', pos: [1.0, -2.7, -114], w: 11.4, h: 76, rotY: 0.05, glass: '#cbd5e1', trim: '#f1f5f9' },
  { type: 'slantedRoof', mat: 'bronzeTower', pos: [-14, -2.7, -116], w: 8.6, h: 58, d: 8.6, rotY: 0.22, glass: '#c9b7a5', trim: '#cbd5e1' },
  { type: 'twinBridge', mat: 'diagridCharcoal', pos: [15, -2.7, -118], w: 5.8, h: 60, rotY: -0.18, glass: '#9aa6b2', trim: '#cbd5e1' },
  { type: 'curvedRotunda', mat: 'sageCurtain', pos: [-32, -2.7, -112], r: 7.2, h: 42, glass: '#b8cac3', trim: '#e2e8f0' },
  { type: 'curvedRotunda', mat: 'sandstoneLoft', pos: [33, -2.7, -114], r: 7.4, h: 44, glass: '#d7c6b5', trim: '#cbd5e1' },
  { type: 'hexPrism', mat: 'diagridCharcoal', pos: [-5, -2.7, -130], r: 6.2, h: 48, glass: '#8d99a6', trim: '#cbd5e1' },
  { type: 'cantileverBox', mat: 'ribbonLimestone', pos: [-24, -2.7, -132], w: 8.4, h: 46, rotY: 0.26, glass: '#e2d9cb', trim: '#cbd5e1' },
  { type: 'slantedRoof', mat: 'sageCurtain', pos: [24, -2.7, -134], w: 8.8, h: 50, d: 8.8, rotY: -0.22, glass: '#b4c6be', trim: '#cbd5e1' },
  { type: 'taperedSpire', mat: 'bronzeTower', pos: [-44, -2.7, -130], w: 9.2, h: 52, rotY: 0.12, glass: '#ccb8a6', trim: '#e2e8f0' },
  { type: 'twinBridge', mat: 'curtainSilver', pos: [45, -2.7, -132], w: 5.6, h: 52, rotY: -0.14, glass: '#cbd5e1', trim: '#e2e8f0' },
];

const TREES = [
  [-8.0, -11, 1.15],
  [8.0, -11, 1.2],
  [-11.0, -20, 1.35],
  [11.0, -20, 1.3],
  [-15.0, -30, 1.5],
  [15.0, -30, 1.45],
  [-21.0, -40, 1.65],
  [21.0, -40, 1.6],
  [-10.5, -46, 1.35],
  [10.5, -46, 1.35],
  [-13.5, 9, 1.25],
  [13.5, 9, 1.3],
];

const SHUTTLE_LANES = [
  { x: -2.0, zStart: -90, zEnd: -7, speed: 9.0, offset: 0, color: '#e2e8f0' },
  { x: -2.0, zStart: -90, zEnd: -7, speed: 9.0, offset: 38, color: '#cbd5e1' },
  { x: -3.5, zStart: -90, zEnd: -7, speed: 11.2, offset: 18, color: '#ffffff' },
  { x: 2.0, zStart: -7, zEnd: -90, speed: 9.5, offset: 10, color: '#fb7185' },
  { x: 2.0, zStart: -7, zEnd: -90, speed: 9.5, offset: 48, color: '#34d399' },
  { x: 3.5, zStart: -7, zEnd: -90, speed: 11.5, offset: 28, color: '#a78bfa' },
];

const BOKEH_ORBS = [
  { pos: [-12.5, 5.2, -26], radius: 1.8, color: '#e0f2fe', opacity: 0.22 },
  { pos: [-18.2, 8.6, -34], radius: 2.4, color: '#e2e8f0', opacity: 0.18 },
  { pos: [12.8, 5.4, -24], radius: 1.9, color: '#e0f2fe', opacity: 0.24 },
  { pos: [18.5, 9.2, -36], radius: 2.6, color: '#fbcfe8', opacity: 0.18 },
  { pos: [9.0, 2.8, -22], radius: 1.3, color: '#ffffff', opacity: 0.2 },
  { pos: [-9.0, 2.6, -22], radius: 1.3, color: '#ffffff', opacity: 0.2 },
];

const VECTOR_CLOUDS = [
  { pos: [-32.0, 18.0, -56], scale: [34.0, 15.0, 1], flip: false, opacity: 0.86, rot: 0.05 },
  { pos: [-11.5, 7.6, -46], scale: [23.0, 9.8, 1], flip: true, opacity: 0.72, rot: -0.04 },
  { pos: [28.0, 21.0, -64], scale: [38.0, 16.5, 1], flip: true, opacity: 0.88, rot: -0.05 },
  { pos: [14.5, 11.2, -44], scale: [22.0, 9.6, 1], flip: false, opacity: 0.72, rot: 0.03 },
  { pos: [-46.0, 6.4, -76], scale: [32.0, 13.5, 1], flip: false, opacity: 0.78, rot: 0.02 },
  { pos: [45.0, 7.2, -78], scale: [30.0, 12.6, 1], flip: true, opacity: 0.74, rot: -0.03 },
  { pos: [-2.0, 4.8, -62], scale: [34.0, 10.5, 1], flip: false, opacity: 0.56, rot: 0.01 },
  { pos: [36.0, 15.6, -92], scale: [42.0, 17.6, 1], flip: false, opacity: 0.78, rot: 0.04 },
  { pos: [-24.0, 24.4, -88], scale: [32.0, 13.8, 1], flip: true, opacity: 0.74, rot: -0.04 },
  { pos: [7.0, 25.8, -104], scale: [36.0, 14.8, 1], flip: false, opacity: 0.68, rot: 0.02 },
];

const SKY_BIRDS = [
  { pos: [8.8, 12.6, -34], speed: 0.7, scale: 0.24 },
  { pos: [10.1, 13.3, -36], speed: 0.65, scale: 0.2 },
  { pos: [7.5, 12.0, -33], speed: 0.75, scale: 0.22 },
  { pos: [-9.4, 13.6, -38], speed: 0.6, scale: 0.21 },
  { pos: [-8.1, 14.2, -40], speed: 0.62, scale: 0.18 },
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

// 6 distinct realistic daytime architectural facade generators (no repetitive bright yellow+blue dots)
function buildArchitectureTexture({ mode, wall, rib, darkGlass, midGlass, softGlow }) {
  const albedo = document.createElement('canvas');
  albedo.width = 512;
  albedo.height = 512;
  const ctxA = albedo.getContext('2d');
  ctxA.fillStyle = wall;
  ctxA.fillRect(0, 0, 512, 512);

  const emissive = document.createElement('canvas');
  emissive.width = 512;
  emissive.height = 512;
  const ctxE = emissive.getContext('2d');
  ctxE.fillStyle = '#000000';
  ctxE.fillRect(0, 0, 512, 512);

  if (mode === 'ribbon') {
    for (let y = 10; y < 504; y += 32) {
      const grad = ctxA.createLinearGradient(0, y, 0, y + 14);
      grad.addColorStop(0, darkGlass);
      grad.addColorStop(0.55, midGlass);
      grad.addColorStop(1, darkGlass);
      ctxA.fillStyle = grad;
      ctxA.fillRect(0, y, 512, 14);

      ctxA.fillStyle = rib;
      ctxA.fillRect(0, y + 14, 512, 3);
      for (let x = 0; x < 512; x += 64) {
        ctxA.fillRect(x, y, 4, 14);
      }
    }
  } else if (mode === 'diagrid') {
    ctxA.fillStyle = darkGlass;
    ctxA.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 32) {
      const r = hash2(y, 3.7);
      ctxA.fillStyle = r > 0.55 ? midGlass : darkGlass;
      ctxA.fillRect(0, y + 2, 512, 26);
    }
    ctxA.strokeStyle = rib;
    ctxA.lineWidth = 6;
    for (let offset = -512; offset <= 1024; offset += 128) {
      ctxA.beginPath();
      ctxA.moveTo(offset, 0);
      ctxA.lineTo(offset + 512, 512);
      ctxA.stroke();
      ctxA.beginPath();
      ctxA.moveTo(offset, 512);
      ctxA.lineTo(offset + 512, 0);
      ctxA.stroke();
    }
  } else {
    const stepX = mode === 'stone' ? 32 : 24;
    const stepY = mode === 'stone' ? 28 : 22;
    const winW = mode === 'stone' ? 16 : 19;
    const winH = mode === 'stone' ? 16 : 16;

    for (let y = 6; y < 504; y += stepY) {
      ctxA.fillStyle = rib;
      ctxA.fillRect(0, y - 3, 512, 3);

      // Periodic double-height mechanical louver band every 8 floors
      if (((y / stepY) | 0) % 8 === 0) {
        ctxA.fillStyle = rib;
        ctxA.fillRect(0, y, 512, winH);
        continue;
      }

      for (let x = 4; x < 504; x += stepX) {
        const r = hash2(x * 0.17 + stepX, y * 0.23 + stepY);
        ctxA.fillStyle = r > 0.62 ? midGlass : darkGlass;
        ctxA.fillRect(x, y, winW, winH);

        if (r > 0.91) {
          ctxE.fillStyle = softGlow;
          ctxE.fillRect(x, y, winW, winH);
        }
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
    curtainSilver: buildArchitectureTexture({
      mode: 'curtain',
      wall: '#94a3b8',
      rib: '#cbd5e1',
      darkGlass: '#334155',
      midGlass: '#64748b',
      softGlow: '#e2e8f0',
    }),
    ribbonLimestone: buildArchitectureTexture({
      mode: 'ribbon',
      wall: '#dcd4c6',
      rib: '#b8ae9c',
      darkGlass: '#2b3440',
      midGlass: '#4b5563',
      softGlow: '#f3efe6',
    }),
    bronzeTower: buildArchitectureTexture({
      mode: 'curtain',
      wall: '#5c4d42',
      rib: '#8c7666',
      darkGlass: '#29221d',
      midGlass: '#4a3d33',
      softGlow: '#e7d9c6',
    }),
    diagridCharcoal: buildArchitectureTexture({
      mode: 'diagrid',
      wall: '#1e293b',
      rib: '#64748b',
      darkGlass: '#1e2631',
      midGlass: '#3b4859',
      softGlow: '#cbd5e1',
    }),
    sageCurtain: buildArchitectureTexture({
      mode: 'curtain',
      wall: '#6d857e',
      rib: '#cbd5e1',
      darkGlass: '#283c38',
      midGlass: '#4a6861',
      softGlow: '#dce7e3',
    }),
    sandstoneLoft: buildArchitectureTexture({
      mode: 'stone',
      wall: '#c2a892',
      rib: '#9e846f',
      darkGlass: '#262930',
      midGlass: '#3e4450',
      softGlow: '#ede4d8',
    }),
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
      const dist = 5.0 + hash2(i, 2.7) * 44.0;
      const wx = Math.cos(angle) * dist * 1.35;
      const wz = Math.sin(angle) * dist - 20;
      if (Math.abs(wx) < 6.5 && wz < 14 && wz > -104) continue;
      if (Math.abs(wz + 56) < 5.5 && Math.abs(wx) < 68) continue;
      if (wx * wx + wz * wz < 24) continue;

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
  const texSet = facadePalette[spec.mat] || facadePalette.curtainSilver;
  const isStone = spec.mat === 'ribbonLimestone' || spec.mat === 'sandstoneLoft';
  const matProps = {
    map: texSet.map,
    emissiveMap: texSet.emissiveMap,
    color: spec.glass,
    emissive: '#f8fafc',
    emissiveIntensity: 0.16,
    roughness: isStone ? 0.62 : 0.18,
    metalness: spec.mat === 'curtainSilver' || spec.mat === 'bronzeTower' ? 0.55 : 0.25,
    clearcoat: isStone ? 0.15 : 0.78,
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
        <mesh position={[0, h / 2 + 1.6, 0]} rotation={[0.35, 0, 0]}>
          <boxGeometry args={[w * 0.96, 4.2, d * 0.96]} />
          <meshPhysicalMaterial {...matProps} />
        </mesh>
        <mesh position={[0, h / 2 + 3.6, -d * 0.1]} rotation={[0.35, 0, 0]}>
          <boxGeometry args={[w * 1.02, 0.45, d * 1.02]} />
          <meshStandardMaterial color={trim} roughness={0.28} metalness={0.6} />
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
        <mesh position={[0, h + 4.4, 0]}>
          <cylinderGeometry args={[0.07, 0.22, 8.8, 12]} />
          <meshStandardMaterial color={trim} metalness={0.75} roughness={0.25} />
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
        {/* Architectural glass skybridge connecting twin towers */}
        <mesh position={[0, h * 0.16, 0]}>
          <boxGeometry args={[w * 1.4, 2.0, w * 0.65]} />
          <meshStandardMaterial color={trim} metalness={0.65} roughness={0.25} />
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
        <mesh position={[0, h / 2 + 0.5, 0]}>
          <cylinderGeometry args={[r * 0.88, r * 1.02, 1.0, 36]} />
          <meshStandardMaterial color={trim} metalness={0.65} roughness={0.25} />
        </mesh>
        <mesh position={[0, h / 2 + 1.5, 0]}>
          <sphereGeometry args={[r * 0.72, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshPhysicalMaterial color="#cbd5e1" roughness={0.14} metalness={0.55} clearcoat={1} />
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
          <boxGeometry args={[w * 1.08, 0.32, w * 0.9]} />
          <meshStandardMaterial color={trim} metalness={0.6} roughness={0.3} />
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

      {/* Grounded urban avenue road with raised sidewalk curbs & multi-part moving vehicles */}
      <group position={[0, -2.56, 0]}>
        {/* Main north-south boulevard */}
        <mesh position={[0, 0.03, -46]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[10.2, 118]} />
          <meshStandardMaterial map={roadTexture} roughness={0.52} metalness={0.12} />
        </mesh>
        {/* Raised concrete curbs flanking the main avenue */}
        <mesh position={[-5.35, 0.04, -46]} receiveShadow>
          <boxGeometry args={[0.55, 0.14, 118]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.75} />
        </mesh>
        <mesh position={[5.35, 0.04, -46]} receiveShadow>
          <boxGeometry args={[0.55, 0.14, 118]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.75} />
        </mesh>

        {/* Cross boulevard cleanly along flat valley floor at z = -56 */}
        <mesh position={[0, 0.015, -56]} rotation={[-Math.PI / 2, 0, Math.PI / 2]} receiveShadow>
          <planeGeometry args={[8.4, 132]} />
          <meshStandardMaterial map={roadTexture} roughness={0.52} metalness={0.12} />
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
            <group key={idx} position={[lane.x, 0.25, lane.zStart]}>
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

      {/* Pushed-back panoramic skyline with unique architectural materials and shapes */}
      {BUILDING_SPECS.map((spec, idx) => (
        <ArchitecturalBuilding key={idx} spec={spec} facadePalette={facadePalette} />
      ))}

      {/* Geodesic glass pavilion dome in midground park */}
      <group position={[-18.0, -2.65, -56]} scale={1.35}>
        <mesh>
          <sphereGeometry args={[3.4, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshPhysicalMaterial
            color="#94a3b8"
            roughness={0.12}
            metalness={0.65}
            clearcoat={1}
            flatShading
          />
        </mesh>
      </group>

      {/* Detailed Ferris wheel in distant waterfront park */}
      <group position={[23.0, 6.4, -72]} scale={1.45}>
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
