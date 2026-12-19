import * as THREE from 'three';
import type { Tissue } from './bodyParts';
import { DEEP } from './meshSection';

/** Number the shader uses for each kind of tissue. */
export const TISSUE_CODES: Record<Tissue, number> = { organ: 0, muscle: 1, bone: 2, skin: 3, hollow: 4 };

/**
 * Material for the flat faces of the cross-section.
 *
 * Every part keeps its own colour, with a fine texture that says what it is
 * made of: spongy bone inside a dense outer layer, muscle in bundles, a dark
 * space inside hollow organs, a faint grain elsewhere. The texture fades out
 * when it would be too small to see.
 *
 * Attributes: `tint` (sRGB colour and tissue code), `depth` (cm inside the
 * outline, or DEEP away from it). Positions are in cm, so patterns keep their
 * real size.
 */
export function createCutFaceMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uFill: { value: 1 } }]),
    vertexShader: /* glsl */ `
      attribute vec4 tint;
      attribute float depth;
      varying vec4 vTint;
      varying float vDepth;
      varying vec2 vPoint;
      #include <fog_pars_vertex>
      void main() {
        vTint = tint;
        vDepth = depth;
        vPoint = position.xy;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */ `
      uniform float uFill;
      varying vec4 vTint;
      varying float vDepth;
      varying vec2 vPoint;
      #include <common>
      #include <fog_pars_fragment>

      float random(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      // Irregular cells: 0 on the wall between two cells, larger inside them.
      float cells(vec2 p) {
        vec2 cell = floor(p);
        vec2 at = fract(p);
        float nearest = 8.0;
        float second = 8.0;
        for (int y = -1; y <= 1; y++) {
          for (int x = -1; x <= 1; x++) {
            vec2 g = vec2(float(x), float(y));
            vec2 seed = vec2(random(cell + g), random(cell + g + 17.3));
            float d = length(g + seed - at);
            if (d < nearest) { second = nearest; nearest = d; }
            else if (d < second) { second = d; }
          }
        }
        return second - nearest;
      }

      void main() {
        vec3 base = pow(vTint.rgb, vec3(2.2));
        float tissue = floor(vTint.a * 255.0 + 0.5);
        float pixel = max(length(dFdx(vPoint)), length(dFdy(vPoint))); // cm
        vec3 color = base;

        if (tissue == ${TISSUE_CODES.bone}.0) {
          float wall = 1.0 - smoothstep(0.04, 0.26, cells(vPoint * 6.0));
          wall = mix(wall, 0.55, smoothstep(0.025, 0.08, pixel));
          vec3 spongy = mix(vec3(0.42, 0.16, 0.10), base, 0.35 + 0.65 * wall);
          float dense = 1.0 - smoothstep(0.1, 0.24, vDepth);
          color = mix(spongy, base * 1.08, dense);
        } else if (tissue == ${TISSUE_CODES.muscle}.0) {
          float wall = 1.0 - smoothstep(0.0, 0.16, cells(vPoint * vec2(6.0, 5.0)));
          wall = mix(wall, 0.25, smoothstep(0.02, 0.07, pixel));
          color = mix(base * 0.86, base * 1.12 + 0.02, wall);
        } else if (tissue == ${TISSUE_CODES.skin}.0) {
          color *= vec3(0.66, 0.58, 0.54);
        } else if (tissue == ${TISSUE_CODES.hollow}.0 && vDepth > ${DEEP / 2}.0) {
          color *= 0.14;
        } else {
          float grain = smoothstep(0.0, 0.35, cells(vPoint * 7.0)) - 0.7;
          color *= 1.0 + 0.22 * grain * (1.0 - smoothstep(0.02, 0.06, pixel));
        }

        // A line round every part, at least about one pixel wide. The skin is
        // made of panels, and lines would show where they meet.
        float width = max(0.035, pixel * 0.9);
        float line = 1.0 - smoothstep(width - pixel * 0.5, width + pixel * 0.5, vDepth);
        if (tissue == ${TISSUE_CODES.skin}.0) line = 0.0;
        color = mix(color, base * 0.3, line * 0.8);

        gl_FragColor = vec4(color, mix(uFill, 1.0, line));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
    fog: true,
    side: THREE.DoubleSide,
    depthWrite: false, // parts overlap, so they are painted in order instead
  });
}
