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

    // Rich, saturated sky palette (no pale washout)
    vec3 zenith = vec3(0.06, 0.30, 0.90);
    vec3 midSky = vec3(0.11, 0.58, 0.99);
    vec3 cyanGlow = vec3(0.08, 0.82, 0.98);
    vec3 orchid = vec3(0.62, 0.36, 0.95);
    vec3 warmCoral = vec3(1.00, 0.52, 0.42);
    vec3 horizon = vec3(0.84, 0.88, 0.98);

    float flowA = sin(dir.x * 2.6 + dir.y * 2.0 + uTime * 0.36) * 0.5 + 0.5;
    float flowB = cos(dir.z * 2.2 - dir.x * 1.8 + uTime * 0.26) * 0.5 + 0.5;
    float swirl = fbm(dir.xy * 1.5 + vec2(uTime * 0.045, -uTime * 0.03));

    vec3 sky = mix(horizon, midSky, smoothstep(0.30, 0.62, h));
    sky = mix(sky, zenith, smoothstep(0.58, 0.95, h));

    // Vibrant animated gradient bands
    sky = mix(sky, cyanGlow, flowA * swirl * 0.36 * smoothstep(0.25, 0.85, h));
    sky = mix(sky, orchid, flowB * (1.0 - swirl) * 0.24 * smoothstep(0.28, 0.80, h));
    sky = mix(sky, warmCoral, (1.0 - smoothstep(0.20, 0.50, h)) * 0.42);

    // Warm sun halo upper-right
    vec3 sunDir = normalize(vec3(0.55, 0.42, -0.72));
    float sunAmt = max(dot(dir, sunDir), 0.0);
    sky += vec3(1.0, 0.95, 0.84) * pow(sunAmt, 14.0) * 0.42;
    sky += vec3(0.75, 0.92, 1.0) * pow(sunAmt, 4.0) * 0.16;

    // Crisp bright clouds with cool cobalt undersides
    if (dir.y > -0.14) {
      vec2 cloudUv = dir.xz / (max(dir.y, 0.06) + 0.25);
      cloudUv = cloudUv * 0.65 + vec2(uTime * 0.022, -uTime * 0.012);
      float n1 = fbm(cloudUv);
      float n2 = fbm(cloudUv * 2.2 - vec2(uTime * 0.014, 0.0));
      float cloud = smoothstep(0.42, 0.74, n1 * 0.68 + n2 * 0.32);
      float horizonFade = smoothstep(-0.10, 0.30, dir.y);
      vec3 cloudColor = mix(vec3(0.86, 0.93, 1.0), vec3(1.0), pow(sunAmt, 2.0) * 0.5 + 0.5);
      sky = mix(sky, cloudColor, cloud * horizonFade * 0.88);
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
    <mesh scale={[340, 340, 340]} frustumCulled={false}>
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
