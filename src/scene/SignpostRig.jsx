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

function createArrowShape(length, height, pointLen) {
  const shape = new THREE.Shape();
  const halfH = height / 2;
  shape.moveTo(0, -halfH);
  shape.lineTo(length - pointLen, -halfH);
  shape.lineTo(length, 0);
  shape.lineTo(length - pointLen, halfH);
  shape.lineTo(0, halfH);
  shape.closePath();
  return shape;
}

function createNotchedPlaqueShape(w, h, notch) {
  const hw = w / 2;
  const hh = h / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-hw + notch, -hh);
  shape.lineTo(hw - notch, -hh);
  shape.lineTo(hw, -hh + notch);
  shape.lineTo(hw, hh - notch);
  shape.lineTo(hw - notch, hh);
  shape.lineTo(-hw + notch, hh);
  shape.lineTo(-hw, hh - notch);
  shape.lineTo(-hw, -hh + notch);
  shape.closePath();
  return shape;
}

function createOctagonBadgeShape(w, h, cut) {
  const hw = w / 2;
  const hh = h / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-hw + cut, -hh);
  shape.lineTo(hw - cut, -hh);
  shape.lineTo(hw, -hh + cut);
  shape.lineTo(hw, hh - cut);
  shape.lineTo(hw - cut, hh);
  shape.lineTo(-hw + cut, hh);
  shape.lineTo(-hw, hh - cut);
  shape.lineTo(-hw, -hh + cut);
  shape.closePath();
  return shape;
}

