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
      // Keep the entire foreground signpost (z=-0.5..+0.6) tack-sharp with zero CoC ghosting while blurring distant skyline (18m-55m away) into creamy bokeh
      focusVec.current.z = zoomed ? 0.25 : -0.4;
      dof.target.copy(focusVec.current);
      const targetRange = zoomed ? 7.2 : 9.2;
      const targetBokeh = zoomed ? 5.8 : 4.8;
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
    <EffectComposer multisampling={4}>
      <DepthOfField
        ref={dofRef}
        target={SIGN_STOPS[0].signFocus}
        focusRange={9.2}
        bokehScale={4.8}
        height={1080}
      />
      <Bloom
        intensity={0.38}
        luminanceThreshold={1.12}
        luminanceSmoothing={0.24}
        mipmapBlur
      />
      <FisheyeLens ref={fisheyeRef} strength={0.18} />
      <HueSaturation saturation={0.18} />
      <BrightnessContrast brightness={-0.015} contrast={0.1} />
      <Vignette offset={0.34} darkness={0.26} />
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
          dpr={[1.5, 2.5]}
          camera={{
            position: SIGN_STOPS[0].camera.desktop.position,
            fov: SIGN_STOPS[0].camera.desktop.fov,
            near: 0.45,
            far: 950,
          }}
          gl={{
            antialias: true,
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 0.9,
            powerPreference: 'high-performance',
            precision: 'highp',
          }}
        >
          <Suspense fallback={null}>
            <fogExp2 attach="fog" args={['#93c5fd', 0.00085]} />
            <ambientLight intensity={0.36} color="#fff1e6" />
            <hemisphereLight args={['#60a5fa', '#22c55e', 0.52]} />
            <directionalLight
              position={[14, 22, 12]}
              intensity={1.55}
              color="#ffe8b8"
              castShadow
              shadow-mapSize={[2048, 2048]}
              shadow-bias={-0.0004}
              shadow-camera-left={-12}
              shadow-camera-right={12}
              shadow-camera-top={12}
              shadow-camera-bottom={-12}
            />
            <directionalLight position={[-12, 8, -10]} intensity={0.9} color="#fb923c" />
            <directionalLight position={[6, 4, -14]} intensity={0.75} color="#a855f7" />
            {/* Front studio fill light illuminating all signpost faces & engraved lettering from camera side */}
            <directionalLight position={[-3.5, 3.2, 16]} intensity={0.72} color="#fff7ed" />
            <pointLight position={[2.2, 5.2, 7.5]} intensity={3.2} distance={20} decay={1.6} color="#fffbf2" />

            <Environment resolution={256}>
              <Lightformer
                form="rect"
                intensity={1.15}
                color="#fff7ed"
                scale={[22, 14, 1]}
                position={[0, 4, 15]}
              />
              <Lightformer
                form="rect"
                intensity={1.1}
                color="#bae6fd"
                scale={[22, 10, 1]}
                position={[0, 14, 0]}
                rotation={[Math.PI / 2, 0, 0]}
              />
              <Lightformer
                form="circle"
                intensity={1.5}
                color="#ffedd5"
                scale={[9, 9, 1]}
                position={[12, 12, -10]}
              />
              <Lightformer
                form="rect"
                intensity={0.9}
                color="#fb7185"
                scale={[20, 10, 1]}
                position={[-14, 4, -8]}
                rotation={[0, Math.PI / 2, 0]}
              />
              <Lightformer
                form="rect"
                intensity={0.85}
                color="#86efac"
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
