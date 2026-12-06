import { useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import {
  createArrowTexture,
  createCvBadgeTexture,
  createOvalCrestTexture,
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

// Builds a flush chevron face geometry with normalized 0..1 planar UVs matching the molded arrow silhouette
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

// Builds a flush rounded-corner face geometry with exact normalized 0..1 planar UVs
// so sign graphics follow the molded RoundedBox corner curve with zero protruding square corners
function createRoundedFaceGeometry(width, height, radius) {
  const hw = width / 2;
  const hh = height / 2;
  const r = Math.min(radius, hw, hh);
  const shape = new THREE.Shape();
  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  shape.lineTo(hw, hh - r);
  shape.quadraticCurveTo(hw, hh, hw - r, hh);
  shape.lineTo(-hw + r, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  shape.lineTo(-hw, -hh + r);
  shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);

  const geo = new THREE.ShapeGeometry(shape, 20);
  const pos = geo.attributes.position;
  const uvs = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    uvs[i * 2] = (pos.getX(i) + hw) / width;
    uvs[i * 2 + 1] = (pos.getY(i) + hh) / height;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  return geo;
}

// Builds a thick beveled architectural sun-hood visor arching cleanly over each circular signal lens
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

  // Deep optical reflector housing base
  const rad = ctx.createRadialGradient(128, 128, 12, 128, 128, 128);
  rad.addColorStop(0, glowHex);
  rad.addColorStop(0.52, colorHex);
  rad.addColorStop(1, '#111318');
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, 256, 256);

  // Precision micro-LED diode matrix grid (industrial traffic optic)
  const step = 16;
  for (let y = 16; y < 244; y += step) {
    for (let x = 16; x < 244; x += step) {
      const dx = x - 128;
      const dy = y - 128;
      const dist = Math.hypot(dx, dy);
      if (dist > 110) continue;

      let inSymbol = false;
      if (symbol === 'stop') {
        // Crisp horizontal stop bar inside optical matrix
        inSymbol = Math.abs(dy) < 16 && Math.abs(dx) < 62;
      } else if (symbol === 'ring') {
        // Crisp hollow ready ring inside optical matrix
        inSymbol = dist > 38 && dist < 58;
      } else if (symbol === 'go') {
        // Crisp right-pointing directional arrow inside optical matrix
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

  // Subtle machined optical ring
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
        <meshStandardMaterial color={color} roughness={0.28} metalness={0.2} />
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

// Closed dual-rail horizontal iron bracket connecting pole clamp rings cleanly to each sign's side edge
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
        <meshStandardMaterial color="#1e293b" metalness={0.85} roughness={0.35} />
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
        bg: '#dfaef0',
        fg: '#1e1b2e',
        label: 'ITS · COMP ENG',
        align: 'center',
        direction: 'left',
      }),
      arrowMid: createArrowTexture({
        bg: '#2b86ff',
        fg: '#ffffff',
        label: 'AIoT & SOFTWARE',
        align: 'left',
        direction: 'right',
      }),
      arrowLow: createArrowTexture({
        bg: '#f8fbff',
        fg: '#0f172a',
        label: 'VISUAL & MOTION',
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
    };
  }, []);

  const geometries = useMemo(() => {
    const extrudeOpts = {
      depth: 0.08,
      bevelEnabled: true,
      bevelThickness: 0.032,
      bevelSize: 0.03,
      bevelSegments: 12,
      curveSegments: 32,
    };
    const arrowRight = new THREE.ExtrudeGeometry(createArrowShape(2.05, 0.44, 0.32, 1), extrudeOpts);
    const arrowLeft = new THREE.ExtrudeGeometry(createArrowShape(2.05, 0.44, 0.32, -1), extrudeOpts);
    const arrowRightFace = createArrowFaceGeometry(2.05, 0.44, 0.32, 1);
    const arrowLeftFace = createArrowFaceGeometry(2.05, 0.44, 0.32, -1);
    const streetFace = createRoundedFaceGeometry(2.12, 0.68, 0.055);
    const routeFace = createRoundedFaceGeometry(1.96, 1.04, 0.08);
    const cvFace = createRoundedFaceGeometry(1.52, 0.88, 0.14);
    const signalHood = createSignalHoodGeometry(0.222, 0.258, 0.17);
    return {
      arrowRight,
      arrowLeft,
      arrowRightFace,
      arrowLeftFace,
      streetFace,
      routeFace,
      cvFace,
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
      {/* Main iridescent pearlescent brushed chrome pole */}
      <mesh position={[0, 3.0, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.14, 0.195, 9.4, 48]} />
        <meshPhysicalMaterial
          color="#e2e8f0"
          metalness={0.92}
          roughness={0.14}
          clearcoat={0.7}
          iridescence={1.0}
          iridescenceIOR={1.45}
          iridescenceThicknessMinimum={180}
          iridescenceThicknessMaximum={520}
          bumpMap={metalBump}
          bumpScale={0.006}
        />
      </mesh>

      {/* Stepped architectural pole collars & cast-iron base */}
      <mesh position={[0, -1.45, 0]}>
        <cylinderGeometry args={[0.26, 0.34, 0.9, 36]} />
        <meshStandardMaterial color="#475569" metalness={0.82} roughness={0.35} />
      </mesh>
      {[7.45, 5.95, 4.18, 2.25].map((y, idx) => (
        <mesh key={idx} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[poleRadiusAt(y) + 0.012, 0.018, 16, 48]} />
          <meshStandardMaterial color="#64748b" metalness={0.9} roughness={0.22} />
        </mesh>
      ))}

      {/* Pole top cap & sculpted starburst finial with tilted orbital ring */}
      <mesh position={[0, 7.72, 0]}>
        <cylinderGeometry args={[0.19, 0.15, 0.14, 36]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.9} roughness={0.2} />
      </mesh>
      <group position={[0, 8.1, 0]}>
        <mesh rotation={[0, 0.4, 0]}>
          <octahedronGeometry args={[0.26, 0]} />
          <meshStandardMaterial
            color="#ffe07d"
            emissive="#ffca4b"
            emissiveIntensity={0.65}
            roughness={0.18}
            metalness={0.3}
          />
        </mesh>
        <mesh rotation={[1.15, 0.35, -0.35]}>
          <torusGeometry args={[0.42, 0.025, 14, 48]} />
          <meshStandardMaterial
            color="#ffffff"
            emissive="#7dd3fc"
            emissiveIntensity={0.55}
            metalness={0.6}
            roughness={0.2}
          />
        </mesh>
      </group>

      {/* Precision taper-matched anodized color bands on the pole */}
      <TaperedPoleBand y={5.05} height={0.12} color="#38bdf8" />
      <TaperedPoleBand y={4.06} height={0.12} color="#f472b6" />
      <TaperedPoleBand y={2.26} height={0.12} color="#fde047" />

      {/* TOP DIRECTIONAL ARROWS — sculpted satin ceramic chevrons with flush transparent embossed lettering */}
      <group position={[0, 7.18, 0]} rotation={[0, 0.28, 0.04]} onClick={handleClick(1)}>
        <mesh>
          <cylinderGeometry args={[0.175, 0.175, 0.22, 32]} />
          <meshPhysicalMaterial color="#94a3b8" metalness={0.9} roughness={0.18} iridescence={0.8} />
        </mesh>
        <group position={[-0.14, 0, -0.04]}>
          <mesh geometry={geometries.arrowLeft} castShadow>
            <meshPhysicalMaterial
              color="#c4b5fd"
              roughness={0.34}
              metalness={0.12}
              clearcoat={0.55}
              iridescence={0.45}
            />
          </mesh>
          <mesh geometry={geometries.arrowLeftFace} position={[0, 0, 0.114]}>
            <meshPhysicalMaterial
              map={textures.arrowTop.map}
              bumpMap={textures.arrowTop.bumpMap}
              bumpScale={0.025}
              transparent
              alphaTest={0.05}
              roughness={0.28}
              clearcoat={0.5}
              polygonOffset
              polygonOffsetFactor={-1}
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
            <meshPhysicalMaterial
              color="#fb923c"
              roughness={0.36}
              metalness={0.08}
              clearcoat={0.45}
            />
          </mesh>
          <mesh geometry={geometries.arrowRightFace} position={[0, 0, 0.114]}>
            <meshPhysicalMaterial
              map={textures.arrowMid.map}
              bumpMap={textures.arrowMid.bumpMap}
              bumpScale={0.025}
              transparent
              alphaTest={0.05}
              roughness={0.28}
              clearcoat={0.5}
              polygonOffset
              polygonOffsetFactor={-1}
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
            <meshPhysicalMaterial
              color="#f8fafc"
              roughness={0.18}
              metalness={0.15}
              clearcoat={0.85}
              iridescence={0.95}
              iridescenceIOR={1.45}
            />
          </mesh>
          <mesh geometry={geometries.arrowRightFace} position={[0, 0, 0.114]}>
            <meshPhysicalMaterial
              map={textures.arrowLow.map}
              bumpMap={textures.arrowLow.bumpMap}
              bumpScale={0.025}
              transparent
              alphaTest={0.05}
              roughness={0.26}
              clearcoat={0.55}
              polygonOffset
              polygonOffsetFactor={-1}
            />
          </mesh>
        </group>
      </group>

      {/* STOP 1: ROUNDED ENAMEL STREET SIGN on LEFT side */}
      <group position={[0, 5.42, 0]} rotation={[0, 0.32, 0.04]} onClick={handleClick(1)}>
        <SideIronBracket side={-1} reach={0.42} />
        <group position={[-1.53, 0, 0]}>
          <RoundedBox args={[2.22, 0.78, 0.12]} radius={0.08} smoothness={12} castShadow receiveShadow>
            <meshPhysicalMaterial color="#1e293b" roughness={0.22} metalness={0.55} clearcoat={0.85} iridescence={0.45} />
          </RoundedBox>
          <mesh position={[0, 0, 0.062]} geometry={geometries.streetFace}>
            <meshPhysicalMaterial map={textures.street} roughness={0.24} clearcoat={0.75} envMapIntensity={0.85} />
          </mesh>
        </group>
      </group>

      {/* STOP 2: YELLOW ROUTE-MAP BOARD on RIGHT side (flush with bracket reach 0.44) */}
      <group position={[0, 4.56, 0]} rotation={[0, -0.35, -0.03]} onClick={handleClick(2)}>
        <SideIronBracket side={1} reach={0.44} />
        <group position={[1.48, 0, 0]}>
          <RoundedBox args={[2.08, 1.14, 0.12]} radius={0.11} smoothness={12} castShadow receiveShadow>
            <meshPhysicalMaterial color="#f5e68e" roughness={0.26} metalness={0.14} clearcoat={0.75} />
          </RoundedBox>
          <mesh position={[0, 0, 0.062]} geometry={geometries.routeFace}>
            <meshPhysicalMaterial map={textures.route} roughness={0.28} clearcoat={0.65} envMapIntensity={0.8} />
          </mesh>
          <mesh position={[0.9, 0.45, 0.066]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.028, 0.028, 0.02, 16]} />
            <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.25} />
          </mesh>
        </group>
      </group>

      {/* STOP 3: BEVELED INDIGO OVAL CREST on LEFT side (flush with bracket reach 0.42) */}
      <group position={[0, 3.6, 0]} rotation={[0, 0.42, 0.04]} onClick={handleClick(3)}>
        <SideIronBracket side={-1} reach={0.42} />
        <group position={[-1.46, 0, 0]}>
          <mesh scale={[1.34, 0.82, 1]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.74, 0.74, 0.12, 64]} />
            <meshPhysicalMaterial color="#18213a" roughness={0.2} metalness={0.35} clearcoat={0.85} />
          </mesh>
          <mesh scale={[1.34, 0.82, 1]} position={[0, 0, 0.045]}>
            <torusGeometry args={[0.74, 0.035, 24, 64]} />
            <meshPhysicalMaterial color="#e2e8f0" metalness={0.9} roughness={0.14} iridescence={0.85} />
          </mesh>
          <mesh position={[0, 0, 0.062]} scale={[1.3, 0.78, 1]}>
            <circleGeometry args={[0.71, 64]} />
            <meshPhysicalMaterial map={textures.crest} roughness={0.22} clearcoat={0.75} envMapIntensity={0.9} />
          </mesh>
        </group>
      </group>

      {/* STOP 4: ANODIZED SLATE CREDENTIAL PLAQUE on RIGHT side (flush with bracket reach 0.40) */}
      <group position={[0, 2.84, 0]} rotation={[0, -0.28, -0.02]} onClick={handleClick(4)}>
        <SideIronBracket side={1} reach={0.4} />
        <group position={[1.28, 0, 0]}>
          <RoundedBox args={[1.68, 1.02, 0.14]} radius={0.14} smoothness={12} castShadow receiveShadow>
            <meshPhysicalMaterial
              color="#334155"
              roughness={0.24}
              metalness={0.68}
              clearcoat={0.75}
              iridescence={0.5}
            />
          </RoundedBox>
          <mesh position={[0, 0, 0.072]} geometry={geometries.cvFace}>
            <meshPhysicalMaterial map={textures.cv} roughness={0.24} clearcoat={0.7} envMapIntensity={0.85} />
          </mesh>
        </group>
      </group>

      {/* STOP 5: INDUSTRIAL CERAMIC & ANODIZED 3-OPTIC TRANSIT SIGNAL on RIGHT side */}
      <group position={[0, 1.66, 0]} rotation={[0, -0.22, -0.02]} onClick={handleClick(5)}>
        <SideIronBracket side={1} reach={0.4} />
        <group position={[1.55, 0, 0.06]}>
          {/* Outer tactile matte warm-stone ceramic shell matching studio hardware art direction */}
          <RoundedBox args={[2.32, 0.94, 0.44]} radius={0.14} smoothness={10} castShadow receiveShadow>
            <meshPhysicalMaterial
              color="#eae7e1"
              roughness={0.34}
              metalness={0.08}
              clearcoat={0.42}
            />
          </RoundedBox>

          {/* Subtle anodized coral-orange accent rib along top & bottom industrial seam */}
          <RoundedBox args={[2.14, 0.97, 0.12]} radius={0.06} smoothness={6} position={[0, 0, -0.06]}>
            <meshPhysicalMaterial color="#fb923c" roughness={0.32} metalness={0.18} clearcoat={0.4} />
          </RoundedBox>

          {/* Top machined heat-sink louver vents */}
          {[-0.68, 0, 0.68].map((vx) => (
            <mesh key={`vent-${vx}`} position={[vx, 0.475, 0.04]}>
              <boxGeometry args={[0.38, 0.028, 0.16]} />
              <meshStandardMaterial color="#334155" metalness={0.78} roughness={0.34} />
            </mesh>
          ))}

          {/* Recessed dark graphite optical faceplate */}
          <RoundedBox args={[2.12, 0.74, 0.08]} radius={0.1} smoothness={8} position={[0, 0, 0.2]}>
            <meshPhysicalMaterial
              color="#1b1f29"
              roughness={0.42}
              metalness={0.45}
              clearcoat={0.25}
            />
          </RoundedBox>

          {/* Machined vertical bay dividers between the 3 optics */}
          {[-0.34, 0.34].map((dx) => (
            <mesh key={`div-${dx}`} position={[dx, 0, 0.245]}>
              <boxGeometry args={[0.026, 0.56, 0.035]} />
              <meshStandardMaterial color="#475569" metalness={0.85} roughness={0.26} />
            </mesh>
          ))}

          {/* 4 corner brushed-steel hex socket screws */}
          {[-0.99, 0.99].map((sx) =>
            [-0.3, 0.3].map((sy) => (
              <mesh key={`screw-${sx}-${sy}`} position={[sx, sy, 0.246]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.024, 0.024, 0.024, 6]} />
                <meshStandardMaterial color="#cbd5e1" metalness={0.92} roughness={0.2} />
              </mesh>
            ))
          )}

          {/* Side stainless maintenance latch */}
          <mesh position={[1.175, 0, 0.02]}>
            <boxGeometry args={[0.04, 0.26, 0.14]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.88} roughness={0.24} />
          </mesh>

          {[
            { key: 'red', x: -0.68, tex: textures.redLens, hex: '#f43f5e' },
            { key: 'yellow', x: 0.0, tex: textures.yellowLens, hex: '#fb923c' },
            { key: 'green', x: 0.68, tex: textures.greenLens, hex: '#10b981' },
          ].map((lamp) => {
            const isOn = activeLight === lamp.key;
            return (
              <group key={lamp.key} position={[lamp.x, 0, 0.244]}>
                {/* Precision machined chrome retaining bezel collar */}
                <mesh position={[0, 0, 0.008]}>
                  <torusGeometry args={[0.232, 0.022, 16, 48]} />
                  <meshPhysicalMaterial
                    color="#d8dee9"
                    metalness={0.9}
                    roughness={0.16}
                    iridescence={0.65}
                  />
                </mesh>

                {/* Thick beveled 3D architectural sun-hood visor arching cleanly over the top */}
                <mesh geometry={geometries.signalHood} position={[0, 0, 0.005]} castShadow>
                  <meshPhysicalMaterial
                    color="#252a36"
                    roughness={0.34}
                    metalness={0.58}
                    clearcoat={0.35}
                  />
                </mesh>

                {/* Micro-LED matrix directional optical lens */}
                <mesh position={[0, 0, 0.006]}>
                  <circleGeometry args={[0.218, 48]} />
                  <meshStandardMaterial
                    map={lamp.tex}
                    color={isOn ? '#ffffff' : '#1e2430'}
                    emissive={lamp.hex}
                    emissiveMap={lamp.tex}
                    emissiveIntensity={isOn ? 2.1 : 0.05}
                    roughness={0.22}
                  />
                </mesh>

                {/* Subtle recessed Fresnel glass lens cover */}
                <mesh position={[0, 0, 0.012]} scale={[1, 1, 0.18]}>
                  <sphereGeometry args={[0.218, 32, 18, 0, Math.PI * 2, 0, Math.PI / 2]} />
                  <meshPhysicalMaterial
                    color="#ffffff"
                    transparent
                    opacity={isOn ? 0.22 : 0.14}
                    roughness={0.06}
                    clearcoat={1}
                  />
                </mesh>

                {isOn && <pointLight position={[0, 0, 0.36]} color={lamp.hex} intensity={1.9} distance={3.2} />}
              </group>
            );
          })}
        </group>
      </group>
    </group>
  );
}
