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
      dof.target.copy(focusVec.current);
      // Blur background buildings into soft bokeh at Stop 0 too, and even stronger when zoomed in
      const zoomed = scrollProgressRef.current > 0.05;
      const targetRange = zoomed ? 1.15 : 4.2;
      const targetBokeh = zoomed ? 11.5 : 5.8;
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
        focusRange={4.2}
        bokehScale={5.8}
        height={720}
      />
      <Bloom
        intensity={0.55}
        luminanceThreshold={0.78}
        luminanceSmoothing={0.3}
        mipmapBlur
      />
      <HueSaturation saturation={0.32} />
      <BrightnessContrast brightness={-0.02} contrast={0.15} />
      <Vignette offset={0.34} darkness={0.34} />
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
          dpr={[1, 2]}
          camera={{
            position: SIGN_STOPS[0].camera.desktop.position,
            fov: SIGN_STOPS[0].camera.desktop.fov,
            near: 0.1,
            far: 720,
          }}
          gl={{
            antialias: true,
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.02,
            powerPreference: 'high-performance',
          }}
        >
          <Suspense fallback={null}>
            <fogExp2 attach="fog" args={['#93d5ff', 0.0016]} />
            <ambientLight intensity={0.65} color="#dbeafe" />
            <hemisphereLight args={['#38bdf8', '#22c55e', 0.85]} />
            <directionalLight
              position={[14, 22, 12]}
              intensity={2.6}
              color="#fff4d6"
              castShadow
              shadow-mapSize={[1024, 1024]}
            />
            <directionalLight position={[-12, 8, -10]} intensity={1.1} color="#38bdf8" />
            <directionalLight position={[6, 4, -14]} intensity={0.9} color="#c084fc" />

            <Environment resolution={128}>
              <Lightformer
                form="rect"
                intensity={2.5}
                color="#bae6fd"
                scale={[22, 10, 1]}
                position={[0, 14, 0]}
                rotation={[Math.PI / 2, 0, 0]}
              />
              <Lightformer
                form="circle"
                intensity={3.5}
                color="#fff3d6"
                scale={[9, 9, 1]}
                position={[12, 12, -10]}
              />
              <Lightformer
                form="rect"
                intensity={1.5}
                color="#c084fc"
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
