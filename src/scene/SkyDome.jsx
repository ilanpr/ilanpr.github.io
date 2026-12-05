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

    // Klook-inspired vibrant multi-stop gradient (royal indigo -> sky blue -> cyan -> warm coral-peach horizon)
    vec3 zenith = vec3(0.24, 0.30, 0.94);
    vec3 midSky = vec3(0.20, 0.62, 0.99);
    vec3 cyanGlow = vec3(0.32, 0.88, 0.96);
    vec3 orchid = vec3(0.76, 0.44, 0.96);
    vec3 warmCoral = vec3(1.00, 0.56, 0.46);
    vec3 horizon = vec3(0.96, 0.86, 0.92);

    float flowA = sin(dir.x * 2.6 + dir.y * 2.0 + uTime * 0.38) * 0.5 + 0.5;
    float flowB = cos(dir.z * 2.2 - dir.x * 1.8 + uTime * 0.28) * 0.5 + 0.5;
    float swirl = fbm(dir.xy * 1.5 + vec2(uTime * 0.05, -uTime * 0.03));

    vec3 sky = mix(horizon, midSky, smoothstep(0.28, 0.64, h));
    sky = mix(sky, zenith, smoothstep(0.58, 0.96, h));

    // Smooth colorful Klook-style gradient ribbons
    sky = mix(sky, cyanGlow, flowA * swirl * 0.34 * smoothstep(0.22, 0.85, h));
    sky = mix(sky, orchid, flowB * (1.0 - swirl) * 0.28 * smoothstep(0.25, 0.82, h));
    sky = mix(sky, warmCoral, (1.0 - smoothstep(0.18, 0.52, h)) * 0.48);

    // Sun halo upper-right
    vec3 sunDir = normalize(vec3(0.55, 0.42, -0.72));
    float sunAmt = max(dot(dir, sunDir), 0.0);
    sky += vec3(1.0, 0.98, 0.92) * pow(sunAmt, 14.0) * 0.38;
    sky += vec3(0.88, 0.96, 1.0) * pow(sunAmt, 4.0) * 0.16;

    // Volumetric-style soft clouds (denser, brighter sunlit billows)
    if (dir.y > -0.18) {
      vec2 cloudUv = dir.xz / (max(dir.y, 0.06) + 0.25);
      cloudUv = cloudUv * 0.65 + vec2(uTime * 0.025, -uTime * 0.014);
      float n1 = fbm(cloudUv);
      float n2 = fbm(cloudUv * 2.2 - vec2(uTime * 0.016, 0.0));
      float cloud = smoothstep(0.38, 0.72, n1 * 0.68 + n2 * 0.32);
      float horizonFade = smoothstep(-0.14, 0.32, dir.y);
      vec3 cloudColor = mix(vec3(0.94, 0.98, 1.0), vec3(1.0), pow(sunAmt, 2.0) * 0.5 + 0.5);
      sky = mix(sky, cloudColor, cloud * horizonFade * 0.90);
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
