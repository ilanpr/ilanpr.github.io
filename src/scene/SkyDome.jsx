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
  uniform vec2 uPointer;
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

    // Vivid painterly radial sky: warm azure center framed by coral-tangerine, plum & golden shader swirls
    vec3 centerSky = vec3(0.28, 0.68, 0.98);
    vec3 warmCream = vec3(0.96, 0.90, 0.80);
    vec3 vividCoral = vec3(0.94, 0.28, 0.36);
    vec3 richOrange = vec3(0.98, 0.54, 0.18);
    vec3 irisPlum = vec3(0.56, 0.22, 0.84);

    vec2 skyPlane = dir.xy - vec2(uPointer.x * 0.14, 0.24 - uPointer.y * 0.10);
    float radial = length(skyPlane);
    float angle = atan(skyPlane.y, skyPlane.x);
    float swirl = sin(angle * 2.0 + radial * 5.0 - uTime * 0.32) * 0.5 + 0.5;
    float noiseRibbon = fbm(dir.xy * 2.2 + vec2(uTime * 0.032, -uTime * 0.022));

    vec3 sky = mix(warmCream, centerSky, smoothstep(0.02, 0.28, radial));

    vec3 auraCol = mix(vividCoral, richOrange, swirl * 0.68 + noiseRibbon * 0.32);
    auraCol = mix(auraCol, irisPlum, smoothstep(0.10, 0.88, cos(angle - 0.55) * 0.5 + 0.5) * 0.72);

    float outerMask = smoothstep(0.22, 0.68, radial + (noiseRibbon - 0.5) * 0.16);
    sky = mix(sky, auraCol, outerMask * 0.88);

    vec3 sunDir = normalize(vec3(0.28, 0.44, -0.85));
    float sunAmt = max(dot(dir, sunDir), 0.0);
    sky += vec3(1.0, 0.93, 0.82) * pow(sunAmt, 12.0) * 0.16;

    // Soft sunlit clouds drifting gently across upper atmosphere
    if (dir.y > -0.14) {
      vec2 cloudUv = dir.xz / (max(dir.y, 0.07) + 0.26);
      cloudUv = cloudUv * 0.6 + vec2(uTime * 0.018, -uTime * 0.01);
      float n1 = fbm(cloudUv);
      float n2 = fbm(cloudUv * 2.1 - vec2(uTime * 0.012, 0.0));
      float cloud = smoothstep(0.45, 0.78, n1 * 0.66 + n2 * 0.34);
      float horizonFade = smoothstep(-0.08, 0.30, dir.y);
      vec3 cloudColor = mix(vec3(0.95, 0.85, 0.86), vec3(0.98, 0.96, 0.93), pow(sunAmt, 1.8) * 0.45 + 0.5);
      sky = mix(sky, cloudColor, cloud * horizonFade * 0.55);
    }

    gl_FragColor = vec4(sky, 1.0);
  }
`;

export function SkyDome({ motionEnabled = true }) {
  const materialRef = useRef(null);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uPointer: { value: new THREE.Vector2(0, 0) },
    }),
    []
  );

  useFrame(({ pointer }, delta) => {
    if (materialRef.current) {
      const shaderUniforms = materialRef.current.uniforms;
      if (motionEnabled) shaderUniforms.uTime.value += delta;
      shaderUniforms.uPointer.value.x = THREE.MathUtils.damp(
        shaderUniforms.uPointer.value.x,
        pointer.x,
        3.2,
        delta
      );
      shaderUniforms.uPointer.value.y = THREE.MathUtils.damp(
        shaderUniforms.uPointer.value.y,
        pointer.y,
        3.2,
        delta
      );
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
