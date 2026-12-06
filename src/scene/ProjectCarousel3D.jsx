import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { PROJECTS, SHOWCASE_CARDS, SIGN_STOPS } from '../data/portfolioData.js';

// Expand showcase into 8 sleek frameless spiral tiles using real portfolio artwork
const SPIRAL_CARDS = [
  ...SHOWCASE_CARDS,
  {
    id: 'spiral-risprof',
    title: 'Risprof Center',
    subtitle: 'Editorial Visual',
    image: PROJECTS.design[2].thumb,
    stopIndex: 3,
    accent: '#0ea5e9',
  },
  {
    id: 'spiral-hardware',
    title: 'USB-C Hardware Study',
    subtitle: 'Product Visual',
    image: PROJECTS.design[3].thumb,
    stopIndex: 2,
    accent: '#8b5cf6',
  },
];

const cardVertexShader = /* glsl */ `
  uniform float uCurve;
  uniform float uTilt;
  uniform float uTime;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec3 pos = position;
    // Smooth cylindrical Spiral Flux wrap + subtle fluid ribbon twist
    float curveZ = (pos.x * pos.x) * 0.095 * uCurve;
    float fluxWave = sin(pos.x * 0.9 + uTime * 0.85) * 0.055 * uCurve;
    pos.z -= curveZ - fluxWave;
    pos.y += (uv.x - 0.5) * uTilt * 0.36;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const cardFragmentShader = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uOpacity;
  varying vec2 vUv;
  void main() {
    // Sleek borderless rounded corners
    vec2 d = abs(vUv - 0.5) - vec2(0.462, 0.452);
    float dist = length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
    if (dist > 0.036) discard;
    float edgeSoft = 1.0 - smoothstep(0.030, 0.036, dist);
    vec4 tex = texture2D(uMap, vUv);
    gl_FragColor = vec4(tex.rgb, tex.a * uOpacity * edgeSoft);
  }
`;

