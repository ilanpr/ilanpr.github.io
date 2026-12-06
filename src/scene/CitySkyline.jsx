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

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function getUrbanDistrictMask(wx, wz) {
  const zIn = smoothstep(-76, -98, wz) * (1 - smoothstep(-225, -248, wz));
  const xIn = 1 - smoothstep(185, 218, Math.abs(wx));
  return zIn * xIn;
}

function sampleTerrainHeight(wx, wz) {
  const roadCorridor = wz > -240 && wz < 20 ? Math.exp(-Math.pow(wx / 9.2, 6)) : 0;
  const plazaFlat = Math.exp(-((wx * wx + wz * wz) / 160));
  const cityFlat = getUrbanDistrictMask(wx, wz);
  const flatMask = Math.min(1, Math.max(roadCorridor, plazaFlat, cityFlat));

  const hillNoise = fbm2(wx * 0.02 + 4.1, wz * 0.02 - 2.7, 5);
  const lateralHills = smoothstep(200, 260, Math.abs(wx)) * hillNoise * 16.0;

  const mtnProgress = Math.min(1, Math.max(0, (-wz - 242) / 110));
  const ridge = ridgedFbm(wx * 0.011 + 11.3, wz * 0.013 + 5.7, 5);
  const mountain = mtnProgress * mtnProgress * (ridge * 105.0 + 18.0);

  const raw = (lateralHills + mountain) * (1.0 - flatMask);
  return -2.7 + raw;
}

