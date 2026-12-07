import { useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import {
  createArrowTexture,
  createCvBadgeTexture,
  createOvalCrestTexture,
  createPoleStickerTexture,
  createRouteBoardTexture,
  createStreetSignTexture,
} from './signTextures.js';

function createBrushedMetalMaps() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 900; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 512;
    const len = 20 + Math.random() * 90;
    const v = 100 + Math.floor(Math.random() * 65);
    ctx.strokeStyle = `rgb(${v},${v},${v})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y + len);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 6);
  return tex;
}

function createArrowShape(length, height, pointLen, dir = 1) {
  const shape = new THREE.Shape();
  const halfH = height / 2;
  if (dir >= 0) {
    shape.moveTo(0, -halfH);
    shape.lineTo(length - pointLen, -halfH);
    shape.lineTo(length, 0);
    shape.lineTo(length - pointLen, halfH);
    shape.lineTo(0, halfH);
  } else {
    shape.moveTo(0, halfH);
    shape.lineTo(-(length - pointLen), halfH);
    shape.lineTo(-length, 0);
    shape.lineTo(-(length - pointLen), -halfH);
    shape.lineTo(0, -halfH);
  }
  shape.closePath();
  return shape;
}

function createArrowFaceGeometry(length, height, pointLen, dir = 1) {
  const shape = createArrowShape(length, height, pointLen, dir);
  const geo = new THREE.ShapeGeometry(shape, 1);
  const pos = geo.attributes.position;
  const uvs = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    uvs[i * 2] = dir >= 0 ? x / length : (x + length) / length;
    uvs[i * 2 + 1] = (y + height / 2) / height;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  return geo;
}

// 1. Original Rounded Pill Capsule Silhouette (About Me)
function createCapsuleShape(w, h) {
  const hw = w / 2;
  const r = h / 2;
  const s = new THREE.Shape();
  s.absarc(-hw + r, 0, r, Math.PI / 2, (Math.PI * 3) / 2, false);
  s.lineTo(hw - r, -r);
  s.absarc(hw - r, 0, r, -Math.PI / 2, Math.PI / 2, false);
  s.lineTo(-hw + r, r);
  s.closePath();
  return s;
}

function createNormalizedFace(shape, w, h, segs = 28) {
  const geo = new THREE.ShapeGeometry(shape, segs);
  const pos = geo.attributes.position;
  const uvs = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    uvs[i * 2] = (pos.getX(i) + w / 2) / w;
    uvs[i * 2 + 1] = (pos.getY(i) + h / 2) / h;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  return geo;
}

// 2. Original Arched Cathedral Transit Shield (Projects)
function createArchShieldShape(w, h) {
  const hw = w / 2;
  const hh = h / 2;
  const r = 0.14;
  const archY = -hh + h * 0.44;
  const s = new THREE.Shape();
  s.moveTo(-hw + r, -hh);
  s.lineTo(hw - r, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + r);
  s.lineTo(hw, archY);
  s.absellipse(0, archY, hw, hh - archY, 0, Math.PI, false, 0);
  s.lineTo(-hw, -hh + r);
  s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  return s;
}

// 3. Original Faceted Hex-Diamond Medallion Ring (Design & Motion)
function createHexCrestShape(rx, ry) {
  const s = new THREE.Shape();
  s.moveTo(0, ry);
  s.lineTo(rx * 0.72, ry * 0.56);
  s.lineTo(rx, 0);
  s.lineTo(rx * 0.72, -ry * 0.56);
  s.lineTo(0, -ry);
  s.lineTo(-rx * 0.72, -ry * 0.56);
  s.lineTo(-rx, 0);
  s.lineTo(-rx * 0.72, ry * 0.56);
  s.closePath();
  return s;
}

// 4. Original Asymmetric Folder-Tab Steel Plaque (Experience & CV)
function createFolderTabShape(w, h) {
  const hw = w / 2;
  const hh = h / 2;
  const r = 0.14;
  const s = new THREE.Shape();
  s.moveTo(-hw + r, -hh);
  s.lineTo(hw - r, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + r);
  s.lineTo(hw, hh * 0.56);
  s.lineTo(hw * 0.08, hh * 0.56);
  s.lineTo(-hw * 0.12, hh);
  s.lineTo(-hw + r, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - r);
  s.lineTo(-hw, -hh + r);
  s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  return s;
}

function createSignalHoodGeometry(innerR = 0.225, outerR = 0.258, depth = 0.17) {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, outerR, -0.18, Math.PI + 0.18, false);
  shape.absarc(0, 0, innerR, Math.PI + 0.18, -0.18, true);
  shape.closePath();
  return new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.009,
    bevelSegments: 6,
    curveSegments: 36,
  });
}

function createSignalLensTexture(colorHex, glowHex, symbol = 'dot') {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  const rad = ctx.createRadialGradient(128, 128, 12, 128, 128, 128);
  rad.addColorStop(0, glowHex);
  rad.addColorStop(0.52, colorHex);
  rad.addColorStop(1, '#111318');
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, 256, 256);

  const step = 16;
  for (let y = 16; y < 244; y += step) {
    for (let x = 16; x < 244; x += step) {
      const dx = x - 128;
      const dy = y - 128;
      const dist = Math.hypot(dx, dy);
      if (dist > 110) continue;

      let inSymbol = false;
      if (symbol === 'stop') {
        inSymbol = Math.abs(dy) < 16 && Math.abs(dx) < 62;
      } else if (symbol === 'ring') {
        inSymbol = dist > 38 && dist < 58;
      } else if (symbol === 'go') {
        const shaft = Math.abs(dy) < 13 && dx > -58 && dx < 46;
        const head = dx >= 4 && dx < 64 && Math.abs(dy) < (64 - dx) * 0.92;
        inSymbol = shaft || head;
      }

      ctx.fillStyle = inSymbol ? '#ffffff' : 'rgba(255, 255, 255, 0.24)';
      ctx.beginPath();
      ctx.arc(x, y, inSymbol ? 5.2 : 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.32)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(128, 128, 114, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function poleRadiusAt(y) {
  return 0.14 + ((7.7 - y) / 9.4) * (0.195 - 0.14);
}

function TaperedPoleBand({ y, height = 0.14, color }) {
  const rTop = poleRadiusAt(y + height / 2) + 0.008;
  const rBot = poleRadiusAt(y - height / 2) + 0.008;
  return (
    <group position={[0, y, 0]}>
      <mesh>
        <cylinderGeometry args={[rTop, rBot, height, 48]} />
        <meshStandardMaterial color={color} roughness={0.28} metalness={0.22} />
      </mesh>
      <mesh position={[0, height / 2, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[rTop, 0.006, 12, 48]} />
        <meshStandardMaterial color="#334155" metalness={0.85} roughness={0.25} />
      </mesh>
      <mesh position={[0, -height / 2, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[rBot, 0.006, 12, 48]} />
        <meshStandardMaterial color="#334155" metalness={0.85} roughness={0.25} />
      </mesh>
    </group>
  );
}

function SideIronBracket({ side = 1, reach = 0.42 }) {
  const endX = side * reach;
  return (
    <group>
      <mesh position={[0, 0.09, 0]}>
        <cylinderGeometry args={[0.185, 0.185, 0.065, 28]} />
        <meshStandardMaterial color="#334155" metalness={0.85} roughness={0.34} />
      </mesh>
      <mesh position={[0, -0.09, 0]}>
        <cylinderGeometry args={[0.185, 0.185, 0.065, 28]} />
        <meshStandardMaterial color="#334155" metalness={0.85} roughness={0.34} />
      </mesh>
      <mesh position={[0, 0.09, 0.19]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.024, 0.024, 0.04, 6]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.92} roughness={0.2} />
      </mesh>
      <mesh position={[0, -0.09, 0.19]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.024, 0.024, 0.04, 6]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.92} roughness={0.2} />
      </mesh>
      <mesh position={[endX / 2, 0.09, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.036, 0.036, reach, 16]} />
        <meshStandardMaterial color="#475569" metalness={0.88} roughness={0.32} />
      </mesh>
      <mesh position={[endX / 2, -0.09, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.036, 0.036, reach, 16]} />
        <meshStandardMaterial color="#334155" metalness={0.86} roughness={0.34} />
      </mesh>
      <mesh position={[endX, 0, 0]}>
        <boxGeometry args={[0.08, 0.28, 0.14]} />
        <meshStandardMaterial color="#18181b" metalness={0.85} roughness={0.35} />
      </mesh>
    </group>
  );
}

export function SignpostRig({ motionEnabled = true, onSelectStop }) {
  const groupRef = useRef(null);
  const [activeLight, setActiveLight] = useState('green');
  const activeLightRef = useRef('green');

  const metalBump = useMemo(() => createBrushedMetalMaps(), []);

  const textures = useMemo(() => {
    return {
      arrowTop: createArrowTexture({
        fg: '#1e1b2e',
        label: 'ABOUT ME',
        align: 'center',
        direction: 'left',
      }),
      arrowMid: createArrowTexture({
        fg: '#ffffff',
        label: 'PROJECTS',
        align: 'left',
        direction: 'right',
      }),
      arrowLow: createArrowTexture({
        fg: '#18181b',
        label: 'DESIGN & MOTION',
        align: 'left',
        direction: 'right',
      }),
      street: createStreetSignTexture(),
      route: createRouteBoardTexture(),
      crest: createOvalCrestTexture(),
      cv: createCvBadgeTexture(),
      redLens: createSignalLensTexture('#e11d48', '#fb7185', 'stop'),
      yellowLens: createSignalLensTexture('#ea580c', '#fbbf24', 'ring'),
      greenLens: createSignalLensTexture('#059669', '#34d399', 'go'),
      poleHeart: createPoleStickerTexture('heart'),
      poleSmiley: createPoleStickerTexture('smiley'),
      poleStar: createPoleStickerTexture('star'),
    };
  }, []);

  const geometries = useMemo(() => {
    const extrudeArrow = {
      depth: 0.08,
      bevelEnabled: true,
      bevelThickness: 0.032,
      bevelSize: 0.03,
      bevelSegments: 12,
      curveSegments: 32,
    };
    const extrudePlate = {
      depth: 0.09,
      bevelEnabled: true,
      bevelThickness: 0.028,
      bevelSize: 0.028,
      bevelSegments: 12,
      curveSegments: 32,
    };

    const arrowRight = new THREE.ExtrudeGeometry(createArrowShape(2.05, 0.44, 0.32, 1), extrudeArrow);
    const arrowLeft = new THREE.ExtrudeGeometry(createArrowShape(2.05, 0.44, 0.32, -1), extrudeArrow);
    const arrowRightFace = createArrowFaceGeometry(2.05, 0.44, 0.32, 1);
    const arrowLeftFace = createArrowFaceGeometry(2.05, 0.44, 0.32, -1);

    // 4 original custom extruded signage silhouettes
    const capsulePlate = new THREE.ExtrudeGeometry(createCapsuleShape(2.26, 0.84), extrudePlate);
    const capsuleFace = createNormalizedFace(createCapsuleShape(2.2, 0.78), 2.2, 0.78);

    const archPlate = new THREE.ExtrudeGeometry(createArchShieldShape(1.98, 1.32), extrudePlate);
    const archFace = createNormalizedFace(createArchShieldShape(1.92, 1.26), 1.92, 1.26);

    const hexPlate = new THREE.ExtrudeGeometry(createHexCrestShape(1.06, 0.72), extrudePlate);
    const hexFace = createNormalizedFace(createHexCrestShape(0.98, 0.65), 1.96, 1.3, 4);

    const folderPlate = new THREE.ExtrudeGeometry(createFolderTabShape(1.74, 1.08), extrudePlate);
    const folderFace = createNormalizedFace(createFolderTabShape(1.68, 1.02), 1.68, 1.02);

    const signalHood = createSignalHoodGeometry(0.222, 0.258, 0.17);
    return {
      arrowRight,
      arrowLeft,
      arrowRightFace,
      arrowLeftFace,
      capsulePlate,
      capsuleFace,
      archPlate,
      archFace,
      hexPlate,
      hexFace,
      folderPlate,
      folderFace,
      signalHood,
    };
  }, []);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (groupRef.current) {
      groupRef.current.rotation.z = motionEnabled ? Math.sin(t * 0.55) * 0.005 : 0;
    }

    const cycle = t % 8.5;
    const nextLight = cycle < 3.5 ? 'green' : cycle < 5.0 ? 'yellow' : 'red';
    if (nextLight !== activeLightRef.current) {
      activeLightRef.current = nextLight;
      setActiveLight(nextLight);
    }
  });

  const handleClick = (stopIndex) => (e) => {
    e.stopPropagation();
    if (onSelectStop) onSelectStop(stopIndex);
  };

  return (
    <group ref={groupRef} name="signpost-rig" position={[0, 0, 0]}>
      {/* Main satin brushed chrome pole (Octane daylight studio shader) */}
      <mesh position={[0, 3.0, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.14, 0.195, 9.4, 48]} />
        <meshPhysicalMaterial
          color="#ded6c5"
          metalness={0.72}
          roughness={0.28}
          clearcoat={0.45}
          clearcoatRoughness={0.18}
          envMapIntensity={0.85}
          bumpMap={metalBump}
          bumpScale={0.005}
        />
      </mesh>

      {/* Pole top cap & warm sculpted crown finial */}
      <mesh position={[0, 7.72, 0]}>
        <cylinderGeometry args={[0.19, 0.15, 0.14, 36]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.9} roughness={0.2} />
      </mesh>
      <group position={[0, 8.1, 0]}>
        <mesh rotation={[0, 0.4, 0]}>
          <octahedronGeometry args={[0.26, 0]} />
          <meshStandardMaterial
            color="#fde047"
            emissive="#fb923c"
            emissiveIntensity={0.62}
            roughness={0.18}
            metalness={0.3}
          />
        </mesh>
        <mesh rotation={[1.15, 0.35, -0.35]}>
          <torusGeometry args={[0.42, 0.025, 14, 48]} />
          <meshStandardMaterial
            color="#ffffff"
            emissive="#7dd3fc"
            emissiveIntensity={0.5}
            metalness={0.6}
            roughness={0.2}
          />
        </mesh>
      </group>

      <TaperedPoleBand y={5.02} height={0.12} color="#c6a76b" />
      <TaperedPoleBand y={4.06} height={0.12} color="#b87963" />
      <TaperedPoleBand y={2.28} height={0.12} color="#d3b75e" />

      {/* Street-bombed vinyl sticker decals hugging the chrome pole barrel */}
      <mesh position={[0, 5.82, 0.165]} rotation={[0, 0.12, -0.14]}>
        <planeGeometry args={[0.28, 0.28]} />
        <meshStandardMaterial map={textures.poleHeart} transparent alphaTest={0.08} roughness={0.25} />
      </mesh>
      <mesh position={[-0.08, 3.24, 0.175]} rotation={[0, -0.35, 0.18]}>
        <planeGeometry args={[0.26, 0.26]} />
        <meshStandardMaterial map={textures.poleSmiley} transparent alphaTest={0.08} roughness={0.25} />
      </mesh>
      <mesh position={[0.09, 1.15, 0.185]} rotation={[0, 0.42, -0.1]}>
        <planeGeometry args={[0.28, 0.28]} />
        <meshStandardMaterial map={textures.poleStar} transparent alphaTest={0.08} roughness={0.25} />
      </mesh>

      {/* TOP DIRECTIONAL ARROWS — clean section labels only */}
      <group position={[0, 7.18, 0]} rotation={[0, 0.28, 0.04]} onClick={handleClick(1)}>
        <mesh>
          <cylinderGeometry args={[0.175, 0.175, 0.22, 32]} />
          <meshPhysicalMaterial color="#94a3b8" metalness={0.9} roughness={0.18} iridescence={0.8} />
        </mesh>
        <group position={[-0.14, 0, -0.04]}>
          <mesh geometry={geometries.arrowLeft} castShadow>
            <meshPhysicalMaterial color="#c4b5fd" roughness={0.3} metalness={0.12} clearcoat={0.55} iridescence={0.45} />
          </mesh>
          <mesh geometry={geometries.arrowLeftFace} position={[0, 0, 0.118]}>
            <meshPhysicalMaterial
              map={textures.arrowTop.map}
              bumpMap={textures.arrowTop.bumpMap}
              bumpScale={0.024}
              transparent
              alphaTest={0.05}
              roughness={0.46}
              clearcoat={0.22}
              polygonOffset
              polygonOffsetFactor={-2}
            />
          </mesh>
        </group>
      </group>

      <group position={[0, 6.62, 0]} rotation={[0, -0.22, 0.03]} onClick={handleClick(2)}>
        <mesh>
          <cylinderGeometry args={[0.175, 0.175, 0.22, 32]} />
          <meshPhysicalMaterial color="#94a3b8" metalness={0.9} roughness={0.18} iridescence={0.8} />
        </mesh>
        <group position={[0.14, 0, -0.04]}>
          <mesh geometry={geometries.arrowRight} castShadow>
            <meshPhysicalMaterial color="#fb923c" roughness={0.32} metalness={0.08} clearcoat={0.5} />
          </mesh>
          <mesh geometry={geometries.arrowRightFace} position={[0, 0, 0.118]}>
            <meshPhysicalMaterial
              map={textures.arrowMid.map}
              bumpMap={textures.arrowMid.bumpMap}
              bumpScale={0.024}
              transparent
              alphaTest={0.05}
              roughness={0.46}
              clearcoat={0.22}
              polygonOffset
              polygonOffsetFactor={-2}
            />
          </mesh>
        </group>
      </group>

      <group position={[0, 6.06, 0]} rotation={[0, -0.42, -0.03]} onClick={handleClick(3)}>
        <mesh>
          <cylinderGeometry args={[0.175, 0.175, 0.22, 32]} />
          <meshPhysicalMaterial color="#94a3b8" metalness={0.9} roughness={0.18} iridescence={0.8} />
        </mesh>
        <group position={[0.14, 0, -0.04]}>
          <mesh geometry={geometries.arrowRight} castShadow>
            <meshPhysicalMaterial color="#d8e3ec" roughness={0.42} metalness={0.14} clearcoat={0.3} iridescence={0.6} iridescenceIOR={1.45} />
          </mesh>
          <mesh geometry={geometries.arrowRightFace} position={[0, 0, 0.118]}>
            <meshPhysicalMaterial
              map={textures.arrowLow.map}
              bumpMap={textures.arrowLow.bumpMap}
              bumpScale={0.024}
              transparent
              alphaTest={0.05}
              roughness={0.48}
              clearcoat={0.24}
              polygonOffset
              polygonOffsetFactor={-2}
            />
          </mesh>
        </group>
      </group>

      {/* STOP 1 (LEFT): ORIGINAL ROUNDED PILL-CAPSULE PLATE + SIDE HARDWARE ANTENNA */}
      <group position={[0, 5.4, 0]} rotation={[0, 0.32, 0.04]} onClick={handleClick(1)}>
        <SideIronBracket side={-1} reach={0.42} />
        <group position={[-1.55, 0, -0.045]}>
          {/* Top-left subtle machined aluminum finial pin */}
          <mesh position={[-0.78, 0.57, 0.045]}>
            <cylinderGeometry args={[0.022, 0.022, 0.28, 12]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.85} roughness={0.22} />
          </mesh>
          <mesh position={[-0.78, 0.72, 0.045]}>
            <sphereGeometry args={[0.055, 16, 12]} />
            <meshStandardMaterial color="#fb923c" roughness={0.28} metalness={0.2} />
          </mesh>

          <mesh geometry={geometries.capsulePlate} castShadow receiveShadow>
            <meshPhysicalMaterial
              color="#c8d0dc"
              roughness={0.24}
              metalness={0.84}
              clearcoat={0.5}
              clearcoatRoughness={0.16}
              bumpMap={metalBump}
              bumpScale={0.006}
            />
          </mesh>
          <mesh geometry={geometries.capsuleFace} position={[0, 0, 0.125]}>
            <meshPhysicalMaterial
              map={textures.street.map}
              bumpMap={textures.street.bumpMap}
              bumpScale={0.048}
              roughnessMap={textures.street.roughnessMap}
              metalness={0.28}
              roughness={0.56}
              clearcoat={0.2}
              envMapIntensity={0.68}
              polygonOffset
              polygonOffsetFactor={-2}
            />
          </mesh>
        </group>
      </group>

      {/* STOP 2 (RIGHT): ARCHED CATHEDRAL TRANSIT SHIELD — PROJECTS */}
      <group position={[0, 4.75, 0]} rotation={[0, -0.35, -0.03]} onClick={handleClick(2)}>
        <SideIronBracket side={1} reach={0.44} />
        <group position={[1.44, 0, -0.045]}>
          <mesh geometry={geometries.archPlate} castShadow receiveShadow>
            <meshPhysicalMaterial
              color="#c8d0dc"
              roughness={0.24}
              metalness={0.84}
              clearcoat={0.5}
              clearcoatRoughness={0.16}
              bumpMap={metalBump}
              bumpScale={0.006}
            />
          </mesh>
          <mesh geometry={geometries.archFace} position={[0, 0, 0.125]}>
            <meshPhysicalMaterial
              map={textures.route.map}
              bumpMap={textures.route.bumpMap}
              bumpScale={0.05}
              roughnessMap={textures.route.roughnessMap}
              metalness={0.34}
              roughness={0.5}
              clearcoat={0.24}
              envMapIntensity={0.75}
              polygonOffset
              polygonOffsetFactor={-2}
            />
          </mesh>
          {[[-0.76, -0.52], [0.76, -0.52]].map(([rx, ry], idx) => (
            <mesh key={idx} position={[rx, ry, 0.122]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.024, 0.024, 0.02, 16]} />
              <meshStandardMaterial color="#18181b" metalness={0.85} roughness={0.22} />
            </mesh>
          ))}
        </group>
      </group>

      {/* STOP 3 (LEFT): FACETED DIAMOND-OCTAGON CREST — DESIGN & MOTION */}
      <group position={[0, 3.92, 0]} rotation={[0, 0.42, 0.04]} onClick={handleClick(3)}>
        <SideIronBracket side={-1} reach={0.42} />
        <group position={[-1.46, 0, -0.045]}>
          <mesh geometry={geometries.hexPlate} castShadow receiveShadow>
            <meshPhysicalMaterial
              color="#c8d0dc"
              roughness={0.24}
              metalness={0.84}
              clearcoat={0.5}
              clearcoatRoughness={0.16}
              bumpMap={metalBump}
              bumpScale={0.006}
            />
          </mesh>
          <mesh geometry={geometries.hexFace} position={[0, 0, 0.125]}>
            <meshPhysicalMaterial
              map={textures.crest.map}
              bumpMap={textures.crest.bumpMap}
              bumpScale={0.048}
              roughnessMap={textures.crest.roughnessMap}
              metalness={0.38}
              roughness={0.42}
              clearcoat={0.35}
              envMapIntensity={0.82}
              polygonOffset
              polygonOffsetFactor={-2}
            />
          </mesh>
        </group>
      </group>

      {/* STOP 4 (RIGHT): ASYMMETRIC FOLDER-TAB ANODIZED PLAQUE — EXPERIENCE & CV */}
      <group position={[0, 3.15, 0]} rotation={[0, -0.28, -0.02]} onClick={handleClick(4)}>
        <SideIronBracket side={1} reach={0.4} />
        <group position={[1.28, 0, -0.045]}>
          <mesh geometry={geometries.folderPlate} castShadow receiveShadow>
            <meshPhysicalMaterial
              color="#c8d0dc"
              roughness={0.24}
              metalness={0.84}
              clearcoat={0.5}
              clearcoatRoughness={0.16}
              bumpMap={metalBump}
              bumpScale={0.006}
            />
          </mesh>
          <mesh geometry={geometries.folderFace} position={[0, 0, 0.125]}>
            <meshPhysicalMaterial
              map={textures.cv.map}
              bumpMap={textures.cv.bumpMap}
              bumpScale={0.05}
              roughnessMap={textures.cv.roughnessMap}
              metalness={0.28}
              roughness={0.56}
              clearcoat={0.2}
              envMapIntensity={0.68}
              polygonOffset
              polygonOffsetFactor={-2}
            />
          </mesh>
        </group>
      </group>

      {/* STOP 5 (RIGHT): MATTE BLACK OUTER HOUSING 3-OPTIC TRANSIT SIGNAL */}
      <group position={[0, 2.02, 0]} rotation={[0, -0.22, -0.02]} onClick={handleClick(5)}>
        <SideIronBracket side={1} reach={0.4} />
        <group position={[1.55, 0, 0.06]}>
          {/* Outermost housing matte black */}
          <RoundedBox args={[2.32, 0.94, 0.44]} radius={0.14} smoothness={10} castShadow receiveShadow>
            <meshPhysicalMaterial color="#14161b" roughness={0.34} metalness={0.42} clearcoat={0.38} />
          </RoundedBox>
          <RoundedBox args={[2.16, 0.96, 0.1]} radius={0.05} smoothness={6} position={[0, 0, -0.06]}>
            <meshPhysicalMaterial color="#27272a" roughness={0.4} metalness={0.5} />
          </RoundedBox>

          {[-0.68, 0, 0.68].map((vx) => (
            <mesh key={`vent-${vx}`} position={[vx, 0.475, 0.04]}>
              <boxGeometry args={[0.38, 0.028, 0.16]} />
              <meshStandardMaterial color="#09090b" metalness={0.65} roughness={0.4} />
            </mesh>
          ))}

          <RoundedBox args={[2.12, 0.74, 0.08]} radius={0.1} smoothness={8} position={[0, 0, 0.2]}>
            <meshPhysicalMaterial color="#18181b" roughness={0.44} metalness={0.45} />
          </RoundedBox>

          {[-0.34, 0.34].map((dx) => (
            <mesh key={`div-${dx}`} position={[dx, 0, 0.245]}>
              <boxGeometry args={[0.026, 0.56, 0.035]} />
              <meshStandardMaterial color="#27272a" metalness={0.8} roughness={0.3} />
            </mesh>
          ))}

          {[-0.99, 0.99].map((sx) =>
            [-0.3, 0.3].map((sy) => (
              <mesh key={`screw-${sx}-${sy}`} position={[sx, sy, 0.246]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.024, 0.024, 0.024, 6]} />
                <meshStandardMaterial color="#52525b" metalness={0.85} roughness={0.28} />
              </mesh>
            ))
          )}

          {[
            { key: 'red', x: -0.68, tex: textures.redLens, hex: '#f43f5e' },
            { key: 'yellow', x: 0.0, tex: textures.yellowLens, hex: '#fb923c' },
            { key: 'green', x: 0.68, tex: textures.greenLens, hex: '#10b981' },
          ].map((lamp) => {
            const isOn = activeLight === lamp.key;
            return (
              <group key={lamp.key} position={[lamp.x, 0, 0.244]}>
                <mesh position={[0, 0, 0.008]}>
                  <torusGeometry args={[0.232, 0.022, 16, 48]} />
                  <meshStandardMaterial color="#18181b" metalness={0.55} roughness={0.32} />
                </mesh>

                <mesh geometry={geometries.signalHood} position={[0, 0, 0.005]} castShadow>
                  <meshPhysicalMaterial color="#111317" roughness={0.38} metalness={0.42} />
                </mesh>

                <mesh position={[0, 0, 0.006]}>
                  <circleGeometry args={[0.218, 48]} />
                  <meshStandardMaterial
                    map={lamp.tex}
                    color={isOn ? '#ffffff' : '#18181b'}
                    emissive={lamp.hex}
                    emissiveMap={lamp.tex}
                    emissiveIntensity={isOn ? 2.4 : 0.04}
                    roughness={0.2}
                  />
                </mesh>

                <mesh position={[0, 0, 0.012]} scale={[1, 1, 0.18]}>
                  <sphereGeometry args={[0.218, 32, 18, 0, Math.PI * 2, 0, Math.PI / 2]} />
                  <meshPhysicalMaterial
                    color="#ffffff"
                    transparent
                    opacity={isOn ? 0.24 : 0.12}
                    roughness={0.05}
                    clearcoat={1}
                  />
                </mesh>

                {isOn && <pointLight position={[0, 0, 0.36]} color={lamp.hex} intensity={2.2} distance={3.2} />}
              </group>
            );
          })}
        </group>
      </group>
    </group>
  );
}