function createEditorialTileTexture(card, index, loadedImg = null) {
  const w = 512;
  const h = 640;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  // Rich dark studio canvas backdrop (zero glowing white polaroid frame)
  const bgGrad = ctx.createLinearGradient(0, 0, w, h);
  bgGrad.addColorStop(0, '#0f172a');
  bgGrad.addColorStop(1, '#1e293b');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, w, h);

  if (loadedImg) {
    // Full-bleed cover crop so each card reads as pure studio artwork
    const imgRatio = loadedImg.width / Math.max(1, loadedImg.height);
    const tileRatio = w / h;
    let drawW = w;
    let drawH = h;
    let dx = 0;
    let dy = 0;

    if (imgRatio > tileRatio) {
      drawW = h * imgRatio;
      dx = (w - drawW) * 0.5;
    } else {
      drawH = w / imgRatio;
      dy = (h - drawH) * 0.5;
    }

    ctx.drawImage(loadedImg, dx, dy, drawW, drawH);
  } else {
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#1e293b');
    grad.addColorStop(1, card.accent);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }

  // Subtle bottom editorial scrim (never blooming white)
  const scrim = ctx.createLinearGradient(0, h * 0.58, 0, h);
  scrim.addColorStop(0, 'rgba(10, 14, 24, 0)');
  scrim.addColorStop(0.65, 'rgba(10, 14, 24, 0.62)');
  scrim.addColorStop(1, 'rgba(10, 14, 24, 0.88)');
  ctx.fillStyle = scrim;
  ctx.fillRect(0, h * 0.55, w, h * 0.45);

  // Subtle top-left editorial index numeral
  const idxText = String(index + 1).padStart(2, '0');
  ctx.fillStyle = 'rgba(10, 14, 24, 0.52)';
  ctx.beginPath();
  ctx.roundRect(24, 24, 56, 34, 17);
  ctx.fill();
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '700 17px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(idxText, 52, 42);

  // Crisp editorial caption directly on lower scrim
  ctx.textAlign = 'left';
  ctx.fillStyle = '#f1f5f9';
  ctx.font = '700 28px "Allo", "Space Grotesk", system-ui, sans-serif';
  ctx.fillText(card.title, 28, h - 64);

  ctx.fillStyle = 'rgba(226, 232, 240, 0.8)';
  ctx.font = '600 17px "Allo", "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(card.subtitle, 28, h - 32);

  // Hairline glass edge bevel
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(4, 4, w - 8, h - 8, 22);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function ProjectCarousel3D({ scrollProgressRef, motionEnabled = true, onSelectStop }) {
  const cardRefs = useRef([]);
  const matRefs = useRef([]);
  const spiralAngleRef = useRef(0);

  const textures = useMemo(() => {
    return SPIRAL_CARDS.map((card, idx) => createEditorialTileTexture(card, idx, null));
  }, []);

  const materials = useMemo(() => {
    return SPIRAL_CARDS.map((_, idx) => {
      return new THREE.ShaderMaterial({
        vertexShader: cardVertexShader,
        fragmentShader: cardFragmentShader,
        transparent: true,
        depthWrite: true,
        uniforms: {
          uMap: { value: textures[idx] },
          uCurve: { value: 1.0 },
          uTilt: { value: 0.0 },
          uTime: { value: 0 },
          uOpacity: { value: 1.0 },
        },
        side: THREE.DoubleSide,
      });
    });
  }, [textures]);

  useEffect(() => {
    let cancelled = false;
    SPIRAL_CARDS.forEach((card, idx) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        if (cancelled) return;
        const fresh = createEditorialTileTexture(card, idx, img);
        textures[idx].image = fresh.image;
        textures[idx].needsUpdate = true;
      };
      img.src = card.image;
    });
    return () => {
      cancelled = true;
    };
  }, [textures]);

  const count = SPIRAL_CARDS.length;

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const damp = motionEnabled ? 1 - Math.exp(-5.0 * delta) : 1;

    // Continuous fluid spiral flux motion behind the pole across both overview and every zoomed signpost stop
    if (motionEnabled) {
      spiralAngleRef.current += delta * 0.24;
    }

    const basePhase = spiralAngleRef.current;

    for (let i = 0; i < count; i++) {
      const mesh = cardRefs.current[i];
      const mat = matRefs.current[i];
      if (!mesh || !mat) continue;

      // Signed angle in [-PI, PI] where 0 is the front-of-spiral showcase arc (strictly BEHIND pole at z = -2.3)
      const rawAngle = (i / count) * Math.PI * 2 + basePhase;
      const angle = Math.atan2(Math.sin(rawAngle), Math.cos(rawAngle));
      const frontness = Math.cos(angle);

      // Spiral Flux Helix strictly behind the pole (centerZ = -4.9, radiusZ = 2.6 -> z in [-7.5, -2.3])
      const radiusX = 7.4;
      const radiusZ = 2.6;
      const centerZ = -4.9;
      const helixY = 5.45 + Math.sin(angle) * 2.15 + Math.cos(angle * 2.0) * 0.35;
      const floatY = motionEnabled ? Math.sin(t * 0.85 + i * 0.9) * 0.14 : 0;

      const targetX = Math.sin(angle) * radiusX;
      const targetZ = centerZ + frontness * radiusZ;
      const targetY = helixY + floatY;

      // Tangential spiral orientation with signature diagonal flux cant
      const targetRotY = -angle * 0.52;
      const targetRotZ = Math.cos(angle) * 0.11 - Math.sin(angle) * 0.08;
      const targetRotX = 0.06 + (1 - frontness) * 0.05;

      // Front-arc cards scale generously; rear-arc cards taper softly to evoke an endless 3D spiral ribbon
      const targetScale = 0.72 + Math.max(0, (frontness + 1) * 0.5) * 0.44;
      const targetOpacity = 0.42 + Math.max(0, (frontness + 1) * 0.5) * 0.58;

      mesh.position.x = THREE.MathUtils.lerp(mesh.position.x, targetX, damp);
      mesh.position.y = THREE.MathUtils.lerp(mesh.position.y, targetY, damp);
      mesh.position.z = THREE.MathUtils.lerp(mesh.position.z, targetZ, damp);
      mesh.rotation.y = THREE.MathUtils.lerp(mesh.rotation.y, targetRotY, damp);
      mesh.rotation.z = THREE.MathUtils.lerp(mesh.rotation.z, targetRotZ, damp);
      mesh.rotation.x = THREE.MathUtils.lerp(mesh.rotation.x, targetRotX, damp);
      const nextScale = THREE.MathUtils.lerp(mesh.scale.x, targetScale, damp);
      mesh.scale.setScalar(nextScale);

      mat.uniforms.uCurve.value = THREE.MathUtils.lerp(mat.uniforms.uCurve.value, 1.0, damp);
      mat.uniforms.uTilt.value = THREE.MathUtils.lerp(mat.uniforms.uTilt.value, Math.sin(angle), damp);
      mat.uniforms.uOpacity.value = THREE.MathUtils.lerp(mat.uniforms.uOpacity.value, targetOpacity, damp);
      mat.uniforms.uTime.value = motionEnabled ? t : 0;
    }
  });

  return (
    <group name="spiral-flux-carousel-3d">
      {SPIRAL_CARDS.map((card, idx) => {
        const angle = (idx / count) * Math.PI * 2;
        return (
          <mesh
            key={card.id}
            ref={(el) => {
              cardRefs.current[idx] = el;
              if (el) matRefs.current[idx] = el.material;
            }}
            material={materials[idx]}
            position={[Math.sin(angle) * 7.4, 5.45 + Math.sin(angle) * 2.15, -4.9 + Math.cos(angle) * 2.6]}
            onClick={(e) => {
              e.stopPropagation();
              if (onSelectStop) onSelectStop(card.stopIndex);
            }}
          >
            <planeGeometry args={[2.55, 3.2, 24, 16]} />
          </mesh>
        );
      })}
    </group>
  );
}
