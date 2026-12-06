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

    if (dofRef.current && dofRef.current.target) {
      const dof = dofRef.current;
      const zoomed = scrollProgressRef.current > 0.05;
      // Keep both signpost rig (z=0..0.4) AND behind-the-pole Spiral Flux Carousel (z=-2.3..-7.5) tack-sharp while blurring distant glowing city
      focusVec.current.z = zoomed ? -1.4 : -2.6;
      dof.target.copy(focusVec.current);
      const targetRange = zoomed ? 10.5 : 12.5;
      const targetBokeh = zoomed ? 10.5 : 9.4;
      const rangeUniform = dof.circleOfConfusionMaterial.uniforms.focusRange;
      rangeUniform.value = THREE.MathUtils.lerp(rangeUniform.value, targetRange, damp);
      dof.bokehScale = THREE.MathUtils.lerp(dof.bokehScale, targetBokeh, damp);
    }
  });

  return (
    <EffectComposer multisampling={4}>
      <DepthOfField
        ref={dofRef}
        target={SIGN_STOPS[0].signFocus}
        focusRange={12.5}
        bokehScale={9.4}
        height={1080}
      />
      <Bloom
        intensity={0.58}
        luminanceThreshold={0.84}
        luminanceSmoothing={0.28}
        mipmapBlur
      />
      <HueSaturation saturation={0.18} />
      <BrightnessContrast brightness={-0.01} contrast={0.12} />
      <Vignette offset={0.34} darkness={0.26} />
    </EffectComposer>
  );
}

export function PortfolioCanvas({ scrollProgressRef, isMobile, motionEnabled, onSelectStop, onWebGLError }) {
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
            near: 0.1,
            far: 1500,
          }}
          gl={{
            antialias: true,
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.04,
            powerPreference: 'high-performance',
            precision: 'highp',
          }}
        >
          <Suspense fallback={null}>
            <fogExp2 attach="fog" args={['#93d5ff', 0.0009]} />
            <ambientLight intensity={0.68} color="#dbeafe" />
            <hemisphereLight args={['#38bdf8', '#22c55e', 0.88]} />
            <directionalLight
              position={[14, 22, 12]}
              intensity={2.75}
              color="#fff4d6"
              castShadow
              shadow-mapSize={[2048, 2048]}
              shadow-bias={-0.0003}
              shadow-camera-left={-12}
              shadow-camera-right={12}
              shadow-camera-top={12}
              shadow-camera-bottom={-12}
            />
            <directionalLight position={[-12, 8, -10]} intensity={1.15} color="#fb923c" />
            <directionalLight position={[6, 4, -14]} intensity={0.95} color="#c084fc" />

            <Environment resolution={256}>
              <Lightformer
                form="rect"
                intensity={2.4}
                color="#bae6fd"
                scale={[22, 10, 1]}
                position={[0, 14, 0]}
                rotation={[Math.PI / 2, 0, 0]}
              />
              <Lightformer
                form="circle"
                intensity={3.6}
                color="#ffedd5"
                scale={[9, 9, 1]}
                position={[12, 12, -10]}
              />
              <Lightformer
                form="rect"
                intensity={1.5}
                color="#fb7185"
                scale={[20, 10, 1]}
                position={[-14, 4, -8]}
                rotation={[0, Math.PI / 2, 0]}
              />
              <Lightformer
                form="rect"
                intensity={1.4}
                color="#38bdf8"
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
