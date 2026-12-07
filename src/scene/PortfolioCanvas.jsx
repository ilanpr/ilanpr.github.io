import { Component, Suspense, useEffect, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import {
  Bloom,
  BrightnessContrast,
  DepthOfField,
  EffectComposer,
  HueSaturation,
  Vignette,
} from '@react-three/postprocessing';
import * as THREE from 'three';
import { SIGN_STOPS } from '../data/portfolioData.js';
import { computeCameraState } from './cameraRig.js';
import { CitySkyline } from './CitySkyline.jsx';
import { ProjectCarousel3D } from './ProjectCarousel3D.jsx';
import { SignpostRig } from './SignpostRig.jsx';
import { SkyDome } from './SkyDome.jsx';
import { FisheyeLens } from './FisheyeEffect.jsx';

class CanvasErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch() {
    if (this.props.onError) this.props.onError();
  }

  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

function CameraAndEffects({ scrollProgressRef, isMobile, motionEnabled }) {
  const { camera, pointer } = useThree();
  const targetVec = useRef(new THREE.Vector3(...SIGN_STOPS[0].camera.desktop.target));
  const focusVec = useRef(new THREE.Vector3(...SIGN_STOPS[0].signFocus));
  const desiredPos = useRef(new THREE.Vector3());
  const desiredTarget = useRef(new THREE.Vector3());
  const desiredFocus = useRef(new THREE.Vector3());
  const dofRef = useRef(null);
  const fisheyeRef = useRef(null);

  useFrame((_, delta) => {
    const state = computeCameraState(SIGN_STOPS, scrollProgressRef.current, isMobile);
    const parallaxX = motionEnabled ? pointer.x * 0.16 : 0;
    const parallaxY = motionEnabled ? pointer.y * 0.1 : 0;

    desiredPos.current.set(
      state.position[0] + parallaxX,
      state.position[1] + parallaxY,
      state.position[2]
    );
    desiredTarget.current.set(...state.target);
    desiredFocus.current.set(...state.signFocus);

    const damp = motionEnabled ? 1 - Math.exp(-4.2 * delta) : 1;
    camera.position.lerp(desiredPos.current, damp);
    targetVec.current.lerp(desiredTarget.current, damp);
    focusVec.current.lerp(desiredFocus.current, damp);
    camera.lookAt(targetVec.current);

    if (Math.abs(camera.fov - state.fov) > 0.02) {
      camera.fov = THREE.MathUtils.lerp(camera.fov, state.fov, damp);
      camera.updateProjectionMatrix();
    }

    const zoomed = scrollProgressRef.current > 0.05;

    if (dofRef.current && dofRef.current.target) {
      const dof = dofRef.current;
      // On Overview focus slightly behind the pole (-1.1) so both signs & spiral cards stay crisp; when zoomed lock directly onto state.signFocus
      if (!zoomed) {
        focusVec.current.z = -1.1;
      }
      dof.target.copy(focusVec.current);
      const targetRange = zoomed ? 3.8 : 10.2;
      const targetBokeh = zoomed ? 7.4 : 8.8;
      const rangeUniform = dof.circleOfConfusionMaterial.uniforms.focusRange;
      rangeUniform.value = THREE.MathUtils.lerp(rangeUniform.value, targetRange, damp);
      dof.bokehScale = THREE.MathUtils.lerp(dof.bokehScale, targetBokeh, damp);
    }

    if (fisheyeRef.current) {
      const u = fisheyeRef.current.uniforms.get('uStrength');
      if (u) {
        const targetFisheye = motionEnabled ? (zoomed ? 0.34 : 0.18) : 0.08;
        u.value = THREE.MathUtils.lerp(u.value, targetFisheye, damp);
      }
    }
  });

  return (
    <EffectComposer multisampling={isMobile ? 0 : 2}>
      <DepthOfField
        ref={dofRef}
        target={[0, 5.1, -1.1]}
        focusRange={10.2}
        bokehScale={8.8}
        height={isMobile ? 300 : 400}
      />
      <Bloom
        intensity={0.58}
        luminanceThreshold={0.96}
        luminanceSmoothing={0.32}
        mipmapBlur
      />
      <FisheyeLens ref={fisheyeRef} strength={0.18} />
      <HueSaturation saturation={0.18} />
      <BrightnessContrast brightness={-0.01} contrast={0.08} />
      <Vignette offset={0.38} darkness={0.2} />
    </EffectComposer>
  );
}

export function PortfolioCanvas({
  scrollProgressRef,
  isMobile,
  motionEnabled,
  onSelectStop,
  onWebGLError,
}) {
  const [webglOk, setWebglOk] = useState(true);

  useEffect(() => {
    try {
      const testCanvas = document.createElement('canvas');
      const gl = testCanvas.getContext('webgl2') || testCanvas.getContext('webgl');
      if (!gl) {
        setWebglOk(false);
        if (onWebGLError) onWebGLError();
      }
    } catch {
      setWebglOk(false);
      if (onWebGLError) onWebGLError();
    }
  }, [onWebGLError]);

  if (!webglOk) return null;

  return (
    <CanvasErrorBoundary
      onError={() => {
        setWebglOk(false);
        if (onWebGLError) onWebGLError();
      }}
    >
      <div className="canvas-shell" aria-hidden="true">
        <Canvas
          shadows
          style={{ width: '100%', height: '100%', display: 'block' }}
          dpr={isMobile ? [1, 1.25] : [1, 1.75]}
          camera={{
            position: SIGN_STOPS[0].camera.desktop.position,
            fov: SIGN_STOPS[0].camera.desktop.fov,
            near: 0.45,
            far: 950,
          }}
          gl={{
            antialias: true,
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 0.94,
            powerPreference: 'high-performance',
            precision: 'highp',
          }}
        >
          <Suspense fallback={null}>
            {/* Ultra-light distant haze so skyline hues and bokeh orbs remain vivid */}
            <fogExp2 attach="fog" args={['#93c5fd', 0.00055]} />
            <ambientLight intensity={0.48} color="#eef6ff" />
            <hemisphereLight args={['#a5d8ff', '#e2e8f0', 0.88]} />
            <directionalLight
              position={[12, 20, 14]}
              intensity={1.35}
              color="#fffaf0"
              castShadow
              shadow-mapSize={isMobile ? [768, 768] : [1024, 1024]}
              shadow-bias={-0.0004}
              shadow-camera-left={-12}
              shadow-camera-right={12}
              shadow-camera-top={12}
              shadow-camera-bottom={-12}
            />
            <directionalLight position={[-12, 10, 8]} intensity={0.78} color="#bae6fd" />
            <directionalLight position={[10, 3, -12]} intensity={0.62} color="#f5d0fe" />
            <directionalLight position={[-2.5, 4.5, 16]} intensity={0.62} color="#ffffff" />

            <Environment resolution={128}>
              <Lightformer
                form="rect"
                intensity={1.2}
                color="#ffffff"
                scale={[26, 16, 1]}
                position={[0, 6, 16]}
              />
              <Lightformer
                form="rect"
                intensity={1.35}
                color="#bae6fd"
                scale={[26, 14, 1]}
                position={[0, 16, 0]}
                rotation={[Math.PI / 2, 0, 0]}
              />
              <Lightformer
                form="circle"
                intensity={1.5}
                color="#fef9c3"
                scale={[10, 10, 1]}
                position={[-12, 14, 10]}
              />
              <Lightformer
                form="rect"
                intensity={0.95}
                color="#e9d5ff"
                scale={[20, 10, 1]}
                position={[14, 4, -8]}
                rotation={[0, -Math.PI / 2, 0]}
              />
              <Lightformer
                form="rect"
                intensity={0.85}
                color="#dcfce7"
                scale={[24, 12, 1]}
                position={[0, -8, 0]}
                rotation={[-Math.PI / 2, 0, 0]}
              />
            </Environment>

            <SkyDome motionEnabled={motionEnabled} />
            <CitySkyline motionEnabled={motionEnabled} />
            <ProjectCarousel3D
              scrollProgressRef={scrollProgressRef}
              motionEnabled={motionEnabled}
              onSelectStop={onSelectStop}
            />
            <SignpostRig motionEnabled={motionEnabled} onSelectStop={onSelectStop} />
            <CameraAndEffects
              scrollProgressRef={scrollProgressRef}
              isMobile={isMobile}
              motionEnabled={motionEnabled}
            />
          </Suspense>
        </Canvas>
      </div>
    </CanvasErrorBoundary>
  );
}
