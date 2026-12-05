import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const vertexShader = /* glsl */ `
  varying vec3 vWorldDirection;
  void main() {
    vec4 worldPosition = modelMatrix * vec4(position, 1.0);
    vWorldDirection = normalize(worldPosition.xyz);
    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`;

const fragmentShader = /* glsl */ `
  uniform float uTime;
  varying vec3 vWorldDirection;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 5; i++) {
      v += a * noise(p);
      p = rot * p * 2.02 + vec2(17.1, 31.7);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 dir = normalize(vWorldDirection);
    float h = clamp(dir.y * 0.5 + 0.5, 0.0, 1.0);

    // ShaderGradient-inspired bright cobalt -> cerulean -> luminous horizon
    vec3 zenith = vec3(0.11, 0.41, 0.90);
    vec3 midSky = vec3(0.32, 0.68, 0.99);
    vec3 horizon = vec3(0.86, 0.95, 1.00);

    vec3 sky = mix(horizon, midSky, smoothstep(0.35, 0.68, h));
    sky = mix(sky, zenith, smoothstep(0.62, 0.96, h));

    // Subtle ShaderGradient iridescence sweep
    float wave = sin(dir.x * 2.4 + dir.z * 1.6 + uTime * 0.12) * 0.5 + 0.5;
    sky = mix(sky, vec3(0.45, 0.78, 1.0), wave * 0.10 * smoothstep(0.4, 0.9, h));

    // Sun halo upper-right
    vec3 sunDir = normalize(vec3(0.55, 0.42, -0.72));
    float sunAmt = max(dot(dir, sunDir), 0.0);
    sky += vec3(1.0, 0.98, 0.92) * pow(sunAmt, 14.0) * 0.38;
    sky += vec3(0.88, 0.96, 1.0) * pow(sunAmt, 4.0) * 0.16;

    // Volumetric-style soft clouds
    if (dir.y > -0.15) {
      vec2 cloudUv = dir.xz / (max(dir.y, 0.08) + 0.28);
      cloudUv = cloudUv * 0.72 + vec2(uTime * 0.014, -uTime * 0.008);
      float n1 = fbm(cloudUv);
      float n2 = fbm(cloudUv * 2.1 - vec2(uTime * 0.01, 0.0));
      float cloud = smoothstep(0.47, 0.78, n1 * 0.72 + n2 * 0.28);
      float horizonFade = smoothstep(-0.1, 0.35, dir.y);
      vec3 cloudColor = mix(vec3(0.92, 0.97, 1.0), vec3(1.0), pow(sunAmt, 2.0) * 0.5 + 0.5);
      sky = mix(sky, cloudColor, cloud * horizonFade * 0.85);
    }

    gl_FragColor = vec4(sky, 1.0);
  }
`;

export function SkyDome({ motionEnabled = true }) {
  const materialRef = useRef(null);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
    }),
    []
  );

  useFrame((_, delta) => {
    if (materialRef.current && motionEnabled) {
      materialRef.current.uniforms.uTime.value += delta;
    }
  });

  return (
    <mesh scale={[180, 180, 180]} frustumCulled={false}>
      <sphereGeometry args={[1, 48, 32]} />
      <shaderMaterial
        ref={materialRef}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        uniforms={uniforms}
        side={THREE.BackSide}
        depthWrite={false}
      />
    </mesh>
  );
}
