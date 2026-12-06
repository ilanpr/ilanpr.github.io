import { forwardRef, useMemo } from 'react';
import { Effect, EffectAttribute } from 'postprocessing';
import { Uniform } from 'three';

const fisheyeFragmentShader = /* glsl */ `
  uniform float uStrength;

  void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
    vec2 centered = uv - 0.5;
    float r2 = dot(centered, centered);
    // Gentle optical barrel curvature without chromatic RGB split so text stays tack-sharp
    float scale = 1.0 - uStrength * 0.14;
    float warp = scale + r2 * uStrength * 1.05;
    vec2 warpedUv = clamp(centered * warp + 0.5, 0.001, 0.999);

    vec4 texel = texture2D(inputBuffer, warpedUv);
    float edgeShade = 1.0 - clamp(r2 * uStrength * 0.22, 0.0, 0.14);
    outputColor = vec4(texel.rgb * edgeShade, texel.a);
  }
`;

class FisheyeEffectImpl extends Effect {
  constructor({ strength = 0.2 } = {}) {
    super('FisheyeEffect', fisheyeFragmentShader, {
      attributes: EffectAttribute.CONVOLUTION,
      uniforms: new Map([['uStrength', new Uniform(strength)]]),
    });
  }
}

export const FisheyeLens = forwardRef(function FisheyeLens({ strength = 0.2 }, ref) {
  const effect = useMemo(() => new FisheyeEffectImpl({ strength }), []);
  return <primitive ref={ref} object={effect} dispose={null} />;
});
