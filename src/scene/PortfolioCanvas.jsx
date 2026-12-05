import { Component, Suspense, useEffect, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import { Bloom, DepthOfField, EffectComposer } from '@react-three/postprocessing';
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
      dofRef.current.target.copy(focusVec.current);
      // Keep the pole tack-sharp at Stop 0 hero, subtle optical blur behind active signs
      const targetFocal = state.activeIndex === 0 ? 0.0025 : 0.009;
      dofRef.current.circleOfConfusionMaterial.uniforms.focalLength.value = THREE.MathUtils.lerp(
        dofRef.current.circleOfConfusionMaterial.uniforms.focalLength.value,
        targetFocal,
        damp
      );
    }
  });

  return (
    <EffectComposer multisampling={4}>
      <DepthOfField
        ref={dofRef}
        target={SIGN_STOPS[0].signFocus}
        focalLength={0.0025}
        bokehScale={3.4}
        height={480}
      />
      <Bloom
        intensity={0.36}
        luminanceThreshold={0.85}
        luminanceSmoothing={0.28}
        mipmapBlur
      />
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
            far: 260,
          }}
          gl={{
            antialias: true,
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.08,
            powerPreference: 'high-performance',
          }}
        >
          <Suspense fallback={null}>
            <fogExp2 attach="fog" args={['#b8e1ff', 0.014]} />
            <ambientLight intensity={0.78} color="#dbeafe" />
            <hemisphereLight args={['#93c5fd', '#e0f2fe', 0.95]} />
            <directionalLight
              position={[12, 18, 10]}
              intensity={2.2}
              color="#fffbeb"
              castShadow
              shadow-mapSize={[1024, 1024]}
            />
            <directionalLight position={[-10, 6, -8]} intensity={0.9} color="#7dd3fc" />

            <Environment resolution={128}>
              <Lightformer
                form="rect"
                intensity={2.2}
                color="#e0f2fe"
                scale={[20, 10, 1]}
                position={[0, 12, 0]}
                rotation={[Math.PI / 2, 0, 0]}
              />
              <Lightformer
                form="circle"
                intensity={3}
                color="#fff7ed"
                scale={[8, 8, 1]}
                position={[10, 10, -10]}
              />
              <Lightformer
                form="rect"
                intensity={1.1}
                color="#60a5fa"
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
