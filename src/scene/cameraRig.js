function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function smoothstep(t) {
  return t * t * (3 - 2 * t);
}

function lerpVec3(a, b, t) {
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
}

export function computeCameraState(stops, progress, isMobile = false) {
  if (!Array.isArray(stops) || stops.length === 0) {
    throw new Error('SIGN_STOPS must be a non-empty array');
  }

  const clamped = clamp(Number.isFinite(progress) ? progress : 0, 0, 1);
  const maxIndex = stops.length - 1;
  const scaled = clamped * maxIndex;
  const lowerIdx = Math.min(Math.floor(scaled), maxIndex);
  const upperIdx = Math.min(lowerIdx + 1, maxIndex);
  const localT = smoothstep(scaled - lowerIdx);

  const key = isMobile ? 'mobile' : 'desktop';
  const fromStop = stops[lowerIdx];
  const toStop = stops[upperIdx];
  const fromCam = fromStop.camera[key];
  const toCam = toStop.camera[key];

  const fromFocus = fromStop.signFocus || fromCam.target;
  const toFocus = toStop.signFocus || toCam.target;

  return {
    position: lerpVec3(fromCam.position, toCam.position, localT),
    target: lerpVec3(fromCam.target, toCam.target, localT),
    signFocus: lerpVec3(fromFocus, toFocus, localT),
    fov: lerp(fromCam.fov, toCam.fov, localT),
    focusDistance: lerp(fromStop.focusDistance, toStop.focusDistance, localT),
    activeIndex: Math.round(scaled),
  };
}
