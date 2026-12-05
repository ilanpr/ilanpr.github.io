import { describe, expect, it } from 'vitest';
import { SIGN_STOPS } from '../src/data/portfolioData.js';
import { computeCameraState } from '../src/scene/cameraRig.js';

describe('computeCameraState', () => {
  it('returns the exact hero low-angle state at progress 0', () => {
    const state = computeCameraState(SIGN_STOPS, 0, false);
    expect(state.activeIndex).toBe(0);
    expect(state.position).toEqual(SIGN_STOPS[0].camera.desktop.position);
    expect(state.target).toEqual(SIGN_STOPS[0].camera.desktop.target);
    expect(state.focusDistance).toBe(SIGN_STOPS[0].focusDistance);
  });

  it('clamps out-of-range progress values cleanly', () => {
    const low = computeCameraState(SIGN_STOPS, -0.4, false);
    const high = computeCameraState(SIGN_STOPS, 1.8, false);
    expect(low.activeIndex).toBe(0);
    expect(high.activeIndex).toBe(SIGN_STOPS.length - 1);
    expect(high.position).toEqual(SIGN_STOPS[SIGN_STOPS.length - 1].camera.desktop.position);
  });

  it('uses mobile camera framing when isMobile is true', () => {
    const state = computeCameraState(SIGN_STOPS, 0, true);
    expect(state.position).toEqual(SIGN_STOPS[0].camera.mobile.position);
    expect(state.fov).toBe(SIGN_STOPS[0].camera.mobile.fov);
  });

  it('interpolates smoothly between stops at fractional progress', () => {
    const state = computeCameraState(SIGN_STOPS, 0.5, false);
    expect(state.focusDistance).toBeGreaterThan(4);
    expect(state.focusDistance).toBeLessThan(9);
  });
});
