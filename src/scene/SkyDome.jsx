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

    // Rich radial sunlit azure center aperture framed by vibrant swirling crimson-red, tangerine-orange & plum shader arcs
    vec3 centerSky = vec3(0.32, 0.68, 0.96);
    vec3 creamSun = vec3(0.95, 0.87, 0.74);
    vec3 vibrantRed = vec3(0.92, 0.22, 0.34);
    vec3 warmOrange = vec3(0.96, 0.50, 0.16);
    vec3 richPlum = vec3(0.54, 0.20, 0.82);

    vec2 skyPlane = dir.xy - vec2(0.02, 0.26);
    float radial = length(skyPlane);
    float angle = atan(skyPlane.y, skyPlane.x);
    float swirl = sin(angle * 2.0 + radial * 5.2 - uTime * 0.32) * 0.5 + 0.5;
    float noiseRibbon = fbm(dir.xy * 2.3 + vec2(uTime * 0.035, -uTime * 0.024));

    vec3 sky = mix(creamSun, centerSky, smoothstep(0.02, 0.30, radial));

    vec3 auraCol = mix(vibrantRed, warmOrange, swirl * 0.7 + noiseRibbon * 0.3);
    auraCol = mix(auraCol, richPlum, smoothstep(0.12, 0.88, cos(angle - 0.55) * 0.5 + 0.5) * 0.76);

    float outerMask = smoothstep(0.24, 0.74, radial + (noiseRibbon - 0.5) * 0.18);
    sky = mix(sky, auraCol, outerMask * 0.9);

    vec3 sunDir = normalize(vec3(0.28, 0.42, -0.86));
    float sunAmt = max(dot(dir, sunDir), 0.0);
    sky += creamSun * pow(sunAmt, 14.0) * 0.16;

    // Painterly sunlit soft clouds catching gentle peach-amber undersides without overexposure
    if (dir.y > -0.14) {
      vec2 cloudUv = dir.xz / (max(dir.y, 0.06) + 0.25);
      cloudUv = cloudUv * 0.65 + vec2(uTime * 0.022, -uTime * 0.012);
      float n1 = fbm(cloudUv);
      float n2 = fbm(cloudUv * 2.2 - vec2(uTime * 0.014, 0.0));
      float cloud = smoothstep(0.44, 0.76, n1 * 0.68 + n2 * 0.32);
      float horizonFade = smoothstep(-0.10, 0.30, dir.y);
      vec3 cloudColor = mix(vec3(0.95, 0.84, 0.83), vec3(0.96, 0.94, 0.90), pow(sunAmt, 2.0) * 0.4 + 0.45);
      sky = mix(sky, cloudColor, cloud * horizonFade * 0.62);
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
    <mesh scale={[520, 520, 520]} frustumCulled={false}>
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