function createSignalLensIconTexture(colorHex, glowHex, symbol) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const rad = ctx.createRadialGradient(128, 128, 12, 128, 128, 128);
  rad.addColorStop(0, '#ffffff');
  rad.addColorStop(0.28, glowHex);
  rad.addColorStop(1, colorHex);
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, 256, 256);

  // Fresnel rings
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 3;
  for (let r = 36; r < 120; r += 22) {
    ctx.beginPath();
    ctx.arc(128, 128, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (symbol) {
    ctx.fillStyle = 'rgba(15,23,42,0.72)';
    ctx.font = '800 34px "Space Grotesk", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(symbol, 128, 130);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function IronConnectionBar({ y, reach = 0.72, zOffset = 0, brace = true }) {
  return (
    <group position={[0, y, 0]}>
      {/* Twin cast-iron pole clamp rings */}
      <mesh position={[0, 0.07, 0]}>
        <cylinderGeometry args={[0.185, 0.185, 0.07, 24]} />
        <meshStandardMaterial color="#334155" metalness={0.85} roughness={0.34} />
      </mesh>
      <mesh position={[0, -0.07, 0]}>
        <cylinderGeometry args={[0.185, 0.185, 0.07, 24]} />
        <meshStandardMaterial color="#334155" metalness={0.85} roughness={0.34} />
      </mesh>
      {/* Front flange bolts */}
      <mesh position={[0, 0.07, 0.19]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.025, 0.025, 0.05, 6]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.92} roughness={0.2} />
      </mesh>
      <mesh position={[0, -0.07, 0.19]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.025, 0.025, 0.05, 6]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.92} roughness={0.2} />
      </mesh>

      {/* Main radial horizontal iron bar connecting pole to sign */}
      <mesh position={[0, 0.04, reach / 2 + zOffset]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.042, 0.042, reach, 16]} />
        <meshStandardMaterial color="#475569" metalness={0.88} roughness={0.32} />
      </mesh>

      {/* Diagonal lower iron brace strut */}
      {brace && (
        <mesh position={[0, -0.15, reach * 0.44 + zOffset]} rotation={[Math.PI / 2 + 0.55, 0, 0]} castShadow>
          <cylinderGeometry args={[0.028, 0.028, reach * 0.9, 12]} />
          <meshStandardMaterial color="#334155" metalness={0.86} roughness={0.35} />
        </mesh>
      )}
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
      }),
      arrowMid: createArrowTexture({
        bg: '#2b86ff',
        fg: '#ffffff',
        label: 'AIoT & SOFTWARE',
        align: 'left',
      }),
      arrowLow: createArrowTexture({
        bg: '#f8fbff',
        fg: '#0f172a',
        label: 'VISUAL & MOTION',
        align: 'left',
      }),
      street: createStreetSignTexture(),
      route: createRouteBoardTexture(),
      crest: createOvalCrestTexture(),
      cv: createCvBadgeTexture(),
      redLens: createSignalLensIconTexture('#dc2626', '#fca5a5', 'STOP'),
      yellowLens: createSignalLensIconTexture('#eab308', '#fef08a', 'WAIT'),
      greenLens: createSignalLensIconTexture('#16a34a', '#86efac', 'GO'),
    };
  }, []);

  const geometries = useMemo(() => {
    const arrowShape = createArrowShape(2.15, 0.48, 0.34);
    const arrow = new THREE.ExtrudeGeometry(arrowShape, {
      depth: 0.08,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.025,
      bevelSegments: 3,
    });

    const plaqueShape = createNotchedPlaqueShape(2.42, 0.86, 0.14);
    const plaque = new THREE.ExtrudeGeometry(plaqueShape, {
      depth: 0.1,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.025,
      bevelSegments: 3,
    });

    const shieldShape = createOctagonBadgeShape(1.82, 1.12, 0.32);
    const shield = new THREE.ExtrudeGeometry(shieldShape, {
      depth: 0.11,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.03,
      bevelSegments: 3,
    });

    return { arrow, plaque, shield };
  }, []);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (groupRef.current) {
      groupRef.current.rotation.z = motionEnabled ? Math.sin(t * 0.55) * 0.005 : 0;
    }

    // Realistic 1-at-a-time traffic signal cycle: Green (3.5s) -> Yellow (1.5s) -> Red (3.5s)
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
      {/* Main brushed aluminum pole with realistic bump/roughness shading */}
      <mesh position={[0, 3.2, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.14, 0.195, 9.6, 40]} />
        <meshStandardMaterial
          color="#d8e0ec"
          metalness={0.86}
          roughness={0.28}
          bumpMap={metalBump}
          bumpScale={0.008}
        />
      </mesh>

      {/* Stepped architectural pole collars & cast-iron base */}
      <mesh position={[0, -1.2, 0]}>
        <cylinderGeometry args={[0.26, 0.34, 0.9, 32]} />
        <meshStandardMaterial color="#475569" metalness={0.82} roughness={0.35} />
      </mesh>
      {[7.6, 5.85, 4.2, 2.55].map((y, idx) => (
        <mesh key={idx} position={[0, y, 0]}>
          <torusGeometry args={[0.165, 0.024, 12, 28]} />
          <meshStandardMaterial color="#64748b" metalness={0.9} roughness={0.22} />
        </mesh>
      ))}

      {/* Pole top cap & sculpted starburst finial */}
      <mesh position={[0, 8.02, 0]}>
        <cylinderGeometry args={[0.19, 0.15, 0.14, 28]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.9} roughness={0.2} />
      </mesh>
      <mesh position={[0, 8.38, 0]} rotation={[0, 0.4, 0]}>
        <octahedronGeometry args={[0.27, 0]} />
        <meshStandardMaterial
          color="#ffe07d"
          emissive="#ffca4b"
          emissiveIntensity={0.6}
          roughness={0.18}
          metalness={0.3}
        />
      </mesh>

      {/* Wrapped urban decals on the pole */}
      <mesh position={[0, 5.72, 0]}>
        <cylinderGeometry args={[0.152, 0.152, 0.18, 28]} />
        <meshStandardMaterial color="#38bdf8" roughness={0.26} />
      </mesh>
      <mesh position={[0, 4.95, 0]}>
        <cylinderGeometry args={[0.162, 0.162, 0.16, 28]} />
        <meshStandardMaterial color="#f472b6" roughness={0.28} />
      </mesh>
      <mesh position={[0, 3.35, 0]}>
        <cylinderGeometry args={[0.172, 0.172, 0.18, 28]} />
        <meshStandardMaterial color="#fde047" roughness={0.3} />
      </mesh>

      {/* Wrapped signs distributed 360 degrees around the pole with tighter vertical spacing */}

      {/* TOP DIRECTIONAL ARROWS */}
      <group position={[0, 6.95, 0]} rotation={[0, -0.55, 0.04]} onClick={handleClick(1)}>
        <IronConnectionBar y={0} reach={0.34} brace={false} />
        <group position={[0.14, 0, 0.24]} rotation={[0, Math.PI, 0]}>
          <mesh geometry={geometries.arrow} castShadow>
            <meshStandardMaterial color="#dfaef0" roughness={0.28} metalness={0.16} />
          </mesh>
          <mesh position={[0.96, 0, -0.028]} rotation={[0, Math.PI, 0]}>
            <planeGeometry args={[1.76, 0.42]} />
            <meshBasicMaterial map={textures.arrowTop} />
          </mesh>
        </group>
      </group>

      <group position={[0, 6.55, 0]} rotation={[0, 0.48, 0.03]} onClick={handleClick(2)}>
        <IronConnectionBar y={0} reach={0.34} brace={false} />
        <group position={[0.14, 0, 0.24]}>
          <mesh geometry={geometries.arrow} castShadow>
            <meshStandardMaterial color="#2b86ff" roughness={0.28} metalness={0.16} />
          </mesh>
          <mesh position={[0.96, 0, 0.108]}>
            <planeGeometry args={[1.76, 0.42]} />
            <meshBasicMaterial map={textures.arrowMid} />
          </mesh>
        </group>
      </group>

      <group position={[0, 6.15, 0]} rotation={[0, 1.35, -0.04]} onClick={handleClick(3)}>
        <IronConnectionBar y={0} reach={0.34} brace={false} />
        <group position={[0.14, 0, 0.24]}>
          <mesh geometry={geometries.arrow} castShadow>
            <meshStandardMaterial color="#f8fbff" roughness={0.24} metalness={0.1} />
          </mesh>
          <mesh position={[0.96, 0, 0.108]}>
            <planeGeometry args={[1.76, 0.42]} />
            <meshBasicMaterial map={textures.arrowLow} />
          </mesh>
        </group>
      </group>

      {/* STOP 1: NOTCHED STREET PLAQUE + SUNBURST CREST wrapped at -32 deg */}
      <group position={[0, 5.45, 0]} rotation={[0, -0.56, 0]} onClick={handleClick(1)}>
        <IronConnectionBar y={0} reach={0.88} />
        <group position={[0, 0, 0.92]} rotation={[0, 0, 0.04]}>
          <mesh geometry={geometries.plaque} position={[0, 0, -0.05]} castShadow receiveShadow>
            <meshPhysicalMaterial color="#1e293b" roughness={0.26} metalness={0.55} clearcoat={0.7} />
          </mesh>
          {/* Decorative sunburst half-crown peeking behind top edge */}
          <mesh position={[0, 0.44, -0.04]} rotation={[0, 0, 0]}>
            <cylinderGeometry args={[0.38, 0.38, 0.06, 12, 1, false, -Math.PI / 2, Math.PI]} />
            <meshStandardMaterial color="#fde047" roughness={0.3} />
          </mesh>
          <mesh position={[0, 0, 0.088]}>
            <planeGeometry args={[2.24, 0.72]} />
            <meshBasicMaterial map={textures.street} toneMapped={false} />
          </mesh>
        </group>
      </group>

      {/* STOP 2: YELLOW ROUTE-MAP BOARD wrapped at +46 deg */}
      <group position={[0, 4.6, 0]} rotation={[0, 0.8, 0]} onClick={handleClick(2)}>
        <IronConnectionBar y={0} reach={0.92} />
        <group position={[0, 0, 0.96]} rotation={[0, 0, -0.03]}>
          <RoundedBox args={[2.18, 1.2, 0.12]} radius={0.11} smoothness={4} castShadow receiveShadow>
            <meshPhysicalMaterial color="#f5e68e" roughness={0.26} metalness={0.16} clearcoat={0.65} />
          </RoundedBox>
          <mesh position={[0, 0, 0.064]}>
            <planeGeometry args={[2.04, 1.08]} />
            <meshStandardMaterial map={textures.route} roughness={0.32} />
          </mesh>
          <mesh position={[0.92, 0.46, 0.08]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.1, 0.1, 0.04, 24]} />
            <meshStandardMaterial color="#1e293b" metalness={0.6} roughness={0.3} />
          </mesh>
        </group>
      </group>

      {/* STOP 3: BEVELED INDIGO OVAL CREST wrapped at -105 deg */}
      <group position={[0, 3.8, 0]} rotation={[0, -1.83, 0]} onClick={handleClick(3)}>
        <IronConnectionBar y={0} reach={0.86} />
        <group position={[0, 0, 0.9]} rotation={[0, 0, 0.04]}>
          <mesh scale={[1.38, 0.85, 1]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.76, 0.76, 0.12, 48]} />
            <meshPhysicalMaterial color="#18213a" roughness={0.22} metalness={0.3} clearcoat={0.8} />
          </mesh>
          <mesh scale={[1.38, 0.85, 1]} position={[0, 0, 0.045]}>
            <torusGeometry args={[0.76, 0.035, 16, 56]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.88} roughness={0.18} />
          </mesh>
          <mesh position={[0, 0, 0.064]} scale={[1.34, 0.81, 1]}>
            <circleGeometry args={[0.73, 48]} />
            <meshStandardMaterial map={textures.crest} roughness={0.28} />
          </mesh>
        </group>
      </group>

      {/* STOP 4: SCULPTED OCTAGONAL CV BADGE wrapped at +125 deg */}
      <group position={[0, 3.0, 0]} rotation={[0, 2.18, 0]} onClick={handleClick(4)}>
        <IronConnectionBar y={0} reach={0.84} />
        <group position={[0, 0, 0.88]} rotation={[0, 0, -0.03]}>
          <mesh geometry={geometries.shield} position={[0, 0, -0.055]} castShadow receiveShadow>
            <meshPhysicalMaterial
              color="#c7bdf8"
              roughness={0.18}
              metalness={0.14}
              clearcoat={0.92}
              clearcoatRoughness={0.08}
            />
          </mesh>
          <mesh position={[0, 0, 0.088]}>
            <planeGeometry args={[1.56, 0.92]} />
            <meshStandardMaterial map={textures.cv} roughness={0.28} />
          </mesh>
        </group>
      </group>

      {/* STOP 5: HORIZONTAL SIDE-BY-SIDE 3-LIGHT TRAFFIC SIGNAL wrapped at +20 deg */}
      <group position={[0, 2.05, 0]} rotation={[0, 0.34, 0]} onClick={handleClick(5)}>
        <IronConnectionBar y={0} reach={0.86} />
        <group position={[0.45, 0, 0.94]} rotation={[0, 0, -0.05]}>
          <RoundedBox args={[2.22, 0.86, 0.5]} radius={0.16} smoothness={4} castShadow receiveShadow>
            <meshStandardMaterial color="#1e222b" roughness={0.44} metalness={0.55} />
          </RoundedBox>
          <RoundedBox args={[2.26, 0.9, 0.12]} radius={0.16} smoothness={4} position={[0, 0, 0.2]}>
            <meshStandardMaterial color="#334155" roughness={0.35} metalness={0.72} />
          </RoundedBox>

          {[
            { key: 'red', x: -0.68, tex: textures.redLens, hex: '#ef4444' },
            { key: 'yellow', x: 0.0, tex: textures.yellowLens, hex: '#facc15' },
            { key: 'green', x: 0.68, tex: textures.greenLens, hex: '#22c55e' },
          ].map((lamp) => {
            const isOn = activeLight === lamp.key;
            return (
              <group key={lamp.key} position={[lamp.x, 0, 0.26]}>
                <mesh position={[0, 0.02, 0.09]} rotation={[Math.PI / 2, 0, 0]}>
                  <cylinderGeometry
                    args={[0.25, 0.27, 0.22, 28, 1, true, -Math.PI * 0.45, Math.PI * 0.9]}
                  />
                  <meshStandardMaterial color="#0f172a" roughness={0.5} side={THREE.DoubleSide} />
                </mesh>
                <mesh position={[0, 0, 0.01]}>
                  <circleGeometry args={[0.23, 32]} />
                  <meshStandardMaterial
                    map={lamp.tex}
                    emissive={lamp.hex}
                    emissiveIntensity={isOn ? 2.1 : 0.08}
                    roughness={0.16}
                  />
                </mesh>
                <mesh position={[0, 0, 0.02]} scale={[1, 1, 0.3]}>
                  <sphereGeometry args={[0.23, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
                  <meshPhysicalMaterial
                    color="#ffffff"
                    transparent
                    opacity={0.32}
                    roughness={0.04}
                    clearcoat={1}
                  />
                </mesh>
                {isOn && <pointLight position={[0, 0, 0.38]} color={lamp.hex} intensity={1.8} distance={3.2} />}
              </group>
            );
          })}
        </group>
      </group>
    </group>
  );
}
