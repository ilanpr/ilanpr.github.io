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

function createSignalLensTexture(colorHex, glowHex) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const rad = ctx.createRadialGradient(128, 128, 10, 128, 128, 128);
  rad.addColorStop(0, '#ffffff');
  rad.addColorStop(0.28, glowHex);
  rad.addColorStop(1, colorHex);
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = 'rgba(255,255,255,0.26)';
  ctx.lineWidth = 3;
  for (let r = 34; r < 120; r += 20) {
    ctx.beginPath();
    ctx.arc(128, 128, r, 0, Math.PI * 2);
    ctx.stroke();
  }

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
      redLens: createSignalLensTexture('#dc2626', '#fca5a5'),
      yellowLens: createSignalLensTexture('#eab308', '#fef08a'),
      greenLens: createSignalLensTexture('#16a34a', '#86efac'),
    };
  }, []);

  const geometries = useMemo(() => {
    const arrowShape = createArrowShape(2.05, 0.44, 0.32);
    const arrow = new THREE.ExtrudeGeometry(arrowShape, {
      depth: 0.08,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.025,
      bevelSegments: 6,
      curveSegments: 24,
    });
    return { arrow };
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
      {/* Main brushed aluminum pole */}
      <mesh position={[0, 3.0, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.14, 0.195, 9.4, 48]} />
        <meshStandardMaterial
          color="#d8e0ec"
          metalness={0.86}
          roughness={0.28}
          bumpMap={metalBump}
          bumpScale={0.008}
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
      <TaperedPoleBand y={5.05} height={0.13} color="#38bdf8" />
      <TaperedPoleBand y={3.98} height={0.13} color="#f472b6" />
      <TaperedPoleBand y={2.48} height={0.13} color="#fde047" />

      {/* TOP DIRECTIONAL ARROWS */}
      <group position={[0, 7.15, 0]} rotation={[0, 0.28, 0.04]} onClick={handleClick(1)}>
        <mesh>
          <cylinderGeometry args={[0.175, 0.175, 0.14, 24]} />
          <meshStandardMaterial color="#334155" metalness={0.85} roughness={0.34} />
        </mesh>
        <group position={[-0.14, 0, 0]} rotation={[0, Math.PI, 0]}>
          <mesh geometry={geometries.arrow} castShadow>
            <meshStandardMaterial color="#dfaef0" roughness={0.28} metalness={0.16} />
          </mesh>
          <mesh position={[0.92, 0, -0.03]} rotation={[0, Math.PI, 0]}>
            <planeGeometry args={[1.68, 0.38]} />
            <meshBasicMaterial map={textures.arrowTop} toneMapped={false} />
          </mesh>
        </group>
      </group>

      <group position={[0, 6.75, 0]} rotation={[0, -0.22, 0.03]} onClick={handleClick(2)}>
        <mesh>
          <cylinderGeometry args={[0.175, 0.175, 0.14, 24]} />
          <meshStandardMaterial color="#334155" metalness={0.85} roughness={0.34} />
        </mesh>
        <group position={[0.14, 0, 0]}>
          <mesh geometry={geometries.arrow} castShadow>
            <meshStandardMaterial color="#2b86ff" roughness={0.28} metalness={0.16} />
          </mesh>
          <mesh position={[0.92, 0, 0.11]}>
            <planeGeometry args={[1.68, 0.38]} />
            <meshBasicMaterial map={textures.arrowMid} toneMapped={false} />
          </mesh>
        </group>
      </group>

      <group position={[0, 6.32, 0]} rotation={[0, -0.45, -0.04]} onClick={handleClick(3)}>
        <mesh>
          <cylinderGeometry args={[0.175, 0.175, 0.14, 24]} />
          <meshStandardMaterial color="#334155" metalness={0.85} roughness={0.34} />
        </mesh>
        <group position={[0.14, 0, 0]}>
          <mesh geometry={geometries.arrow} castShadow>
            <meshStandardMaterial color="#f8fbff" roughness={0.24} metalness={0.1} />
          </mesh>
          <mesh position={[0.92, 0, 0.11]}>
            <planeGeometry args={[1.68, 0.38]} />
            <meshBasicMaterial map={textures.arrowLow} toneMapped={false} />
          </mesh>
        </group>
      </group>

      {/* STOP 1: ROUNDED ENAMEL STREET SIGN + SUNBURST CREST on LEFT side */}
      <group position={[0, 5.5, 0]} rotation={[0, 0.32, 0.04]} onClick={handleClick(1)}>
        <SideIronBracket side={-1} reach={0.42} />
        <group position={[-1.48, 0, 0]}>
          <RoundedBox args={[2.22, 0.78, 0.12]} radius={0.08} smoothness={8} castShadow receiveShadow>
            <meshPhysicalMaterial color="#1e293b" roughness={0.26} metalness={0.55} clearcoat={0.7} />
          </RoundedBox>
          <mesh position={[0, 0.37, -0.02]}>
            <cylinderGeometry args={[0.35, 0.35, 0.05, 24, 1, false, -Math.PI / 2, Math.PI]} />
            <meshStandardMaterial color="#fde047" roughness={0.3} />
          </mesh>
          <mesh position={[0, 0, 0.068]}>
            <planeGeometry args={[2.08, 0.66]} />
            <meshBasicMaterial map={textures.street} toneMapped={false} />
          </mesh>
        </group>
      </group>

      {/* STOP 2: YELLOW ROUTE-MAP BOARD on RIGHT side */}
      <group position={[0, 4.62, 0]} rotation={[0, -0.35, -0.03]} onClick={handleClick(2)}>
        <SideIronBracket side={1} reach={0.44} />
        <group position={[1.44, 0, 0]}>
          <RoundedBox args={[2.08, 1.14, 0.12]} radius={0.11} smoothness={8} castShadow receiveShadow>
            <meshPhysicalMaterial color="#f5e68e" roughness={0.26} metalness={0.16} clearcoat={0.65} />
          </RoundedBox>
          <mesh position={[0, 0, 0.068]}>
            <planeGeometry args={[1.94, 1.02]} />
            <meshBasicMaterial map={textures.route} toneMapped={false} />
          </mesh>
          <mesh position={[0.86, 0.42, 0.085]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.09, 0.09, 0.04, 24]} />
            <meshStandardMaterial color="#1e293b" metalness={0.6} roughness={0.3} />
          </mesh>
        </group>
      </group>

      {/* STOP 3: BEVELED INDIGO OVAL CREST on LEFT side */}
      <group position={[0, 3.68, 0]} rotation={[0, 0.42, 0.04]} onClick={handleClick(3)}>
        <SideIronBracket side={-1} reach={0.42} />
        <group position={[-1.36, 0, 0]}>
          <mesh scale={[1.34, 0.82, 1]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.74, 0.74, 0.12, 64]} />
            <meshPhysicalMaterial color="#18213a" roughness={0.22} metalness={0.3} clearcoat={0.8} />
          </mesh>
          <mesh scale={[1.34, 0.82, 1]} position={[0, 0, 0.045]}>
            <torusGeometry args={[0.74, 0.035, 20, 64]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.88} roughness={0.18} />
          </mesh>
          <mesh position={[0, 0, 0.068]} scale={[1.3, 0.78, 1]}>
            <circleGeometry args={[0.71, 64]} />
            <meshBasicMaterial map={textures.crest} toneMapped={false} />
          </mesh>
        </group>
      </group>

      {/* STOP 4: SCULPTED ROUNDED PILL CV BADGE on RIGHT side */}
      <group position={[0, 2.9, 0]} rotation={[0, -0.28, -0.02]} onClick={handleClick(4)}>
        <SideIronBracket side={1} reach={0.4} />
        <group position={[1.22, 0, 0]}>
          <RoundedBox args={[1.68, 1.02, 0.14]} radius={0.2} smoothness={8} castShadow receiveShadow>
            <meshPhysicalMaterial
              color="#c7bdf8"
              roughness={0.18}
              metalness={0.14}
              clearcoat={0.92}
              clearcoatRoughness={0.08}
            />
          </RoundedBox>
          <mesh position={[0, 0, 0.078]}>
            <planeGeometry args={[1.48, 0.86]} />
            <meshBasicMaterial map={textures.cv} toneMapped={false} />
          </mesh>
        </group>
      </group>

      {/* STOP 5: HORIZONTAL SIDE-BY-SIDE 3-LIGHT TRAFFIC SIGNAL on RIGHT side */}
      <group position={[0, 1.72, 0]} rotation={[0, -0.22, -0.02]} onClick={handleClick(5)}>
        <SideIronBracket side={1} reach={0.38} />
        <group position={[1.42, 0, 0.08]}>
          <RoundedBox args={[2.22, 0.86, 0.5]} radius={0.16} smoothness={8} castShadow receiveShadow>
            <meshStandardMaterial color="#1e222b" roughness={0.44} metalness={0.55} />
          </RoundedBox>
          <RoundedBox args={[2.26, 0.9, 0.12]} radius={0.16} smoothness={8} position={[0, 0, 0.2]}>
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
                <mesh position={[0, 0.03, 0.1]} rotation={[Math.PI / 2, 0, 0]}>
                  <cylinderGeometry
                    args={[0.25, 0.27, 0.22, 36, 1, true, Math.PI * 0.55, Math.PI * 0.9]}
                  />
                  <meshStandardMaterial color="#0f172a" roughness={0.5} side={THREE.DoubleSide} />
                </mesh>
                <mesh position={[0, 0, 0.01]}>
                  <circleGeometry args={[0.23, 40]} />
                  <meshStandardMaterial
                    map={lamp.tex}
                    color={isOn ? '#ffffff' : '#111827'}
                    emissive={lamp.hex}
                    emissiveIntensity={isOn ? 2.8 : 0.01}
                    roughness={0.2}
                  />
                </mesh>
                <mesh position={[0, 0, 0.02]} scale={[1, 1, 0.28]}>
                  <sphereGeometry args={[0.23, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
                  <meshPhysicalMaterial
                    color="#ffffff"
                    transparent
                    opacity={isOn ? 0.34 : 0.12}
                    roughness={0.04}
                    clearcoat={1}
                  />
                </mesh>
                {isOn && <pointLight position={[0, 0, 0.42]} color={lamp.hex} intensity={2.4} distance={3.5} />}
              </group>
            );
          })}
        </group>
      </group>
    </group>
  );
}
