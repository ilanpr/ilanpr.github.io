import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { SHOWCASE_CARDS, SIGN_STOPS } from '../data/portfolioData.js';

const POPPED_SLOTS = {
  1: { x: -1.45, y: 4.46, z: 1.18, rotY: 0.14 },
  2: { x: 0.55, y: 3.38, z: 1.18, rotY: -0.18 },
  3: { x: -0.15, y: 2.52, z: 1.18, rotY: 0.08 },
  4: { x: 0.45, y: 1.72, z: 1.18, rotY: -0.16 },
  5: { x: 0.55, y: 2.72, z: 1.18, rotY: -0.16 },
};

const cardVertexShader = /* glsl */ `
  uniform float uWarp;
  uniform float uSideSign;
  uniform float uTime;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec3 pos = position;
    // Cylindrical Axle Bloom warp along horizontal span when orbiting in carousel; flattens smoothly to 0 on pop-in
    float bend = (pos.x * pos.x) * 0.085 * uWarp;
    float wave = sin(pos.x * 1.15 + uTime * 1.1 + uSideSign) * 0.07 * uWarp;
    pos.z -= bend - wave;
    pos.y += (uv.x - 0.5) * uSideSign * 0.34 * uWarp;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const cardFragmentShader = /* glsl */ `
  uniform sampler2D uMap;
  varying vec2 vUv;
  void main() {
    // Soft rounded card mask on UV edges
    vec2 d = abs(vUv - 0.5) - vec2(0.455, 0.445);
    float dist = length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
    if (dist > 0.04) discard;
    vec4 tex = texture2D(uMap, vUv);
    gl_FragColor = tex;
  }