function createTerrainGeometry() {
  const width = 580;
  const depth = 520;
  const segX = 180;
  const segZ = 180;
  const geo = new THREE.PlaneGeometry(width, depth, segX, segZ);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const c = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const wx = pos.getX(i);
    const wz = pos.getZ(i) - 210;
    pos.setZ(i, wz);

    const wy = sampleTerrainHeight(wx, wz);
    pos.setY(i, wy);

    const relH = wy + 2.7;
    const micro = fbm2(wx * 0.16, wz * 0.16, 4);
    const urbanZone = getUrbanDistrictMask(wx, wz);

    if (urbanZone > 0.25 && relH < 1.5) {
      // Flat paved slate/concrete city floor inside the downtown basin
      const paveTone = 0.34 + micro * 0.08;
      c.setRGB(paveTone, paveTone + 0.02, paveTone + 0.05);
    } else if (relH < 4.5) {
      c.setRGB(0.21 + micro * 0.1, 0.38 + micro * 0.12, 0.17 + micro * 0.05);
    } else if (relH < 22.0) {
      const t = (relH - 4.5) / 17.5;
      c.setRGB(
        THREE.MathUtils.lerp(0.21, 0.18, t) + micro * 0.07,
        THREE.MathUtils.lerp(0.38, 0.3, t) + micro * 0.08,
        THREE.MathUtils.lerp(0.18, 0.24, t)
      );
    } else if (relH < 64.0) {
      const t = (relH - 22.0) / 42.0;
      c.setRGB(
        THREE.MathUtils.lerp(0.25, 0.42, t) + micro * 0.06,
        THREE.MathUtils.lerp(0.33, 0.48, t) + micro * 0.06,
        THREE.MathUtils.lerp(0.4, 0.64, t)
      );
    } else {
      const t = Math.min(1, (relH - 64.0) / 36.0);
      c.setRGB(
        THREE.MathUtils.lerp(0.48, 0.92, t),
        THREE.MathUtils.lerp(0.56, 0.95, t),
        THREE.MathUtils.lerp(0.74, 0.99, t)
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

// Far-distant panoramic metropolis pushed to z = -114 .. -218 sitting cleanly on paved urban blocks
// Flanking wings rise taller (framing left & right like a canyon into open sky/mountains)
const BUILDING_SPECS = [
  // Left distant skyline wing (tall dramatic canyon flanking left side)
  { type: 'slantedRoof', mat: 'curtainSilver', pos: [-54, -2.7, -116], w: 13.0, h: 74, d: 13.0, rotY: 0.32, glass: '#e2e8f0', trim: '#cbd5e1' },
  { type: 'curvedRotunda', mat: 'ribbonLimestone', pos: [-82, -2.7, -122], r: 9.8, h: 56, glass: '#e5ddd0', trim: '#cbd5e1' },
  { type: 'cantileverBox', mat: 'bronzeTower', pos: [-40, -2.7, -138], w: 12.0, h: 82, rotY: 0.2, glass: '#d2c2b2', trim: '#94a3b8' },
  { type: 'taperedSpire', mat: 'diagridCharcoal', pos: [-72, -2.7, -150], w: 14.8, h: 108, rotY: 0.14, glass: '#94a3b8', trim: '#e2e8f0' },
  { type: 'hexPrism', mat: 'sageCurtain', pos: [-110, -2.7, -142], r: 9.2, h: 86, glass: '#b8c9c2', trim: '#cbd5e1' },
  { type: 'twinBridge', mat: 'sandstoneLoft', pos: [-136, -2.7, -166], w: 9.2, h: 92, rotY: 0.26, glass: '#d8c9b8', trim: '#cbd5e1' },
  { type: 'cantileverBox', mat: 'curtainSilver', pos: [-166, -2.7, -184], w: 13.5, h: 78, rotY: 0.32, glass: '#cbd5e1', trim: '#e2e8f0' },

  // Right distant skyline wing (tall dramatic canyon flanking right side)
  { type: 'slantedRoof', mat: 'sandstoneLoft', pos: [56, -2.7, -118], w: 13.2, h: 76, d: 13.2, rotY: -0.32, glass: '#d8c7b6', trim: '#e2e8f0' },
  { type: 'curvedRotunda', mat: 'curtainSilver', pos: [84, -2.7, -124], r: 9.8, h: 58, glass: '#dbe2ea', trim: '#cbd5e1' },
  { type: 'twinBridge', mat: 'sageCurtain', pos: [42, -2.7, -140], w: 8.8, h: 84, rotY: -0.2, glass: '#b5c7c0', trim: '#e2e8f0' },
  { type: 'taperedSpire', mat: 'ribbonLimestone', pos: [74, -2.7, -152], w: 15.0, h: 112, rotY: -0.16, glass: '#e6dfd3', trim: '#cbd5e1' },
  { type: 'hexPrism', mat: 'bronzeTower', pos: [112, -2.7, -146], r: 9.2, h: 88, glass: '#cbb7a3', trim: '#cbd5e1' },
  { type: 'cantileverBox', mat: 'diagridCharcoal', pos: [140, -2.7, -168], w: 13.0, h: 90, rotY: -0.26, glass: '#a1adb8', trim: '#cbd5e1' },
  { type: 'slantedRoof', mat: 'ribbonLimestone', pos: [168, -2.7, -186], w: 13.6, h: 74, d: 13.6, rotY: -0.3, glass: '#e0d6c6', trim: '#cbd5e1' },

  // Deeper central skyline corridor leaving clean air behind the central signpost
  { type: 'hexPrism', mat: 'ribbonLimestone', pos: [-26, -2.7, -168], r: 8.2, h: 68, glass: '#dfd6c7', trim: '#cbd5e1' },
  { type: 'cantileverBox', mat: 'curtainSilver', pos: [28, -2.7, -170], w: 11.4, h: 66, rotY: 0.14, glass: '#d1d9e2', trim: '#e2e8f0' },
  { type: 'taperedSpire', mat: 'curtainSilver', pos: [1.5, -2.7, -198], w: 15.0, h: 94, rotY: 0.05, glass: '#cbd5e1', trim: '#f1f5f9' },
  { type: 'slantedRoof', mat: 'bronzeTower', pos: [-24, -2.7, -200], w: 12.0, h: 74, d: 12.0, rotY: 0.22, glass: '#c9b7a5', trim: '#cbd5e1' },
  { type: 'twinBridge', mat: 'diagridCharcoal', pos: [26, -2.7, -202], w: 8.2, h: 78, rotY: -0.18, glass: '#9aa6b2', trim: '#cbd5e1' },
  { type: 'curvedRotunda', mat: 'sageCurtain', pos: [-50, -2.7, -186], r: 10.2, h: 66, glass: '#b8cac3', trim: '#e2e8f0' },
  { type: 'curvedRotunda', mat: 'sandstoneLoft', pos: [52, -2.7, -188], r: 10.4, h: 68, glass: '#d7c6b5', trim: '#cbd5e1' },
  { type: 'hexPrism', mat: 'diagridCharcoal', pos: [-9, -2.7, -218], r: 8.6, h: 68, glass: '#8d99a6', trim: '#cbd5e1' },
  { type: 'cantileverBox', mat: 'ribbonLimestone', pos: [-38, -2.7, -216], w: 11.6, h: 70, rotY: 0.24, glass: '#e2d9cb', trim: '#cbd5e1' },
  { type: 'slantedRoof', mat: 'sageCurtain', pos: [38, -2.7, -218], w: 12.0, h: 72, d: 12.0, rotY: -0.22, glass: '#b4c6be', trim: '#cbd5e1' },
  { type: 'taperedSpire', mat: 'bronzeTower', pos: [-68, -2.7, -214], w: 12.6, h: 82, rotY: 0.12, glass: '#ccb8a6', trim: '#e2e8f0' },
  { type: 'twinBridge', mat: 'curtainSilver', pos: [68, -2.7, -216], w: 8.0, h: 82, rotY: -0.14, glass: '#cbd5e1', trim: '#e2e8f0' },
];

const TREES = [
  [-9.5, -14, 1.25],
  [9.5, -14, 1.25],
  [-14.5, -28, 1.45],
  [14.5, -28, 1.45],
  [-21.0, -44, 1.6],
  [21.0, -44, 1.55],
  [-28.0, -60, 1.75],
  [28.0, -60, 1.75],
  [-15.5, -72, 1.5],
  [15.5, -72, 1.5],
  [-14.5, 8, 1.25],
  [14.5, 8, 1.3],
];

// Realistic real-world automotive paint palette (pearl white, silver, graphite, slate navy, burgundy)
const SHUTTLE_LANES = [
  { x: -2.0, zStart: -155, zEnd: -7, speed: 12.0, offset: 0, color: '#f8fafc' },
  { x: -2.0, zStart: -155, zEnd: -7, speed: 12.0, offset: 60, color: '#334155' },
  { x: -3.5, zStart: -155, zEnd: -7, speed: 14.5, offset: 28, color: '#cbd5e1' },
  { x: 2.0, zStart: -7, zEnd: -155, speed: 12.5, offset: 14, color: '#1e3a5f' },
  { x: 2.0, zStart: -7, zEnd: -155, speed: 12.5, offset: 76, color: '#991b1b' },
  { x: 3.5, zStart: -7, zEnd: -155, speed: 15.0, offset: 42, color: '#64748b' },
];

const BOKEH_ORBS = [
  { pos: [-14.5, 6.2, -32], radius: 2.0, color: '#e0f2fe', opacity: 0.2 },
  { pos: [-22.0, 10.6, -48], radius: 2.8, color: '#e2e8f0', opacity: 0.16 },
  { pos: [14.8, 6.4, -30], radius: 2.0, color: '#e0f2fe', opacity: 0.22 },
  { pos: [23.0, 11.2, -52], radius: 2.9, color: '#fbcfe8', opacity: 0.16 },
  { pos: [10.0, 3.6, -26], radius: 1.4, color: '#ffffff', opacity: 0.18 },
  { pos: [-10.0, 3.4, -26], radius: 1.4, color: '#ffffff', opacity: 0.18 },
];

const VECTOR_CLOUDS = [
  { pos: [-56.0, 28.0, -96], scale: [54.0, 23.0, 1], flip: false, opacity: 0.86, rot: 0.05 },
  { pos: [-19.5, 13.5, -78], scale: [36.0, 15.5, 1], flip: true, opacity: 0.72, rot: -0.04 },
  { pos: [48.0, 33.0, -108], scale: [60.0, 26.0, 1], flip: true, opacity: 0.88, rot: -0.05 },
  { pos: [24.5, 18.0, -76], scale: [34.0, 14.5, 1], flip: false, opacity: 0.72, rot: 0.03 },
  { pos: [-82.0, 14.4, -128], scale: [50.0, 21.0, 1], flip: false, opacity: 0.78, rot: 0.02 },
  { pos: [80.0, 15.2, -132], scale: [48.0, 20.0, 1], flip: true, opacity: 0.74, rot: -0.03 },
  { pos: [-4.0, 11.8, -105], scale: [52.0, 16.0, 1], flip: false, opacity: 0.56, rot: 0.01 },
  { pos: [62.0, 26.6, -158], scale: [66.0, 27.6, 1], flip: false, opacity: 0.78, rot: 0.04 },
  { pos: [-42.0, 38.4, -148], scale: [52.0, 22.0, 1], flip: true, opacity: 0.74, rot: -0.04 },
  { pos: [12.0, 42.8, -172], scale: [58.0, 24.0, 1], flip: false, opacity: 0.68, rot: 0.02 },
];

const SKY_BIRDS = [
  { pos: [11.8, 16.6, -48], speed: 0.7, scale: 0.28 },
  { pos: [13.5, 17.4, -52], speed: 0.65, scale: 0.23 },
  { pos: [10.0, 15.8, -46], speed: 0.75, scale: 0.25 },
  { pos: [-12.4, 17.6, -54], speed: 0.6, scale: 0.24 },
  { pos: [-10.5, 18.4, -56], speed: 0.62, scale: 0.21 },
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

function ArchitecturalPodium({ width, depth, rotY = 0, pos }) {
  return (
    <group position={pos} rotation={[0, rotY, 0]}>
      {/* Concrete sidewalk block */}
      <mesh position={[0, 0.12, 0]} receiveShadow>
        <boxGeometry args={[width + 7.5, 0.24, depth + 7.5]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.82} metalness={0.05} />
      </mesh>
      {/* Stepped granite plinth */}
      <mesh position={[0, 0.52, 0]} receiveShadow>
        <boxGeometry args={[width + 3.2, 0.56, depth + 3.2]} />
        <meshStandardMaterial color="#64748b" roughness={0.62} metalness={0.22} />
      </mesh>
      {/* Glazed street-level lobby */}
      <mesh position={[0, 1.9, 0]}>
        <boxGeometry args={[width + 0.8, 2.2, depth + 0.8]} />
        <meshPhysicalMaterial color="#334155" roughness={0.18} metalness={0.55} clearcoat={0.8} />
      </mesh>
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

  const baseW = spec.w || (spec.r ? spec.r * 2 : 10);
  const baseD = spec.d || (spec.r ? spec.r * 2 : 10);
  const basePodium = (
    <ArchitecturalPodium
      width={spec.type === 'twinBridge' ? baseW * 2.5 : baseW}
      depth={baseD}
      rotY={spec.rotY || 0}
      pos={spec.pos}
    />
  );

  if (spec.type === 'slantedRoof') {
    const { pos, w, h, d, rotY, trim } = spec;
    return (
      <group>
        {basePodium}
        <group position={[pos[0], pos[1] + h / 2, pos[2]]} rotation={[0, rotY, 0]}>
          <mesh>
            <boxGeometry args={[w, h, d]} />
            <meshPhysicalMaterial {...matProps} />
          </mesh>
          <mesh position={[0, h / 2 + 2.0, 0]} rotation={[0.35, 0, 0]}>
            <boxGeometry args={[w * 0.96, 5.2, d * 0.96]} />
            <meshPhysicalMaterial {...matProps} />
          </mesh>
          <mesh position={[0, h / 2 + 4.4, -d * 0.1]} rotation={[0.35, 0, 0]}>
            <boxGeometry args={[w * 1.02, 0.55, d * 1.02]} />
            <meshStandardMaterial color={trim} roughness={0.28} metalness={0.6} />
          </mesh>
        </group>
      </group>
    );
  }

  if (spec.type === 'taperedSpire') {
    const { pos, w, h, rotY, trim } = spec;
    return (
      <group>
        {basePodium}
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
          <mesh position={[0, h + 5.5, 0]}>
            <cylinderGeometry args={[0.08, 0.28, 11.0, 12]} />
            <meshStandardMaterial color={trim} metalness={0.75} roughness={0.25} />
          </mesh>
        </group>
      </group>
    );
  }

  if (spec.type === 'twinBridge') {
    const { pos, w, h, rotY, trim } = spec;
    return (
      <group>
        {basePodium}
        <group position={[pos[0], pos[1] + h / 2, pos[2]]} rotation={[0, rotY, 0]}>
          <mesh position={[-w * 0.72, 0, 0]}>
            <boxGeometry args={[w, h, w]} />
            <meshPhysicalMaterial {...matProps} />
          </mesh>
          <mesh position={[w * 0.72, -h * 0.06, 0]}>
            <boxGeometry args={[w, h * 0.88, w]} />
            <meshPhysicalMaterial {...matProps} />
          </mesh>
          <mesh position={[0, h * 0.16, 0]}>
            <boxGeometry args={[w * 1.4, 2.4, w * 0.65]} />
            <meshStandardMaterial color={trim} metalness={0.65} roughness={0.25} />
          </mesh>
        </group>
      </group>
    );
  }

  if (spec.type === 'curvedRotunda') {
    const { pos, r, h, trim } = spec;
    return (
      <group>
        {basePodium}
        <group position={[pos[0], pos[1] + h / 2, pos[2]]}>
          <mesh>
            <cylinderGeometry args={[r, r * 1.08, h, 36]} />
            <meshPhysicalMaterial {...matProps} />
          </mesh>
          <mesh position={[0, h / 2 + 0.6, 0]}>
            <cylinderGeometry args={[r * 0.88, r * 1.02, 1.2, 36]} />
            <meshStandardMaterial color={trim} metalness={0.65} roughness={0.25} />
          </mesh>
          <mesh position={[0, h / 2 + 2.0, 0]}>
            <sphereGeometry args={[r * 0.72, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshPhysicalMaterial color="#cbd5e1" roughness={0.14} metalness={0.55} clearcoat={1} />
          </mesh>
        </group>
      </group>
    );
  }

  if (spec.type === 'cantileverBox') {
    const { pos, w, h, rotY, trim } = spec;
    return (
      <group>
        {basePodium}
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
            <boxGeometry args={[w * 1.08, 0.38, w * 0.9]} />
            <meshStandardMaterial color={trim} metalness={0.6} roughness={0.3} />
          </mesh>
        </group>
      </group>
    );
  }

  // hexPrism
  const { pos, r, h, trim } = spec;
  return (
    <group>
      {basePodium}
      <group position={[pos[0], pos[1] + h / 2, pos[2]]}>
        <mesh>
          <cylinderGeometry args={[r * 0.92, r, h, 6]} />
          <meshPhysicalMaterial {...matProps} />
        </mesh>
        <mesh position={[0, h / 2 + 1.1, 0]}>
          <cylinderGeometry args={[r * 0.45, r * 0.9, 2.2, 6]} />
          <meshStandardMaterial color={trim} roughness={0.3} metalness={0.5} />
        </mesh>
      </group>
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

      {/* Grounded urban avenue road grid, paved city sidewalks & multi-part moving vehicles */}
      <group position={[0, -2.56, 0]}>
        {/* Paved concrete downtown apron */}
        <mesh position={[0, -0.02, -160]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[380, 148]} />
          <meshStandardMaterial color="#64748b" roughness={0.84} metalness={0.08} />
        </mesh>

        {/* Main north-south boulevard */}
        <mesh position={[0, 0.03, -108]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[10.4, 240]} />
          <meshStandardMaterial map={roadTexture} roughness={0.52} metalness={0.12} />
        </mesh>
        {/* Raised concrete curbs flanking the main avenue */}
        <mesh position={[-5.45, 0.04, -108]} receiveShadow>
          <boxGeometry args={[0.6, 0.14, 240]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.75} />
        </mesh>
        <mesh position={[5.45, 0.04, -108]} receiveShadow>
          <boxGeometry args={[0.6, 0.14, 240]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.75} />
        </mesh>

        {/* Urban cross boulevards cleanly along flat downtown concrete grid */}
        {[-108, -148, -196].map((cz) => (
          <group key={cz}>
            <mesh position={[0, 0.02, cz]} rotation={[-Math.PI / 2, 0, Math.PI / 2]} receiveShadow>
              <planeGeometry args={[9.2, 360]} />
              <meshStandardMaterial map={roadTexture} roughness={0.52} metalness={0.12} />
            </mesh>
            <mesh position={[0, 0.03, cz - 4.9]} receiveShadow>
              <boxGeometry args={[360, 0.12, 0.6]} />
              <meshStandardMaterial color="#cbd5e1" roughness={0.75} />
            </mesh>
            <mesh position={[0, 0.03, cz + 4.9]} receiveShadow>
              <boxGeometry args={[360, 0.12, 0.6]} />
              <meshStandardMaterial color="#cbd5e1" roughness={0.75} />
            </mesh>
          </group>
        ))}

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
                <boxGeometry args={[0.74, 0.3, 1.6]} />
                <meshPhysicalMaterial color={lane.color} roughness={0.18} metalness={0.45} clearcoat={0.85} />
              </mesh>
              <mesh position={[0, 0.22, -0.05]}>
                <boxGeometry args={[0.6, 0.22, 0.88]} />
                <meshPhysicalMaterial color="#1e293b" roughness={0.08} metalness={0.7} clearcoat={1} />
              </mesh>
              {[-0.36, 0.36].map((wx) =>
                [-0.48, 0.48].map((wz) => (
                  <mesh key={`${wx}-${wz}`} position={[wx, -0.14, wz]} rotation={[0, 0, Math.PI / 2]}>
                    <cylinderGeometry args={[0.13, 0.13, 0.08, 12]} />
                    <meshStandardMaterial color="#0f172a" roughness={0.85} />
                  </mesh>
                ))
              )}
              <mesh position={[0, 0.02, lane.zEnd > lane.zStart ? 0.81 : -0.81]}>
                <boxGeometry args={[0.56, 0.09, 0.04]} />
                <meshBasicMaterial color={lane.zEnd > lane.zStart ? '#fef08a' : '#ef4444'} />
              </mesh>
            </group>
          ))}
        </group>
      </group>

      {/* Pushed-back panoramic skyline with unique architectural materials and shapes */}
      {BUILDING_SPECS.map((spec, idx) => (
        <ArchitecturalBuilding key={idx} spec={spec} facadePalette={facadePalette} />
      ))}

      {/* Geodesic glass pavilion dome on paved park plaza */}
      <group position={[-28.0, -2.65, -96]} scale={1.9}>
        <mesh position={[0, 0.12, 0]}>
          <cylinderGeometry args={[4.2, 4.4, 0.25, 32]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.78} />
        </mesh>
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

      {/* Detailed Ferris wheel in distant city plaza */}
      <group position={[34.0, 9.6, -112]} scale={2.1}>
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
