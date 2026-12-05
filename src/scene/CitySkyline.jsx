import { useMemo } from 'react';
import * as THREE from 'three';

const TOWER_SPECS = [
  // Right cluster (hero lower-right skyline)
  { pos: [11.5, -2.5, -22], size: [4.8, 16, 4.8], rotY: -0.25, tint: '#79b8ff', crown: true },
  { pos: [16.5, -3.5, -28], size: [5.5, 19, 5.5], rotY: 0.18, tint: '#a4d4ff', crown: true },
  { pos: [8.2, -5.0, -30], size: [4.2, 13, 4.2], rotY: 0.35, tint: '#92c8ff', crown: false },
  { pos: [21.5, -4.5, -34], size: [6.0, 17, 6.0], rotY: -0.1, tint: '#c5e3ff', crown: false },
  // Left cluster (hero lower-left skyline)
  { pos: [-11.0, -4.5, -24], size: [4.6, 13, 4.6], rotY: 0.22, tint: '#f7e5b7', crown: false },
  { pos: [-16.0, -5.0, -29], size: [5.2, 15, 5.2], rotY: -0.18, tint: '#8cc4ff', crown: true },
  { pos: [-8.0, -6.2, -32], size: [4.0, 11, 4.0], rotY: 0.12, tint: '#b4daff', crown: false },
  { pos: [-20.5, -5.2, -36], size: [5.8, 16, 5.8], rotY: 0.3, tint: '#d4eaff', crown: false },
  // Deep horizon silhouettes
  { pos: [4.5, -7.0, -42], size: [5.0, 12, 5.0], rotY: 0.1, tint: '#b9dcff', crown: false },
  { pos: [-4.0, -7.2, -45], size: [4.6, 11, 4.6], rotY: -0.2, tint: '#c2e1ff', crown: false },
];

export function CitySkyline() {
  const towers = useMemo(() => {
    return TOWER_SPECS.map((spec, idx) => ({
      ...spec,
      id: idx,
      color: new THREE.Color(spec.tint),
    }));
  }, []);

  return (
    <group name="city-skyline">
      {towers.map((tower) => (
        <group
          key={tower.id}
          position={tower.pos}
          rotation={[0, tower.rotY, 0]}
        >
          {/* Main glass tower */}
          <mesh>
            <boxGeometry args={tower.size} />
            <meshPhysicalMaterial
              color={tower.color}
              roughness={0.14}
              metalness={0.35}
              clearcoat={1}
              clearcoatRoughness={0.08}
              reflectivity={0.95}
              envMapIntensity={1.4}
            />
          </mesh>

          {/* Subtle architectural top crown / spire */}
          {tower.crown && (
            <group position={[0, tower.size[1] / 2 + 1.1, 0]}>
              <mesh>
                <boxGeometry args={[tower.size[0] * 0.68, 2.2, tower.size[2] * 0.68]} />
                <meshPhysicalMaterial
                  color="#d9eeff"
                  roughness={0.12}
                  metalness={0.45}
                  clearcoat={1}
                />
              </mesh>
              <mesh position={[0, 1.5, 0]}>
                <cylinderGeometry args={[0.08, 0.14, 1.8, 12]} />
                <meshStandardMaterial color="#ffffff" emissive="#d8f0ff" emissiveIntensity={0.4} />
              </mesh>
            </group>
          )}
        </group>
      ))}
    </group>
  );
}
