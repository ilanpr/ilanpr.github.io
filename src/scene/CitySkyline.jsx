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
  const zIn = smoothstep(-165, -195, wz) * (1 - smoothstep(-310, -340, wz));
  const xIn = 1 - smoothstep(260, 310, Math.abs(wx));
  return zIn * xIn;
}

function getCityPlateauElevation(wx, wz) {
  // Raised scenic terrace plateau climbing smoothly behind the park (from -2.7 at z=-85 up to +22 at z=-190)
  const rise = smoothstep(-85, -185, wz);
  return rise * 24.0;
}

function sampleTerrainHeight(wx, wz) {
  const roadCorridor = wz > -125 && wz < 20 ? Math.exp(-Math.pow(wx / 9.2, 6)) : 0;
  const plazaFlat = Math.exp(-((wx * wx + wz * wz) / 160));
  const nearFlat = Math.min(1, Math.max(roadCorridor, plazaFlat));

  const plateau = getCityPlateauElevation(wx, wz);

  const hillNoise = fbm2(wx * 0.015 + 4.1, wz * 0.015 - 2.7, 5);
  const lateralHills = smoothstep(130, 250, Math.abs(wx)) * hillNoise * 26.0 * (1 - getUrbanDistrictMask(wx, wz));

  // Tall snow-capped alpine mountains crowning high behind the raised city (z = -315..-600)
  const mtnProgress = Math.min(1, Math.max(0, (-wz - 285) / 170));
  const ridgeMain = ridgedFbm(wx * 0.0085 + 11.3, wz * 0.01 + 5.7, 5);
  const ridgeDetail = ridgedFbm(wx * 0.02 + 2.1, wz * 0.02 + 9.4, 4);
  const mountain = mtnProgress * (ridgeMain * 265.0 + ridgeDetail * 65.0 + 48.0);

  return -2.7 + (plateau + lateralHills + mountain) * (1.0 - nearFlat);
}

