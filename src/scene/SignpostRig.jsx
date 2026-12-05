import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  createArrowTexture,
  createCvBadgeTexture,
  createOvalCrestTexture,
  createRouteBoardTexture,
  createSignalLensTexture,
  createStreetSignTexture,
} from './signTextures.js';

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

export function SignpostRig({ motionEnabled = true, onSelectStop }) {
  const groupRef = useRef(null);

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
      lensEmail: createSignalLensTexture({ bg: '#dcb4f8', label: 'EMAIL', iconType: 'email' }),
      lensLinks: createSignalLensTexture({ bg: '#57e3a8', label: 'LINKS', iconType: 'links' }),
    };
  }, []);

  const arrowGeo = useMemo(() => {
    const shape = createArrowShape(2.35, 0.56, 0.36);
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.08,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.02,
      bevelSegments: 2,
    });
    return geo;
  }, []);

  useFrame((state) => {
    if (!groupRef.current) return;
    if (motionEnabled) {
      const t = state.clock.elapsedTime;
      groupRef.current.rotation.z = Math.sin(t * 0.6) * 0.008;
    } else {
      groupRef.current.rotation.z = 0;
    }
  });

  const handleClick = (stopIndex) => (e) => {
    e.stopPropagation();
    if (onSelectStop) onSelectStop(stopIndex);
  };

  return (
    <group ref={groupRef} name="signpost-rig" position={[0, 0, 0]}>
      {/* Main brushed aluminum pole */}
      <mesh position={[0, 3.6, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.135, 0.175, 8.6, 36]} />
        <meshStandardMaterial color="#cfd7e3" metalness={0.84} roughness={0.28} />
      </mesh>

      {/* Pole top cap & finial */}
      <mesh position={[0, 7.92, 0]}>
        <sphereGeometry args={[0.16, 24, 16]} />
        <meshStandardMaterial color="#e2e8f0" metalness={0.9} roughness={0.2} />
      </mesh>
      <mesh position={[0, 8.22, 0]} rotation={[0, 0.3, 0]}>
        <octahedronGeometry args={[0.24, 0]} />
        <meshStandardMaterial
          color="#ffe07d"
          emissive="#ffca4b"
          emissiveIntensity={0.45}
          roughness={0.22}
          metalness={0.25}
        />
      </mesh>

      {/* Mounting collars & subtle pole decals */}
      {[6.6, 5.55, 4.65, 3.85, 2.95, 1.85].map((y, idx) => (
        <mesh key={idx} position={[0, y, 0]}>
          <cylinderGeometry args={[0.165, 0.165, 0.11, 24]} />
          <meshStandardMaterial color="#64748b" metalness={0.8} roughness={0.35} />
        </mesh>
      ))}
      <mesh position={[0, 6.22, 0]}>
        <cylinderGeometry args={[0.148, 0.148, 0.16, 24]} />
        <meshStandardMaterial color="#38bdf8" roughness={0.3} />
      </mesh>
      <mesh position={[0, 3.42, 0]}>
        <cylinderGeometry args={[0.156, 0.156, 0.18, 24]} />
        <meshStandardMaterial color="#fde047" roughness={0.35} />
      </mesh>

      {/* TOP DIRECTIONAL ARROWS (Hero accent) */}
      <group position={[-0.08, 7.05, 0.04]} rotation={[0, Math.PI + 0.16, 0.08]} onClick={handleClick(1)}>
        <mesh geometry={arrowGeo}>
          <meshStandardMaterial color="#dfaef0" roughness={0.32} metalness={0.15} />
        </mesh>
        <mesh position={[1.05, 0, -0.025]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[1.95, 0.48]} />
          <meshBasicMaterial map={textures.arrowTop} />
        </mesh>
      </group>

      <group position={[0.06, 6.82, 0.06]} rotation={[0, -0.18, 0.06]} onClick={handleClick(2)}>
        <mesh geometry={arrowGeo}>
          <meshStandardMaterial color="#2b86ff" roughness={0.3} metalness={0.15} />
        </mesh>
        <mesh position={[1.05, 0, 0.105]}>
          <planeGeometry args={[1.95, 0.48]} />
          <meshBasicMaterial map={textures.arrowMid} />
        </mesh>
      </group>

      <group position={[0.08, 6.32, 0.04]} rotation={[0, -0.22, -0.05]} onClick={handleClick(3)}>
        <mesh geometry={arrowGeo}>
          <meshStandardMaterial color="#f8fbff" roughness={0.28} metalness={0.1} />
        </mesh>
        <mesh position={[1.05, 0, 0.105]}>
          <planeGeometry args={[1.95, 0.48]} />
          <meshBasicMaterial map={textures.arrowLow} />
        </mesh>
      </group>

      {/* STOP 1: WIDE STREET SIGN (About & Identity) */}
      <group position={[-0.78, 5.55, 0.14]} rotation={[0, 0.24, 0.05]} onClick={handleClick(1)}>
        <mesh>
          <boxGeometry args={[2.55, 0.86, 0.09]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.28} metalness={0.25} />
        </mesh>
        <mesh position={[0, 0, 0.048]}>
          <planeGeometry args={[2.46, 0.78]} />
          <meshStandardMaterial map={textures.street} roughness={0.35} />
        </mesh>
      </group>

      {/* STOP 2: YELLOW ROUTE-MAP BOARD (Engineering & AIoT) */}
      <group position={[1.02, 4.65, 0.12]} rotation={[0, -0.28, -0.03]} onClick={handleClick(2)}>
        <mesh>
          <boxGeometry args={[2.25, 1.24, 0.1]} />
          <meshStandardMaterial color="#f5e68e" roughness={0.32} metalness={0.18} />
        </mesh>
        <mesh position={[0, 0, 0.053]}>
          <planeGeometry args={[2.16, 1.15]} />
          <meshStandardMaterial map={textures.route} roughness={0.38} />
        </mesh>
      </group>

      {/* STOP 3: DEEP INDIGO OVAL CREST (Design & Motion) */}
      <group position={[-1.08, 3.85, 0.18]} rotation={[0, 0.34, 0.06]} onClick={handleClick(3)}>
        <mesh scale={[1.42, 0.88, 1]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.78, 0.78, 0.1, 40]} />
          <meshStandardMaterial color="#18213a" roughness={0.28} metalness={0.3} />
        </mesh>
        <mesh position={[0, 0, 0.055]} scale={[1.38, 0.84, 1]}>
          <circleGeometry args={[0.75, 40]} />
          <meshStandardMaterial map={textures.crest} roughness={0.35} />
        </mesh>
      </group>

      {/* STOP 4: SCULPTED LILAC CV SIGN (Experience & CV) */}
      <group position={[0.92, 2.95, 0.14]} rotation={[0, -0.22, -0.04]} onClick={handleClick(4)}>
        <mesh>
          <boxGeometry args={[1.68, 1.04, 0.12]} />
          <meshPhysicalMaterial
            color="#d0c8fa"
            roughness={0.2}
            metalness={0.12}
            clearcoat={0.85}
            clearcoatRoughness={0.12}
          />
        </mesh>
        <mesh position={[0, 0, 0.063]}>
          <planeGeometry args={[1.58, 0.96]} />
          <meshStandardMaterial map={textures.cv} roughness={0.32} />
        </mesh>
      </group>

      {/* STOP 5: DUAL TRAFFIC-SIGNAL HOUSING (Contact & Links) */}
      <group position={[0.88, 1.82, 0.28]} rotation={[0, -0.24, 0.04]} onClick={handleClick(5)}>
        {/* Outer matte dark housing */}
        <mesh>
          <boxGeometry args={[1.92, 0.98, 0.42]} />
          <meshStandardMaterial color="#272c36" roughness={0.55} metalness={0.45} />
        </mesh>
        {/* Left lens hood + glowing lilac Email lens */}
        <group position={[-0.46, 0, 0.22]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.38, 0.4, 0.16, 32, 1, true]} />
            <meshStandardMaterial color="#1e222a" roughness={0.5} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0, 0, -0.02]}>
            <circleGeometry args={[0.35, 32]} />
            <meshStandardMaterial
              map={textures.lensEmail}
              emissive="#c084fc"
              emissiveIntensity={0.42}
              roughness={0.18}
            />
          </mesh>
        </group>
        {/* Right lens hood + glowing mint Links lens */}
        <group position={[0.46, 0, 0.22]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.38, 0.4, 0.16, 32, 1, true]} />
            <meshStandardMaterial color="#1e222a" roughness={0.5} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0, 0, -0.02]}>
            <circleGeometry args={[0.35, 32]} />
            <meshStandardMaterial
              map={textures.lensLinks}
              emissive="#34d399"
              emissiveIntensity={0.42}
              roughness={0.18}
            />
          </mesh>
        </group>
      </group>
    </group>
  );
}