`;

function createCardCompositeTexture(card, loadedImg = null) {
  const w = 512;
  const h = 352;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  // Crisp satin matte gallery frame below bloom threshold
  ctx.fillStyle = '#dde3ec';
  ctx.beginPath();
  ctx.roundRect(0, 0, w, h, 26);
  ctx.fill();

  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.roundRect(14, 14, w - 28, h - 90, 18);
  ctx.fill();

  if (loadedImg) {
    const imgRatio = loadedImg.width / Math.max(1, loadedImg.height);
    const areaW = w - 28;
    const areaH = h - 90;
    const areaRatio = areaW / areaH;
    let drawW = areaW;
    let drawH = areaH;
    let dx = 14;
    let dy = 14;

    if (imgRatio > areaRatio) {
      drawH = areaW / imgRatio;
      dy = 14 + (areaH - drawH) * 0.5;
    } else {
      drawW = areaH * imgRatio;
      dx = 14 + (areaW - drawW) * 0.5;
    }

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(14, 14, areaW, areaH, 18);
    ctx.clip();
    ctx.drawImage(loadedImg, dx, dy, drawW, drawH);
    ctx.restore();
  } else {
    const grad = ctx.createLinearGradient(14, 14, w - 14, h - 76);
    grad.addColorStop(0, '#1e293b');
    grad.addColorStop(1, card.accent);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(14, 14, w - 28, h - 90, 18);
    ctx.fill();
  }

  ctx.fillStyle = card.accent;
  ctx.beginPath();
  ctx.roundRect(22, h - 56, 10, 26, 5);
  ctx.fill();

  ctx.fillStyle = '#0f172a';
  ctx.font = '700 23px "Allo", "Space Grotesk", system-ui, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(card.title, 42, h - 50);

  ctx.fillStyle = '#334155';
  ctx.font = '600 15px "Allo", "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(card.subtitle, 42, h - 25);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function ProjectCarousel3D({ scrollProgressRef, motionEnabled = true, onSelectStop }) {
  const cardRefs = useRef([]);
  const matRefs = useRef([]);

  const textures = useMemo(() => {
    return SHOWCASE_CARDS.map((card) => createCardCompositeTexture(card, null));
  }, []);

  const materials = useMemo(() => {
    return SHOWCASE_CARDS.map((_, idx) => {
      const norm = idx - (SHOWCASE_CARDS.length - 1) / 2;
      return new THREE.ShaderMaterial({
        vertexShader: cardVertexShader,
        fragmentShader: cardFragmentShader,
        uniforms: {
          uMap: { value: textures[idx] },
          uWarp: { value: 1.0 },
          uSideSign: { value: norm },
          uTime: { value: 0 },
        },
        side: THREE.DoubleSide,
      });
    });
  }, [textures]);

  useEffect(() => {
    let cancelled = false;
    SHOWCASE_CARDS.forEach((card, idx) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        if (cancelled) return;
        const fresh = createCardCompositeTexture(card, img);
        textures[idx].image = fresh.image;
        textures[idx].needsUpdate = true;
      };
      img.src = card.image;
    });
    return () => {
      cancelled = true;
    };
  }, [textures]);

  const count = SHOWCASE_CARDS.length;

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const progress = scrollProgressRef?.current ?? 0;
    const activeIndex = Math.round(progress * (SIGN_STOPS.length - 1));
    const damp = motionEnabled ? 1 - Math.exp(-5.4 * delta) : 1;

    const poppedIdx = activeIndex > 0 ? SHOWCASE_CARDS.findIndex((c) => c.stopIndex === activeIndex) : -1;

    for (let i = 0; i < count; i++) {
      const mesh = cardRefs.current[i];
      const mat = matRefs.current[i];
      if (!mesh || !mat) continue;

      // Raised right into middle of screen behind the pole & in front of city, BIG BIG edge-to-edge Flex Carousel with curved Axle Bloom warp
      const norm = i - (count - 1) / 2;
      const slotX = norm * 4.2;
      const slotZ = -5.6 - Math.abs(norm) * 0.8;
      const floatY = motionEnabled ? Math.sin(t * 0.9 + i * 0.85) * 0.16 : 0;
      const slotY = 6.35 + floatY;
      const slotRotY = -norm * 0.14;
      const slotRotZ = -norm * 0.045;

      const isPopped = i === poppedIdx;
      const popSlot = POPPED_SLOTS[activeIndex];

      // When zoomed in or clicked, un-warp flat & move IN FRONT of the pole (z = +1.35) toward camera view
      const targetX = isPopped && popSlot ? popSlot.x : slotX;
      const targetY = isPopped && popSlot ? popSlot.y : slotY;
      const targetZ = isPopped && popSlot ? popSlot.z : slotZ;
      const targetScale = isPopped ? 0.34 : 1.02;
      const targetRotY = isPopped && popSlot ? popSlot.rotY : slotRotY;
      const targetRotZ = isPopped ? 0 : slotRotZ;
      const targetRotX = isPopped ? 0.14 : 0.05;
      const targetWarp = isPopped ? 0.0 : 1.0;

      mesh.position.x = THREE.MathUtils.lerp(mesh.position.x, targetX, damp);
      mesh.position.y = THREE.MathUtils.lerp(mesh.position.y, targetY, damp);
      mesh.position.z = THREE.MathUtils.lerp(mesh.position.z, targetZ, damp);
      mesh.rotation.y = THREE.MathUtils.lerp(mesh.rotation.y, targetRotY, damp);
      mesh.rotation.z = THREE.MathUtils.lerp(mesh.rotation.z, targetRotZ, damp);
      mesh.rotation.x = THREE.MathUtils.lerp(mesh.rotation.x, targetRotX, damp);
      const nextScale = THREE.MathUtils.lerp(mesh.scale.x, targetScale, damp);
      mesh.scale.setScalar(nextScale);

      mat.uniforms.uWarp.value = THREE.MathUtils.lerp(mat.uniforms.uWarp.value, targetWarp, damp);
      mat.uniforms.uTime.value = motionEnabled ? t : 0;
    }
  });

  return (
    <group name="project-flex-carousel-3d">
      {SHOWCASE_CARDS.map((card, idx) => {
        const norm = idx - (count - 1) / 2;
        const initX = norm * 4.2;
        const initZ = -5.6 - Math.abs(norm) * 0.8;
        const initRotY = -norm * 0.14;
        return (
          <mesh
            key={card.id}
            ref={(el) => {
              cardRefs.current[idx] = el;
              if (el) matRefs.current[idx] = el.material;
            }}
            material={materials[idx]}
            position={[initX, 6.35, initZ]}
            rotation={[0.05, initRotY, -norm * 0.045]}
            scale={1.02}
            onClick={(e) => {
              e.stopPropagation();
              if (onSelectStop) onSelectStop(card.stopIndex);
            }}
          >
            <planeGeometry args={[4.6, 3.16, 28, 12]} />
          </mesh>
        );
      })}
    </group>
  );
}