function createTerrainGeometry() {
  const width = 960;
  const depth = 780;
  const segX = 200;
  const segZ = 200;
  const geo = new THREE.PlaneGeometry(width, depth, segX, segZ);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const c = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const wx = pos.getX(i);
    const wz = pos.getZ(i) - 310;
    pos.setZ(i, wz);

    const wy = sampleTerrainHeight(wx, wz);
    pos.setY(i, wy);

    const relH = wy + 2.7;
    const micro = fbm2(wx * 0.12, wz * 0.12, 4);
    const urbanZone = getUrbanDistrictMask(wx, wz);

    if (urbanZone > 0.25 && relH < 32.0) {
      const paveTone = 0.56 + micro * 0.08;
      c.setRGB(paveTone, paveTone + 0.01, paveTone + 0.03);
    } else if (relH < 25.0) {
      // Transition hillside smoothly into warm paved urban stone terraces where city walkways & plazas begin
      const cityBelt = smoothstep(-94, -138, wz) * (1 - smoothstep(145, 225, Math.abs(wx)));
      const shadeBand = fbm2(wx * 0.032 - 1.5, wz * 0.032 + 4.8, 3);
      if (cityBelt > 0.25) {
        const stone = 0.64 + micro * 0.07;
        c.setRGB(stone, stone - 0.01, stone - 0.04);
      } else {
        c.setRGB(
          0.14 + shadeBand * 0.11 + micro * 0.05,
          0.31 + shadeBand * 0.14 + micro * 0.07,
          0.14 + shadeBand * 0.06 + micro * 0.04
        );
      }
    } else if (relH < 68.0) {
      const t = (relH - 16.0) / 52.0;
      c.setRGB(
        THREE.MathUtils.lerp(0.2, 0.22, t) + micro * 0.07,
        THREE.MathUtils.lerp(0.38, 0.34, t) + micro * 0.08,
        THREE.MathUtils.lerp(0.18, 0.42, t)
      );
    } else if (relH < 165.0) {
      const t = (relH - 68.0) / 97.0;
      c.setRGB(
        THREE.MathUtils.lerp(0.26, 0.48, t) + micro * 0.06,
        THREE.MathUtils.lerp(0.36, 0.58, t) + micro * 0.06,
        THREE.MathUtils.lerp(0.5, 0.78, t)
      );
    } else {
      const t = Math.min(1, (relH - 165.0) / 80.0);
      c.setRGB(
        THREE.MathUtils.lerp(0.62, 0.96, t),
        THREE.MathUtils.lerp(0.72, 0.98, t),
        THREE.MathUtils.lerp(0.86, 1.0, t)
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

// Warm sunlit stylized miniature town architecture (warm plaster tones + clay terracotta roofs)
const BUILDING_SPECS = [
  // Left miniature skyline cluster
  { type: 'slantedRoof', mat: 'sandstoneLoft', pos: [-168, 21, -210], w: 18, h: 122, d: 18, rotY: 0.25, glass: '#fdf4e7', roof: '#e06d53', trim: '#f5e1c8' },
  { type: 'taperedSpire', mat: 'ribbonLimestone', pos: [-132, 22, -238], w: 20, h: 148, rotY: 0.18, glass: '#faeddc', roof: '#d97706', trim: '#e2e8f0' },
  { type: 'curvedRotunda', mat: 'sageCurtain', pos: [-96, 21, -205], r: 13, h: 98, glass: '#dcece2', roof: '#c25e4a', trim: '#f5efe6' },
  { type: 'hexPrism', mat: 'bronzeTower', pos: [-215, 22, -245], r: 13, h: 118, glass: '#f4d5b7', roof: '#64748b', trim: '#fde68a' },
  { type: 'cantileverBox', mat: 'curtainSilver', pos: [-68, 21, -246], w: 16, h: 108, rotY: 0.2, glass: '#e9f0f7', roof: '#e07a5f', trim: '#f8fafc' },

  // Right miniature skyline cluster
  { type: 'slantedRoof', mat: 'sandstoneLoft', pos: [98, 21, -208], w: 18, h: 104, d: 18, rotY: -0.26, glass: '#f8e6ce', roof: '#3b8270', trim: '#fef3c7' },
  { type: 'taperedSpire', mat: 'ribbonLimestone', pos: [134, 22, -240], w: 20, h: 152, rotY: -0.18, glass: '#fcf3e6', roof: '#e06d53', trim: '#f8e1b4' },
  { type: 'curvedRotunda', mat: 'curtainSilver', pos: [172, 21, -214], r: 13, h: 116, glass: '#e5edf6', roof: '#d97706', trim: '#ffffff' },
  { type: 'twinBridge', mat: 'sageCurtain', pos: [218, 22, -248], w: 11, h: 114, rotY: -0.22, glass: '#d7ebe2', roof: '#5b7c99', trim: '#f8fafc' },
  { type: 'cantileverBox', mat: 'diagridCharcoal', pos: [70, 21, -248], w: 16, h: 106, rotY: -0.2, glass: '#e7dfd4', roof: '#e06d53', trim: '#f1e8da' },

  // Stepped mid-village behind central signpost
  { type: 'hexPrism', mat: 'ribbonLimestone', pos: [-38, 21, -258], r: 11, h: 82, glass: '#f9f1e4', roof: '#e07a5f', trim: '#fef3c7' },
  { type: 'cantileverBox', mat: 'curtainSilver', pos: [38, 21, -260], w: 14, h: 86, rotY: 0.14, glass: '#e6eef7', roof: '#3b8270', trim: '#f8fafc' },
  { type: 'slantedRoof', mat: 'bronzeTower', pos: [-16, 21, -282], w: 14, h: 78, d: 14, rotY: 0.2, glass: '#f3d8bc', roof: '#c25e4a', trim: '#fde68a' },
  { type: 'twinBridge', mat: 'diagridCharcoal', pos: [18, 21, -284], w: 10, h: 82, rotY: -0.18, glass: '#ebe3d8', roof: '#64748b', trim: '#ffffff' },
  { type: 'taperedSpire', mat: 'curtainSilver', pos: [2.0, 22, -305], w: 15, h: 98, rotY: 0.05, glass: '#f8f3eb', roof: '#e06d53', trim: '#fef08a' },
];

// Low warm miniature coastal townhouses along raised terrace
const INFILL_BLOCKS = Array.from({ length: 15 }, (_, i) => {
  const x = (i - 7) * 34;
  const z = -238 - (i % 2) * 28;
  const h = 34 + ((i * 11) % 20);
  const w = 26;
  const mats = ['ribbonLimestone', 'sandstoneLoft', 'sageCurtain', 'curtainSilver'];
  const glasses = ['#fdf4e7', '#f5dfc4', '#dcece2', '#e9f0f7'];
  const roofs = ['#e06d53', '#d97706', '#3b8270', '#5b7c99'];
  return {
    type: 'slantedRoof',
    mat: mats[i % mats.length],
    pos: [x, 19, z],
    w,
    h,
    d: 18,
    rotY: (i % 2 === 0 ? 1 : -1) * 0.05,
    glass: glasses[i % glasses.length],
    roof: roofs[i % roofs.length],
    trim: '#fffbf5',
  };
});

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
  { x: -2.0, zStart: -195, zEnd: -7, speed: 12.0, offset: 0, color: '#f8fafc' },
  { x: -2.0, zStart: -195, zEnd: -7, speed: 12.0, offset: 60, color: '#334155' },
  { x: -3.5, zStart: -195, zEnd: -7, speed: 14.5, offset: 28, color: '#cbd5e1' },
  { x: 2.0, zStart: -7, zEnd: -195, speed: 12.5, offset: 14, color: '#1e3a5f' },
  { x: 2.0, zStart: -7, zEnd: -195, speed: 12.5, offset: 76, color: '#991b1b' },
  { x: 3.5, zStart: -7, zEnd: -195, speed: 15.0, offset: 42, color: '#64748b' },
];

// Visible hillside promenade traffic gliding cleanly across the left & right scene wings
const CROSS_CARS = [
  { z: -134.8, xStart: -130, xEnd: 130, speed: 15.0, offset: 0, color: '#ef4444' },
  { z: -134.8, xStart: -130, xEnd: 130, speed: 15.0, offset: 82, color: '#f8fafc' },
  { z: -134.8, xStart: -130, xEnd: 130, speed: 15.0, offset: 164, color: '#facc15' },
  { z: -140.4, xStart: 130, xEnd: -130, speed: 16.5, offset: 28, color: '#38bdf8' },
  { z: -140.4, xStart: 130, xEnd: -130, speed: 16.5, offset: 112, color: '#1e293b' },
  { z: -140.4, xStart: 130, xEnd: -130, speed: 16.5, offset: 196, color: '#fb923c' },
];

const BOKEH_ORBS = [
  { pos: [-18.5, 8.2, -52], radius: 3.4, color: '#fde047', opacity: 0.34 },
  { pos: [-30.0, 13.6, -78], radius: 4.8, color: '#fb923c', opacity: 0.28 },
  { pos: [19.8, 8.6, -54], radius: 3.6, color: '#7dd3fc', opacity: 0.34 },
  { pos: [31.0, 14.2, -82], radius: 4.8, color: '#f472b6', opacity: 0.28 },
  { pos: [11.5, 4.8, -46], radius: 2.8, color: '#fef08a', opacity: 0.3 },
  { pos: [-12.0, 4.6, -46], radius: 2.8, color: '#fed7aa', opacity: 0.3 },
  { pos: [-44.0, 18.0, -96], radius: 5.5, color: '#a855f7', opacity: 0.22 },
  { pos: [46.0, 19.0, -98], radius: 5.5, color: '#fbbf24', opacity: 0.24 },
];

// Asymmetric 2D painterly cumulus clouds filling outer sky corners, mountains, and city horizon
const VECTOR_CLOUDS = [
  { pos: [-155.0, 138.0, -250], scale: [145.0, 58.0, 1], flip: false, opacity: 0.88, rot: 0.04 },
  { pos: [165.0, 146.0, -260], scale: [155.0, 62.0, 1], flip: true, opacity: 0.88, rot: -0.05 },
  { pos: [-78.0, 118.0, -210], scale: [110.0, 44.0, 1], flip: true, opacity: 0.82, rot: -0.03 },
  { pos: [74.0, 124.0, -215], scale: [118.0, 48.0, 1], flip: false, opacity: 0.84, rot: 0.04 },
  { pos: [-220.0, 86.0, -220], scale: [130.0, 52.0, 1], flip: false, opacity: 0.8, rot: 0.02 },
  { pos: [215.0, 92.0, -225], scale: [135.0, 54.0, 1], flip: true, opacity: 0.78, rot: -0.03 },
  { pos: [-28.0, 72.0, -165], scale: [86.0, 34.0, 1], flip: true, opacity: 0.72, rot: -0.04 },
  { pos: [34.0, 82.0, -175], scale: [92.0, 36.0, 1], flip: false, opacity: 0.74, rot: 0.03 },
  { pos: [-110.0, 52.0, -180], scale: [98.0, 38.0, 1], flip: false, opacity: 0.74, rot: 0.02 },
  { pos: [112.0, 56.0, -185], scale: [96.0, 38.0, 1], flip: true, opacity: 0.72, rot: -0.02 },
  { pos: [4.0, 108.0, -295], scale: [148.0, 56.0, 1], flip: false, opacity: 0.78, rot: 0.01 },
  { pos: [-18.0, 34.0, -140], scale: [72.0, 26.0, 1], flip: false, opacity: 0.56, rot: 0.01 },
  { pos: [26.0, 42.0, -145], scale: [68.0, 25.0, 1], flip: true, opacity: 0.58, rot: -0.02 },
  { pos: [-135.0, 170.0, -340], scale: [185.0, 72.0, 1], flip: true, opacity: 0.76, rot: -0.03 },
  // Left & right wing mid-sky 2D cloud clusters balancing outer viewport frame
  { pos: [-66.0, 38.0, -136], scale: [78.0, 32.0, 1], flip: false, opacity: 0.78, rot: -0.02 },
  { pos: [-104.0, 48.0, -158], scale: [96.0, 38.0, 1], flip: true, opacity: 0.82, rot: 0.03 },
  { pos: [68.0, 40.0, -138], scale: [82.0, 33.0, 1], flip: true, opacity: 0.78, rot: 0.02 },
  { pos: [108.0, 50.0, -162], scale: [98.0, 40.0, 1], flip: false, opacity: 0.84, rot: -0.03 },
  { pos: [-48.0, 24.0, -116], scale: [64.0, 25.0, 1], flip: true, opacity: 0.68, rot: 0.01 },
  { pos: [52.0, 26.0, -118], scale: [66.0, 26.0, 1], flip: false, opacity: 0.68, rot: -0.02 },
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

// 6 distinct architectural facade generators with naturally unsymmetrical theme-colored window glow
function buildArchitectureTexture({ mode, wall, rib, darkGlass, midGlass, glowPalette, seed = 1.0 }) {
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

  // Pick naturally unsymmetrical lit-suite occupancy using multi-scale FBM clusters + irregular floor bias
  const pickWindowGlow = (x, y) => {
    const cluster = fbm2(x * 0.0085 + seed * 3.7, y * 0.011 - seed * 2.3, 3);
    const floorBand = noise2(seed * 5.1, y * 0.028 + seed * 1.4);
    const suiteRun = noise2(x * 0.018 + y * 0.004 + seed, y * 0.045 - seed);
    const spark = hash2(x * 0.31 + seed, y * 0.47 - seed);
    const score = cluster * 0.46 + floorBand * 0.24 + suiteRun * 0.30;
    const isLit = score > 0.62 || (cluster > 0.56 && spark > 0.84) || spark > 0.945;
    if (!isLit) return null;
    const colorPick = Math.floor(
      (fbm2(x * 0.007 - seed, y * 0.009 + seed * 2.1, 2) * 1.35 + spark * 0.4) * glowPalette.length
    );
    const color = glowPalette[Math.abs(colorPick) % glowPalette.length];
    const alpha = 0.58 + spark * 0.42;
    return { color, alpha };
  };

  if (mode === 'ribbon') {
    for (let y = 10; y < 504; y += 32) {
      const grad = ctxA.createLinearGradient(0, y, 0, y + 14);
      grad.addColorStop(0, darkGlass);
      grad.addColorStop(0.55, midGlass);
      grad.addColorStop(1, darkGlass);
      ctxA.fillStyle = grad;
      ctxA.fillRect(0, y, 512, 14);

      for (let x = 4; x < 504; x += 32) {
        const lit = pickWindowGlow(x, y);
        if (lit) {
          ctxE.save();
          ctxE.globalAlpha = lit.alpha;
          ctxE.fillStyle = lit.color;
          ctxE.fillRect(x, y + 1, 26, 12);
          ctxE.restore();
        }
      }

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
      const r = hash2(y, 3.7 + seed);
      ctxA.fillStyle = r > 0.55 ? midGlass : darkGlass;
      ctxA.fillRect(0, y + 2, 512, 26);

      for (let x = 6; x < 504; x += 36) {
        const lit = pickWindowGlow(x, y);
        if (lit) {
          ctxE.save();
          ctxE.globalAlpha = lit.alpha;
          ctxE.fillStyle = lit.color;
          ctxE.fillRect(x, y + 4, 28, 20);
          ctxE.restore();
        }
      }
    }
    ctxA.strokeStyle = rib;
    ctxA.lineWidth = 6;
    ctxE.strokeStyle = '#000000';
    ctxE.lineWidth = 7;
    for (let offset = -512; offset <= 1024; offset += 128) {
      ctxA.beginPath();
      ctxA.moveTo(offset, 0);
      ctxA.lineTo(offset + 512, 512);
      ctxA.stroke();
      ctxA.beginPath();
      ctxA.moveTo(offset, 512);
      ctxA.lineTo(offset + 512, 0);
      ctxA.stroke();

      ctxE.beginPath();
      ctxE.moveTo(offset, 0);
      ctxE.lineTo(offset + 512, 512);
      ctxE.stroke();
      ctxE.beginPath();
      ctxE.moveTo(offset, 512);
      ctxE.lineTo(offset + 512, 0);
      ctxE.stroke();
    }
  } else {
    const stepX = mode === 'stone' ? 32 : 24;
    const stepY = mode === 'stone' ? 28 : 22;
    const winW = mode === 'stone' ? 16 : 19;
    const winH = mode === 'stone' ? 16 : 16;

    for (let y = 6; y < 504; y += stepY) {
      ctxA.fillStyle = rib;
      ctxA.fillRect(0, y - 3, 512, 3);

      // Irregular mechanical bands so floors never look mechanically symmetrical
      const floorIdx = (y / stepY) | 0;
      if (floorIdx % 9 === 3 || floorIdx % 13 === 0) {
        ctxA.fillStyle = rib;
        ctxA.fillRect(0, y, 512, winH);
        continue;
      }

      for (let x = 4; x < 504; x += stepX) {
        const r = hash2(x * 0.17 + stepX + seed, y * 0.23 + stepY);
        ctxA.fillStyle = r > 0.62 ? midGlass : darkGlass;
        ctxA.fillRect(x, y, winW, winH);

        const lit = pickWindowGlow(x, y);
        if (lit) {
          ctxE.save();
          ctxE.globalAlpha = lit.alpha;
          ctxE.fillStyle = lit.color;
          ctxE.fillRect(x, y, winW, winH);
          ctxE.restore();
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
      darkGlass: '#293548',
      midGlass: '#53627a',
      glowPalette: ['#fffbeb', '#fef3c7', '#fbbf24', '#fb923c'],
      seed: 1.3,
    }),
    ribbonLimestone: buildArchitectureTexture({
      mode: 'ribbon',
      wall: '#dcd4c6',
      rib: '#b8ae9c',
      darkGlass: '#262e3a',
      midGlass: '#475060',
      glowPalette: ['#fff7ed', '#fde68a', '#f59e0b', '#fb923c'],
      seed: 2.7,
    }),
    bronzeTower: buildArchitectureTexture({
      mode: 'curtain',
      wall: '#5c4d42',
      rib: '#8c7666',
      darkGlass: '#261e1a',
      midGlass: '#45382f',
      glowPalette: ['#fef3c7', '#fbbf24', '#fb923c', '#f97316'],
      seed: 4.1,
    }),
    diagridCharcoal: buildArchitectureTexture({
      mode: 'diagrid',
      wall: '#1e293b',
      rib: '#64748b',
      darkGlass: '#1b2330',
      midGlass: '#354254',
      glowPalette: ['#ffffff', '#fef08a', '#fbbf24', '#fb923c'],
      seed: 5.9,
    }),
    sageCurtain: buildArchitectureTexture({
      mode: 'curtain',
      wall: '#6d857e',
      rib: '#cbd5e1',
      darkGlass: '#253734',
      midGlass: '#425e57',
      glowPalette: ['#fffbeb', '#fde047', '#fb923c', '#fef3c7'],
      seed: 7.4,
    }),
    sandstoneLoft: buildArchitectureTexture({
      mode: 'stone',
      wall: '#c2a892',
      rib: '#9e846f',
      darkGlass: '#24272f',
      midGlass: '#3d424e',
      glowPalette: ['#fff7ed', '#fbbf24', '#f97316', '#fde68a'],
      seed: 9.2,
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

// Procedural architectural stone paver tiles & dressed ashlar terrace retaining walls
function createPavingTexture(variant = 'plaza') {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = variant === 'masonry' ? 256 : 512;
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;

  ctx.fillStyle = variant === 'masonry' ? '#475569' : '#64748b';
  ctx.fillRect(0, 0, w, h);

  if (variant === 'masonry') {
    const rows = 4;
    const rowH = h / rows;
    const cols = 4;
    const colW = w / cols;
    for (let r = 0; r < rows; r++) {
      const offset = r % 2 === 0 ? 0 : colW * 0.5;
      for (let c = -1; c <= cols; c++) {
        const tone = 112 + Math.round(hash2(c + r * 7, r * 3.1) * 32);
        ctx.fillStyle = `rgb(${tone}, ${tone + 4}, ${tone + 10})`;
        ctx.fillRect(c * colW + offset + 4, r * rowH + 4, colW - 8, rowH - 8);
      }
    }
  } else {
    const rows = 8;
    const rowH = h / rows;
    const cols = 4;
    const colW = w / cols;
    for (let r = 0; r < rows; r++) {
      const offset = r % 2 === 0 ? 0 : colW * 0.5;
      for (let c = -1; c <= cols; c++) {
        const n = hash2(c * 2.3 + r, r * 5.7);
        const base = n > 0.65 ? 168 : n > 0.3 ? 150 : 136;
        ctx.fillStyle = `rgb(${base + 6}, ${base + 2}, ${base - 4})`;
        ctx.fillRect(c * colW + offset + 4, r * rowH + 4, colW - 8, rowH - 8);
        ctx.fillStyle = 'rgba(255,255,255,0.16)';
        ctx.fillRect(c * colW + offset + 4, r * rowH + 4, colW - 8, 3);
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  if (variant === 'masonry') {
    tex.repeat.set(28, 2);
  } else {
    tex.repeat.set(36, 14);
  }
  return tex;
}

// Crisp visible foreground 2D stylized botanical clump + wildflower sticker cutout covering bare bottom grass corners
function createForegroundGardenCutoutTexture(variant = 0) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 384;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 512, 384);

  // Grounded soft emerald bushes & wildflowers without floating white cutout bottom border
  const paintMounds = () => {
    const blobs =
      variant === 0
        ? [
            [115, 290, 88, 68, '#15803d'],
            [248, 254, 112, 86, '#16a34a'],
            [388, 286, 94, 70, '#22c55e'],
            [185, 310, 74, 54, '#34d399'],
            [325, 312, 78, 56, '#4ade80'],
          ]
        : [
            [128, 286, 96, 72, '#047857'],
            [262, 248, 110, 88, '#10b981'],
            [396, 292, 88, 66, '#22c55e'],
            [200, 312, 80, 54, '#34d399'],
            [342, 316, 72, 52, '#86efac'],
          ];

    // Grounded contact shadow anchoring bush cleanly into hill meadow
    ctx.fillStyle = 'rgba(20, 83, 45, 0.38)';
    ctx.beginPath();
    ctx.ellipse(256, 356, 206, 22, 0, 0, Math.PI * 2);
    ctx.fill();

    blobs.forEach(([cx, cy, rx, ry, col]) => {
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.fill();
      ctx.strokeStyle = '#14532d';
      ctx.lineWidth = 3.5;
      ctx.stroke();
    });
  };

  paintMounds();

  // Stylized warm 2D blossoms + grass blades over the bushes
  const blooms =
    variant === 0
      ? [
          [165, 232, '#fde047', '#ea580c'],
          [268, 204, '#fb7185', '#fef08a'],
          [372, 246, '#ffffff', '#facc15'],
          [222, 282, '#fb923c', '#fffdf8'],
        ]
      : [
          [148, 240, '#f472b6', '#fef08a'],
          [258, 198, '#fde047', '#ea580c'],
          [358, 238, '#7dd3fc', '#1d4ed8'],
          [298, 280, '#fb7185', '#ffffff'],
        ];

  blooms.forEach(([bx, by, petalCol, coreCol]) => {
    for (let a = 0; a < 5; a++) {
      const ang = (a / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(bx + Math.cos(ang) * 14, by + Math.sin(ang) * 14, 11, 8, ang, 0, Math.PI * 2);
      ctx.fillStyle = petalCol;
      ctx.fill();
      ctx.strokeStyle = '#18181b';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(bx, by, 7, 0, Math.PI * 2);
    ctx.fillStyle = coreCol;
    ctx.fill();
    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = 2.5;
    ctx.stroke();
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Stylized 2D park tree & flowering canopy cutout grounded cleanly for hillside depth layering
function createIllustratedTreeCutoutTexture(variant = 0) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 640;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 512, 640);

  // Ground contact shadow + moss base
  ctx.fillStyle = 'rgba(20, 83, 45, 0.36)';
  ctx.beginPath();
  ctx.ellipse(256, 608, 128, 22, 0, 0, Math.PI * 2);
  ctx.fill();

  // Warm sculpted trunk & forks
  ctx.fillStyle = '#475569';
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(234, 604);
  ctx.lineTo(244, 330);
  ctx.lineTo(268, 330);
  ctx.lineTo(278, 604);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  const canopy =
    variant === 0
      ? [
          [176, 290, 92, '#16a34a'],
          [332, 296, 86, '#15803d'],
          [256, 210, 118, '#22c55e'],
          [210, 232, 74, '#4ade80'],
          [308, 240, 68, '#86efac'],
        ]
      : [
          [184, 296, 86, '#fb7185'],
          [330, 290, 92, '#f43f5e'],
          [256, 206, 114, '#fda4af'],
          [208, 230, 72, '#fecdd3'],
          [306, 236, 70, '#fde047'],
        ];

  canopy.forEach(([cx, cy, r, col]) => {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
    ctx.strokeStyle = variant === 0 ? '#14532d' : '#881337';
    ctx.lineWidth = 4;
    ctx.stroke();
  });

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
  const dropH = Math.max(4, pos[1] + 2.8);
  return (
    <group position={pos} rotation={[0, rotY, 0]}>
      {/* Deep terrace structural pier anchoring elevated skyline plateau to valley pavement */}
      <mesh position={[0, -dropH / 2, 0]} receiveShadow>
        <boxGeometry args={[width + 11.0, dropH, depth + 11.0]} />
        <meshStandardMaterial color="#475569" roughness={0.78} metalness={0.18} />
      </mesh>
      {/* Concrete sidewalk block */}
      <mesh position={[0, 0.14, 0]} receiveShadow>
        <boxGeometry args={[width + 9.0, 0.3, depth + 9.0]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.82} metalness={0.05} />
      </mesh>
      {/* Stepped granite plinth */}
      <mesh position={[0, 0.65, 0]} receiveShadow>
        <boxGeometry args={[width + 4.0, 0.72, depth + 4.0]} />
        <meshStandardMaterial color="#64748b" roughness={0.62} metalness={0.22} />
      </mesh>
      {/* Glazed street-level lobby */}
      <mesh position={[0, 2.2, 0]}>
        <boxGeometry args={[width + 1.0, 2.6, depth + 1.0]} />
        <meshPhysicalMaterial color="#334155" roughness={0.18} metalness={0.55} clearcoat={0.8} />
      </mesh>
    </group>
  );
}

function createGardenClusterTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 512, 320);

  // Subtle low stone garden curb along base
  ctx.fillStyle = '#cbd5e1';
  ctx.beginPath();
  ctx.roundRect(42, 266, 428, 28, 12);
  ctx.fill();
  ctx.fillStyle = '#94a3b8';
  ctx.beginPath();
  ctx.roundRect(42, 280, 428, 14, 7);
  ctx.fill();

  // Tall ornamental grass fronds rising behind shrubs
  ctx.lineWidth = 4;
  for (let i = 0; i < 28; i++) {
    const x = 60 + hash2(i, 0.7) * 392;
    const h = 80 + hash2(i, 1.9) * 110;
    const lean = (hash2(i, 3.1) - 0.5) * 44;
    ctx.strokeStyle = i % 2 === 0 ? '#166534' : '#22c55e';
    ctx.beginPath();
    ctx.moveTo(x, 272);
    ctx.quadraticCurveTo(x + lean * 0.4, 272 - h * 0.6, x + lean, 272 - h);
    ctx.stroke();
  }

  // Deep shadow & lush mid-tone layered bush foliage
  const bushPalette = ['#14532d', '#166534', '#15803d', '#22c55e', '#4ade80'];
  for (let i = 0; i < 38; i++) {
    const x = 58 + hash2(i, 1.3) * 396;
    const y = 132 + hash2(i, 2.9) * 136;
    const r = 28 + hash2(i, 4.7) * 42;
    ctx.fillStyle = bushPalette[i % bushPalette.length];
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Stylized warm coral, marigold, lavender, and ivory wildflower clusters
  const flowerCols = ['#fffbeb', '#fb923c', '#f43f5e', '#fde047', '#c084fc'];
  for (let i = 0; i < 42; i++) {
    const x = 68 + hash2(i, 6.1) * 376;
    const y = 104 + hash2(i, 8.3) * 144;
    const r = 6 + hash2(i, 9.7) * 7;
    ctx.fillStyle = flowerCols[i % flowerCols.length];
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.beginPath();
    ctx.arc(x - r * 0.25, y - r * 0.25, r * 0.35, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Placed across the actual visible hillside horizon (z = -112..-174) so the lower viewport grass is lush & alive
const HILLSIDE_GARDENS = [
  [-108, -158, 12.5],
  [-92, -148, 11.2],
  [-78, -164, 13.0],
  [-64, -142, 10.6],
  [-52, -156, 11.8],
  [-40, -138, 10.2],
  [-28, -162, 12.4],
  [-18, -146, 10.8],
  [-9, -158, 11.5],
  [8, -154, 11.4],
  [20, -144, 10.6],
  [32, -162, 12.2],
  [44, -140, 10.4],
  [56, -158, 12.0],
  [68, -146, 11.0],
  [82, -164, 13.2],
  [96, -150, 11.6],
  [112, -160, 12.8],
  [-86, -132, 9.6],
  [-36, -124, 9.2],
  [26, -126, 9.4],
  [76, -132, 9.8],
];

const HILLSIDE_TREES = [
  [-116, -168, 4.6],
  [-98, -162, 4.2],
  [-74, -154, 3.9],
  [-58, -168, 4.5],
  [-44, -150, 3.6],
  [-24, -168, 4.3],
  [-14, -160, 3.7],
  [14, -164, 4.1],
  [26, -152, 3.8],
  [48, -166, 4.4],
  [64, -156, 4.0],
  [88, -168, 4.6],
  [104, -160, 4.2],
  [118, -170, 4.8],
];

const HILLSIDE_PAVILIONS = [
  { x: -62, z: -152, rotY: 0.22, accent: '#fb923c' },
  { x: -16, z: -166, rotY: -0.08, accent: '#38bdf8' },
  { x: 52, z: -154, rotY: -0.24, accent: '#f472b6' },
];

const GARDEN_CLUSTERS = [
  [-6.8, -5.5, 2.2],
  [6.8, -5.5, 2.2],
  [-9.5, -10.5, 2.6],
  [9.5, -10.5, 2.6],
];

function ArchitecturalBuilding({ spec, facadePalette }) {
  const texSet = facadePalette[spec.mat] || facadePalette.ribbonLimestone;
  const roofColor = spec.roof || '#e06d53';
  const trimColor = spec.trim || '#fffbf5';
  const matProps = {
    map: texSet.map,
    emissiveMap: texSet.emissiveMap,
    color: spec.glass,
    emissive: '#fffbeb',
    emissiveIntensity: 1.95,
    roughness: 0.22,
    metalness: 0.54,
    clearcoat: 0.85,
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
    const { pos, w, h, d, rotY } = spec;
    const roofDiag = Math.sqrt(w * w + d * d) * 0.56;
    return (
      <group>
        {basePodium}
        <group position={[pos[0], pos[1] + h / 2, pos[2]]} rotation={[0, rotY, 0]}>
          {/* Main warm stucco tower shaft */}
          <mesh>
            <boxGeometry args={[w, h, d]} />
            <meshPhysicalMaterial {...matProps} />
          </mesh>
          {/* Mid & upper projecting cream plaster cornice moldings */}
          <mesh position={[0, h * 0.16, 0]}>
            <boxGeometry args={[w * 1.07, 1.8, d * 1.07]} />
            <meshStandardMaterial color={trimColor} roughness={0.65} />
          </mesh>
          <mesh position={[0, h / 2 + 0.8, 0]}>
            <boxGeometry args={[w * 1.12, 2.2, d * 1.12]} />
            <meshStandardMaterial color={trimColor} roughness={0.6} />
          </mesh>
          {/* Molded pitched clay-tile pyramid hip roof */}
          <mesh position={[0, h / 2 + 7.2, 0]} rotation={[0, Math.PI / 4, 0]}>
            <coneGeometry args={[roofDiag, 11.2, 4]} />
            <meshStandardMaterial color={roofColor} roughness={0.58} metalness={0.05} />
          </mesh>
          {/* Sunlit cupola lantern crown */}
          <mesh position={[0, h / 2 + 13.0, 0]}>
            <sphereGeometry args={[1.4, 16, 12]} />
            <meshStandardMaterial color="#fff7ed" emissive="#fbbf24" emissiveIntensity={0.85} roughness={0.3} />
          </mesh>
        </group>
      </group>
    );
  }

  if (spec.type === 'taperedSpire') {
    const { pos, w, h, rotY } = spec;
    return (
      <group>
        {basePodium}
        <group position={[pos[0], pos[1], pos[2]]} rotation={[0, rotY, 0]}>
          {/* Chamfered octagonal lower & upper masonry drums with protruding cornice belts */}
          <mesh position={[0, h * 0.27, 0]}>
            <cylinderGeometry args={[w * 0.62, w * 0.68, h * 0.54, 8]} />
            <meshPhysicalMaterial {...matProps} />
          </mesh>
          <mesh position={[0, h * 0.54, 0]}>
            <cylinderGeometry args={[w * 0.68, w * 0.68, 2.2, 8]} />
            <meshStandardMaterial color={trimColor} roughness={0.6} />
          </mesh>
          <mesh position={[0, h * 0.69, 0]}>
            <cylinderGeometry args={[w * 0.48, w * 0.54, h * 0.28, 8]} />
            <meshPhysicalMaterial {...matProps} />
          </mesh>
          <mesh position={[0, h * 0.83, 0]}>
            <cylinderGeometry args={[w * 0.54, w * 0.54, 1.8, 8]} />
            <meshStandardMaterial color={trimColor} roughness={0.6} />
          </mesh>
          {/* Warm clay dome cupola + tall sculptural finial */}
          <mesh position={[0, h * 0.84 + 2.6, 0]}>
            <sphereGeometry args={[w * 0.42, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color={roofColor} roughness={0.5} />
          </mesh>
          <mesh position={[0, h * 0.84 + 9.2, 0]}>
            <cylinderGeometry args={[0.14, 0.52, 9.0, 12]} />
            <meshStandardMaterial color="#fbbf24" emissive="#fde68a" emissiveIntensity={0.78} metalness={0.35} roughness={0.28} />
          </mesh>
        </group>
      </group>
    );
  }

  if (spec.type === 'twinBridge') {
    const { pos, w, h, rotY } = spec;
    return (
      <group>
        {basePodium}
        <group position={[pos[0], pos[1] + h / 2, pos[2]]} rotation={[0, rotY, 0]}>
          {[-w * 0.78, w * 0.78].map((ox, i) => {
            const subH = i === 0 ? h : h * 0.9;
            return (
              <group key={i} position={[ox, i === 0 ? 0 : -h * 0.05, 0]}>
                <mesh>
                  <boxGeometry args={[w, subH, w]} />
                  <meshPhysicalMaterial {...matProps} />
                </mesh>
                <mesh position={[0, subH / 2 + 0.8, 0]}>
                  <boxGeometry args={[w * 1.14, 1.8, w * 1.14]} />
                  <meshStandardMaterial color={trimColor} roughness={0.6} />
                </mesh>
                <mesh position={[0, subH / 2 + 5.6, 0]} rotation={[0, Math.PI / 4, 0]}>
                  <coneGeometry args={[w * 0.8, 8.2, 4]} />
                  <meshStandardMaterial color={roofColor} roughness={0.55} />
                </mesh>
              </group>
            );
          })}
          {/* Terraced skybridge arcade */}
          <mesh position={[0, h * 0.14, 0]}>
            <boxGeometry args={[w * 1.55, 3.2, w * 0.72]} />
            <meshStandardMaterial color={trimColor} roughness={0.55} />
          </mesh>
        </group>
      </group>
    );
  }

  if (spec.type === 'curvedRotunda') {
    const { pos, r, h } = spec;
    return (
      <group>
        {basePodium}
        <group position={[pos[0], pos[1] + h / 2, pos[2]]}>
          <mesh>
            <cylinderGeometry args={[r, r * 1.07, h, 36]} />
            <meshPhysicalMaterial {...matProps} />
          </mesh>
          {/* Soft protruding circular terrace balconies */}
          {[-0.1, 0.25, 0.49].map((ratio, idx) => (
            <mesh key={idx} position={[0, h * ratio, 0]}>
              <cylinderGeometry args={[r * 1.12, r * 1.1, 1.6, 36]} />
              <meshStandardMaterial color={trimColor} roughness={0.58} />
            </mesh>
          ))}
          {/* Warm terracotta clay dome with glowing crown lantern */}
          <mesh position={[0, h / 2 + 1.2, 0]}>
            <sphereGeometry args={[r * 0.96, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color={roofColor} roughness={0.5} />
          </mesh>
          <mesh position={[0, h / 2 + r * 0.98 + 1.4, 0]}>
            <sphereGeometry args={[1.6, 16, 12]} />
            <meshStandardMaterial color="#fffbeb" emissive="#fbbf24" emissiveIntensity={0.85} />
          </mesh>
        </group>
      </group>
    );
  }

  if (spec.type === 'cantileverBox') {
    const { pos, w, h, rotY } = spec;
    return (
      <group>
        {basePodium}
        <group position={[pos[0], pos[1], pos[2]]} rotation={[0, rotY, 0]}>
          <mesh position={[0, h * 0.3, 0]}>
            <boxGeometry args={[w, h * 0.6, w * 0.94]} />
            <meshPhysicalMaterial {...matProps} />
          </mesh>
          <mesh position={[0, h * 0.6, 0]}>
            <boxGeometry args={[w * 1.08, 1.8, w * 1.02]} />
            <meshStandardMaterial color={trimColor} roughness={0.6} />
          </mesh>
          <mesh position={[0, h * 0.74, 0]}>
            <boxGeometry args={[w * 0.78, h * 0.26, w * 0.74]} />
            <meshPhysicalMaterial {...matProps} />
          </mesh>
          <mesh position={[0, h * 0.87, 0]}>
            <boxGeometry args={[w * 0.84, 1.4, w * 0.8]} />
            <meshStandardMaterial color={trimColor} roughness={0.58} />
          </mesh>
          <mesh position={[0, h * 0.87 + 4.4, 0]} rotation={[0, Math.PI / 4, 0]}>
            <coneGeometry args={[w * 0.6, 7.6, 4]} />
            <meshStandardMaterial color={roofColor} roughness={0.56} />
          </mesh>
        </group>
      </group>
    );
  }

  // hexPrism — polished hexagonal bell-tower villa with stepped hip roof
  const { pos, r, h } = spec;
  return (
    <group>
      {basePodium}
      <group position={[pos[0], pos[1] + h / 2, pos[2]]}>
        <mesh>
          <cylinderGeometry args={[r * 0.94, r * 1.02, h, 8]} />
          <meshPhysicalMaterial {...matProps} />
        </mesh>
        <mesh position={[0, h / 2 + 0.8, 0]}>
          <cylinderGeometry args={[r * 1.06, r * 1.06, 1.8, 8]} />
          <meshStandardMaterial color={trimColor} roughness={0.58} />
        </mesh>
        <mesh position={[0, h / 2 + 6.4, 0]}>
          <coneGeometry args={[r * 1.08, 9.8, 8]} />
          <meshStandardMaterial color={roofColor} roughness={0.55} />
        </mesh>
      </group>
    </group>
  );
}

export function CitySkyline({ motionEnabled = true }) {
  const bokehGroupRef = useRef(null);
  const cloudsRef = useRef(null);
  const shuttlesRef = useRef(null);
  const crossCarsRef = useRef(null);
  const ferrisRef = useRef(null);
  const birdsRef = useRef(null);

  const terrainGeo = useMemo(() => createTerrainGeometry(), []);
  const leafTex = useMemo(() => createLeafClusterTexture(), []);
  const pavingTex = useMemo(() => createPavingTexture('plaza'), []);
  const masonryTex = useMemo(() => createPavingTexture('masonry'), []);
  const foreShrubLeftTex = useMemo(() => createForegroundGardenCutoutTexture(0), []);
  const foreShrubRightTex = useMemo(() => createForegroundGardenCutoutTexture(1), []);
  const greenTree2DTex = useMemo(() => createIllustratedTreeCutoutTexture(0), []);
  const blossomTree2DTex = useMemo(() => createIllustratedTreeCutoutTexture(1), []);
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
        const curZ = lane.zStart + dir * dist;
        shuttle.position.z = curZ;
        shuttle.position.y = Math.max(0.25, sampleTerrainHeight(lane.x, curZ) + 2.86);
      });
    }
    if (crossCarsRef.current) {
      crossCarsRef.current.children.forEach((car, idx) => {
        const lane = CROSS_CARS[idx];
        if (!lane) return;
        const span = Math.abs(lane.xEnd - lane.xStart);
        const dir = lane.xEnd > lane.xStart ? 1 : -1;
        const dist = (t * lane.speed + lane.offset) % span;
        car.position.x = lane.xStart + dir * dist;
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

      {/* Botanical leaf-card trees in valley + lush ridge grove along visible green hillside */}
      {TREES.map(([tx, tz, s], idx) => (
        <RealisticTree
          key={`tree-${idx}`}
          position={[tx, sampleTerrainHeight(tx, tz), tz]}
          scale={s}
          leafTex={leafTex}
        />
      ))}
      {HILLSIDE_TREES.map(([tx, tz, s], idx) => (
        <RealisticTree
          key={`hill-tree-${idx}`}
          position={[tx, sampleTerrainHeight(tx, tz) - 0.4, tz]}
          scale={s}
          leafTex={leafTex}
        />
      ))}

      {/* Asymmetric landscaped 2D botanical bushes & park trees tucked cleanly along paved park borders */}
      {[
        { x: -34, z: -116, scale: [15.5, 11.6], tex: foreShrubLeftTex, rotZ: 0.03 },
        { x: -56, z: -140, scale: [18.5, 13.8], tex: foreShrubRightTex, rotZ: -0.02 },
        { x: -78, z: -158, scale: [22.0, 16.5], tex: foreShrubLeftTex, rotZ: 0.03 },
        { x: 35, z: -122, scale: [15.5, 11.6], tex: foreShrubRightTex, rotZ: -0.03 },
        { x: 58, z: -144, scale: [19.5, 14.6], tex: foreShrubLeftTex, rotZ: 0.02 },
        { x: 76, z: -162, scale: [22.0, 16.5], tex: foreShrubRightTex, rotZ: -0.02 },
        // Taller 2D stylized trees framing outer left & right city wings
        { x: -28, z: -128, scale: [14.5, 18.2], tex: greenTree2DTex, rotZ: -0.02 },
        { x: -48, z: -148, scale: [18.0, 22.5], tex: blossomTree2DTex, rotZ: 0.03 },
        { x: -68, z: -164, scale: [21.5, 27.0], tex: greenTree2DTex, rotZ: -0.02 },
        { x: 28, z: -130, scale: [15.0, 18.8], tex: blossomTree2DTex, rotZ: 0.02 },
        { x: 64, z: -152, scale: [20.0, 25.0], tex: greenTree2DTex, rotZ: -0.03 },
        { x: 82, z: -168, scale: [22.0, 27.5], tex: blossomTree2DTex, rotZ: 0.02 },
      ].map((prop, idx) => {
        const groundY = sampleTerrainHeight(prop.x, prop.z) + prop.scale[1] * 0.36;
        return (
          <mesh key={`fg-prop-${idx}`} position={[prop.x, groundY, prop.z]} rotation={[0, 0, prop.rotZ]} renderOrder={2}>
            <planeGeometry args={prop.scale} />
            <meshBasicMaterial map={prop.tex} transparent alphaTest={0.08} depthWrite={false} />
          </mesh>
        );
      })}

      {/* Sculpted hillside park terrace arches & stone viewing steps */}
      {HILLSIDE_PAVILIONS.map((pav, idx) => {
        const py = sampleTerrainHeight(pav.x, pav.z);
        return (
          <group key={`pavilion-${idx}`} position={[pav.x, py - 0.6, pav.z]} rotation={[0, pav.rotY, 0]}>
            <mesh position={[0, 0.5, 0]} receiveShadow>
              <boxGeometry args={[12.5, 1.4, 5.2]} />
              <meshStandardMaterial color="#e2e8f0" roughness={0.78} />
            </mesh>
            <mesh position={[-4.8, 3.4, 0]}>
              <cylinderGeometry args={[0.38, 0.44, 5.2, 14]} />
              <meshStandardMaterial color="#f8fafc" roughness={0.42} />
            </mesh>
            <mesh position={[4.8, 3.4, 0]}>
              <cylinderGeometry args={[0.38, 0.44, 5.2, 14]} />
              <meshStandardMaterial color="#f8fafc" roughness={0.42} />
            </mesh>
            <mesh position={[0, 6.1, 0]}>
              <boxGeometry args={[11.6, 0.72, 3.2]} />
              <meshStandardMaterial color="#ffffff" roughness={0.32} />
            </mesh>
            <mesh position={[0, 5.65, 0]}>
              <boxGeometry args={[8.8, 0.22, 1.2]} />
              <meshStandardMaterial color={pav.accent} emissive={pav.accent} emissiveIntensity={1.2} />
            </mesh>
          </group>
        );
      })}

      {/* Clean lower roadside framing without rough pixelated shrub confetti */}

      {/* Grounded urban avenue road grid, paved stone terraces, sidewalks & moving traffic */}
      <group position={[0, -2.56, 0]}>
        {/* Lower foreground limestone esplanade & stepped masonry retaining wall covering raw green foreground */}
        <mesh position={[0, 10.6, -122]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[340, 28]} />
          <meshStandardMaterial map={pavingTex} roughness={0.78} metalness={0.05} />
        </mesh>
        <mesh position={[0, 7.6, -108.2]} receiveShadow>
          <boxGeometry args={[340, 6.2, 1.4]} />
          <meshStandardMaterial map={masonryTex} roughness={0.82} />
        </mesh>
        <mesh position={[0, 10.8, -108.1]} receiveShadow>
          <boxGeometry args={[342, 0.55, 1.8]} />
          <meshStandardMaterial color="#f1f5f9" roughness={0.68} />
        </mesh>

        {/* Continuous paved stone terrace plaza under all skyscrapers & townhouses */}
        <mesh position={[0, 23.82, -248]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[560, 198]} />
          <meshStandardMaterial map={pavingTex} roughness={0.76} metalness={0.06} />
        </mesh>
        {/* Dressed ashlar masonry retaining terrace wall cleanly supporting the upper city district */}
        <mesh position={[0, 19.45, -155.8]} receiveShadow>
          <boxGeometry args={[420, 9.0, 2.2]} />
          <meshStandardMaterial map={masonryTex} roughness={0.82} />
        </mesh>
        <mesh position={[0, 24.05, -155.4]} receiveShadow>
          <boxGeometry args={[422, 0.7, 2.8]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.66} />
        </mesh>
        {/* Wide stepped pedestrian sidewalk aprons framing left/center/right tower clusters */}
        <mesh position={[0, 23.92, -214]} receiveShadow>
          <boxGeometry args={[410, 0.28, 36]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.74} />
        </mesh>
        <mesh position={[0, 23.92, -264]} receiveShadow>
          <boxGeometry args={[460, 0.28, 42]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.76} />
        </mesh>

        {/* Main north-south boulevard */}
        <mesh position={[0, 0.03, -150]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[10.4, 340]} />
          <meshStandardMaterial map={roadTexture} roughness={0.52} metalness={0.12} />
        </mesh>
        {/* Raised concrete curbs flanking the main avenue */}
        <mesh position={[-5.45, 0.04, -150]} receiveShadow>
          <boxGeometry args={[0.6, 0.14, 340]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.75} />
        </mesh>
        <mesh position={[5.45, 0.04, -150]} receiveShadow>
          <boxGeometry args={[0.6, 0.14, 340]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.75} />
        </mesh>

        {/* Urban cross boulevards cleanly seated on the raised city terrace (y = +23.85) */}
        {[-195, -238, -282].map((cz) => (
          <group key={cz} position={[0, 23.85, 0]}>
            <mesh position={[0, 0.02, cz]} rotation={[-Math.PI / 2, 0, Math.PI / 2]} receiveShadow>
              <planeGeometry args={[9.2, 540]} />
              <meshStandardMaterial map={roadTexture} roughness={0.52} metalness={0.12} />
            </mesh>
            <mesh position={[0, 0.03, cz - 4.9]} receiveShadow>
              <boxGeometry args={[540, 0.12, 0.6]} />
              <meshStandardMaterial color="#cbd5e1" roughness={0.75} />
            </mesh>
            <mesh position={[0, 0.03, cz + 4.9]} receiveShadow>
              <boxGeometry args={[540, 0.12, 0.6]} />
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

        {/* Visible Hillside Scenic Promenade Paved Deck, Sidewalk, Seawall & 2-Lane Road */}
        <group position={[0, 15.28, 0]}>
          {/* Continuous paved stone promenade sidewalk bed under and beside the scenic road */}
          <mesh position={[0, -0.02, -138.5]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[360, 32]} />
            <meshStandardMaterial map={pavingTex} roughness={0.74} metalness={0.05} />
          </mesh>
          {/* Dressed stone promenade retaining wall cleanly below road curb so lanes & traffic read sharply */}
          <mesh position={[0, -2.85, -124.5]} receiveShadow>
            <boxGeometry args={[360, 5.5, 1.4]} />
            <meshStandardMaterial map={masonryTex} roughness={0.82} />
          </mesh>
          <mesh position={[0, -0.02, -124.4]} receiveShadow>
            <boxGeometry args={[362, 0.36, 1.8]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.72} />
          </mesh>
          {/* Warm street bollards framing promenade walk */}
          {[-96, -72, -48, -24, 0, 24, 48, 72, 96].map((bx) => (
            <group key={`bol-${bx}`} position={[bx, 0.45, -128.4]}>
              <mesh>
                <cylinderGeometry args={[0.26, 0.32, 1.2, 10]} />
                <meshStandardMaterial color="#334155" roughness={0.5} />
              </mesh>
              <mesh position={[0, 0.68, 0]}>
                <sphereGeometry args={[0.3, 10, 8]} />
                <meshStandardMaterial color="#fef08a" emissive="#facc15" emissiveIntensity={1.2} />
              </mesh>
            </group>
          ))}
          <mesh position={[0, 0.08, -137.6]} rotation={[-Math.PI / 2, 0, Math.PI / 2]} receiveShadow>
            <planeGeometry args={[12.4, 340]} />
            <meshStandardMaterial map={roadTexture} roughness={0.48} metalness={0.14} />
          </mesh>
          <mesh position={[0, 0.12, -144.1]} receiveShadow>
            <boxGeometry args={[340, 0.24, 0.8]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.72} />
          </mesh>
          <mesh position={[0, 0.12, -131.1]} receiveShadow>
            <boxGeometry args={[340, 0.24, 0.8]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.72} />
          </mesh>
          <mesh position={[0, 0.15, -131.1]}>
            <boxGeometry args={[340, 0.12, 0.2]} />
            <meshStandardMaterial color="#38bdf8" emissive="#0ea5e9" emissiveIntensity={0.85} />
          </mesh>
        </group>

        <group ref={crossCarsRef} position={[0, 15.88, 0]}>
          {CROSS_CARS.map((lane, idx) => (
            <group
              key={`cc-${idx}`}
              position={[lane.xStart, 0, lane.z]}
              rotation={[0, lane.xEnd > lane.xStart ? Math.PI / 2 : -Math.PI / 2, 0]}
              scale={1.85}
            >
              <mesh>
                <boxGeometry args={[0.85, 0.34, 1.75]} />
                <meshPhysicalMaterial color={lane.color} roughness={0.2} metalness={0.45} clearcoat={0.8} />
              </mesh>
              <mesh position={[0, 0.25, -0.06]}>
                <boxGeometry args={[0.68, 0.24, 0.96]} />
                <meshPhysicalMaterial color="#1e293b" roughness={0.1} metalness={0.7} clearcoat={1} />
              </mesh>
              {[-0.4, 0.4].map((wx) =>
                [-0.52, 0.52].map((wz) => (
                  <mesh key={`${wx}-${wz}`} position={[wx, -0.15, wz]} rotation={[0, 0, Math.PI / 2]}>
                    <cylinderGeometry args={[0.14, 0.14, 0.09, 12]} />
                    <meshStandardMaterial color="#0f172a" roughness={0.85} />
                  </mesh>
                ))
              )}
              <mesh position={[0, 0.02, 0.9]}>
                <boxGeometry args={[0.64, 0.11, 0.05]} />
                <meshStandardMaterial color="#fef08a" emissive="#fde047" emissiveIntensity={1.6} />
              </mesh>
              <mesh position={[0, 0.02, -0.9]}>
                <boxGeometry args={[0.64, 0.11, 0.05]} />
                <meshStandardMaterial color="#ef4444" emissive="#f43f5e" emissiveIntensity={1.4} />
              </mesh>
            </group>
          ))}
        </group>

        <group ref={shuttlesRef}>
          {SHUTTLE_LANES.map((lane, idx) => (
            <group key={idx} position={[lane.x, 0.25, lane.zStart]} scale={1.45}>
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

      {/* Pushed-back panoramic skyline + mid-rise infill blocks closing lower horizon gaps */}
      {INFILL_BLOCKS.map((spec, idx) => (
        <ArchitecturalBuilding key={`infill-${idx}`} spec={spec} facadePalette={facadePalette} />
      ))}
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

      {/* Elevated Hilltop Limestone Plaza & Raised Ferris Wheel grounded cleanly onto the terrain */}
      <group position={[40.0, 29.8, -134]} scale={2.35}>
        {/* Grounded terraced plinth pier extending cleanly down into hill ground */}
        <mesh position={[0, -9.2, 0]} receiveShadow>
          <cylinderGeometry args={[4.4, 5.2, 3.6, 24]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.76} />
        </mesh>
        <mesh position={[0, -7.35, 0]}>
          <cylinderGeometry args={[4.6, 4.6, 0.35, 24]} />
          <meshStandardMaterial color="#38bdf8" emissive="#0284c7" emissiveIntensity={0.45} />
        </mesh>
        <mesh position={[-2.4, -3.7, -0.6]} rotation={[0, 0, -0.26]}>
          <cylinderGeometry args={[0.16, 0.28, 8.6, 12]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.75} roughness={0.25} />
        </mesh>
        <mesh position={[2.4, -3.7, -0.6]} rotation={[0, 0, 0.26]}>
          <cylinderGeometry args={[0.16, 0.28, 8.6, 12]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.75} roughness={0.25} />
        </mesh>
        <mesh position={[-2.4, -3.7, 0.6]} rotation={[0, 0, -0.26]}>
          <cylinderGeometry args={[0.16, 0.28, 8.6, 12]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.75} roughness={0.25} />
        </mesh>
        <mesh position={[2.4, -3.7, 0.6]} rotation={[0, 0, 0.26]}>
          <cylinderGeometry args={[0.16, 0.28, 8.6, 12]} />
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
