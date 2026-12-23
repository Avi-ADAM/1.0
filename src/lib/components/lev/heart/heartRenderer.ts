/**
 * Draws the heart: its faceted body here, and the gold and the diamonds with the
 * stage it shares with the crown on `/me` (`components/gold/stage.ts`).
 */
import { BLEED, COMMON, createStage, MAX_GEMS, PERSPECTIVE, PROJECT, STUDIO, type GemFrame } from '../../gold/stage.js';
import {
  buildGoldwork,
  buildHeart,
  CROWN,
  HEART_STRIDE,
  PORTRAIT,
  VIEW_H,
  VIEW_W
} from './heartGeometry.js';

export { BLEED, PERSPECTIVE, type GemFrame };

export type HeartFrame = {
  /** Radians, as CSS `rotateX` / `rotateY`. */
  rx: number;
  ry: number;
  /** 0..1, the heartbeat's swell. */
  beat: number;
  /** The light a beat or a tap sends across the facets. */
  wave: { x: number; y: number; radius: number; power: number };
  /** Where the light comes from, -1..1 on each axis. */
  light: { x: number; y: number };
  /** The crown's own scale, 1 at rest. */
  crown: number;
  gems: GemFrame[];
};

/** The beat's scale on each axis; the HTML layer applies the same `scale3d`. */
export const beatScale = (beat: number) => ({ xy: 1 + beat * 0.035, z: 1 + beat * 0.22 });

const HEART_VS = COMMON + PROJECT + /* glsl */ `
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aFace;
layout(location=2) in vec3 aSoft;
layout(location=3) in float aGrad;
layout(location=4) in vec2 aMid;
uniform float uSide;
out vec3 vPos; out vec3 vFace; out vec3 vSoft; out vec3 vEdge; out vec2 vObj;
out float vGrad;
flat out vec2 vMid;
void main() {
  vec3 flip = vec3(1.0, 1.0, uSide);
  vec3 p = uRot * (aPos * flip * uScale);
  int k = gl_VertexID % 3;
  vEdge = vec3(k == 0, k == 1, k == 2);
  vPos = p; vObj = aPos.xy; vGrad = aGrad; vMid = aMid;
  vFace = uRot * (aFace * flip);
  vSoft = uRot * (aSoft * flip);
  gl_Position = project(p);
}`;

const HEART_FS = COMMON + STUDIO + /* glsl */ `
in vec3 vPos; in vec3 vFace; in vec3 vSoft; in vec3 vEdge; in vec2 vObj;
in float vGrad;
flat in vec2 vMid;
uniform vec4 uWave;
uniform vec3 uHole;
uniform vec4 uCrown;
uniform vec3 uBed[MAX_GEMS];
uniform int uBeds;
out vec4 frag;
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  if (distance(vObj, uHole.xy) < uHole.z) discard;
  vec3 v = normalize(vec3(0.0, 0.0, PERSP) - vPos);
  float tone = hash(floor(vMid));

  // Distance to the nearest seam in pixels: the bevel is a line, at any size.
  vec3 px = vEdge / fwidth(vEdge);
  float seam = min(px.x, min(px.y, px.z));
  float bevel = 1.0 - smoothstep(0.6, 2.2, seam);
  vec3 n = normalize(mix(normalize(vFace), normalize(vSoft), bevel * 0.9));

  vec3 gold = mix(vec3(1.0, 0.74, 0.16), vec3(1.0, 0.86, 0.40), tone);
  vec3 pink = mix(vec3(0.94, 0.02, 0.48), vec3(1.0, 0.22, 0.62), tone);
  float t = smoothstep(0.18, 0.86, vGrad + (tone - 0.5) * 0.4);
  vec3 base = mix(gold, pink, t);
  // Gold falls into amber and pink into wine. Plain darkening would turn both
  // to mud, and the heart would look dirty on the side away from the light.
  vec3 deep = mix(vec3(0.95, 0.58, 0.17), vec3(0.64, 0.0, 0.37), t);

  float diff = max(dot(n, normalize(uLight)), 0.0);
  vec3 r = reflect(-v, n);
  float fres = pow(1.0 - max(dot(n, v), 0.0), 3.0);
  vec3 col = mix(deep, base, smoothstep(0.12, 0.88, diff)) * (0.72 + 0.34 * diff);
  col += base * studio(r) * 0.15;
  col += mix(vec3(1.0, 0.45, 0.70), vec3(1.0, 0.85, 0.55), t) * fres * 0.38;
  float glint = pow(max(dot(n, normalize(normalize(uLight) + v)), 0.0), 220.0);
  col += vec3(1.0, 0.95, 0.85) * glint * (0.25 + 0.75 * tone);
  col += vec3(1.0, 0.82, 0.62) * bevel * (0.02 + 0.20 * diff * diff);

  // The wave lights whole facets, so it hops from scale to scale.
  float ring = 1.0 - smoothstep(0.0, 70.0, abs(distance(vMid, uWave.xy) - uWave.z));
  col += (base * 0.7 + vec3(1.0, 0.62, 0.75) * 0.45) * ring * uWave.w * (0.45 + 0.75 * tone);

  // Set the ring into the body instead of on top of it.
  float well = smoothstep(uHole.z + 44.0, uHole.z + 6.0, distance(vObj, uHole.xy));
  col *= 1.0 - 0.42 * well;
  // The same for every diamond: a soft shadow just below the stone.
  float bed = 0.0;
  for (int i = 0; i < uBeds; i++) {
    vec2 d = (vObj - uBed[i].xy - vec2(5.0, 11.0)) / vec2(1.0, 0.78);
    bed = max(bed, 1.0 - smoothstep(uBed[i].z * 0.55, uBed[i].z * 1.55, length(d)));
  }
  // And one for the crown, which stands further out and throws a wider one.
  vec2 under = max(abs(vObj - uCrown.xy - vec2(5.0, 12.0)) - uCrown.zw, 0.0);
  bed = max(bed, 1.0 - smoothstep(0.0, 24.0, length(under)));
  col = mix(col, deep * 0.42, bed * 0.62);
  frag = vec4(col, 1.0);
}`;

export type HeartRenderer = {
  /** Backing size in device pixels. */
  resize(width: number, height: number): void;
  draw(frame: HeartFrame): void;
  destroy(): void;
};

/** `null` where the browser has no WebGL2; the caller shows the flat heart. */
export function createHeartRenderer(canvas: HTMLCanvasElement): HeartRenderer | null {
  const stage = createStage(canvas, { w: VIEW_W, h: VIEW_H });
  const heartP = stage?.program(HEART_VS, HEART_FS);
  if (!stage || !heartP) return null;

  const { gl } = stage;
  const heart = stage.mesh(buildHeart(), HEART_STRIDE, [3, 3, 3, 1, 2]);
  const goldwork = buildGoldwork();
  const gold = stage.goldwork(goldwork.data);

  return {
    resize: stage.resize,

    draw({ rx, ry, beat, wave, light, crown, gems }) {
      stage.begin({ rx, ry, light, scale: beatScale(beat) });

      const at = stage.use(heartP);
      gl.uniform4f(at.uWave, wave.x, wave.y, wave.radius, wave.power);
      gl.uniform4f(
        at.uCrown,
        CROWN.x,
        CROWN.y + (CROWN.top + CROWN.bottom) / 2,
        (CROWN.half - 14) * crown,
        ((CROWN.bottom - CROWN.top) / 2 - 8) * crown
      );
      const beds = gems.slice(0, MAX_GEMS).flatMap((g) => [g.x, g.y, g.r]);
      gl.uniform1i(at.uBeds, beds.length / 3);
      if (beds.length) gl.uniform3fv(at.uBed, beds);
      gl.bindVertexArray(heart.vao);
      const hole = PORTRAIT.r + PORTRAIT.ring * 0.6;
      // The shallow back only closes the silhouette when the heart leans. Its
      // hole is wider, or its rim would show through the front one, over the photo.
      for (const [side, radius] of [
        [-0.45, hole + 90],
        [1, hole]
      ]) {
        gl.uniform1f(at.uSide, side);
        gl.uniform3f(at.uHole, PORTRAIT.x, PORTRAIT.y, radius);
        gl.drawArrays(gl.TRIANGLES, 0, heart.count);
      }

      gold([{ from: 0 }, { from: goldwork.crownFrom, x: CROWN.x, y: CROWN.y, grow: crown }]);
      stage.gems(gems);
    },

    destroy: stage.destroy
  };
}
