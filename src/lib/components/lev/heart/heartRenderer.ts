/**
 * Draws the heart with WebGL2 directly: six draw calls, no library.
 *
 * three.js is in the repo, but nothing on the lev page loads it, and half a
 * megabyte of engine for one object would undo what replacing the 380KB drawing
 * gained. The renderer holds no clock and no state of its own: `HeartGem.svelte`
 * decides when a frame is worth drawing and says exactly what is in it.
 */
import {
  buildGem,
  buildGoldwork,
  buildHeart,
  CROWN,
  GEM_STRIDE,
  GOLDWORK_STRIDE,
  HEART_STRIDE,
  PORTRAIT,
  VIEW_H,
  VIEW_W
} from './heartGeometry.js';

/** Eye distance in heart units. The HTML layer's CSS `perspective` must match. */
export const PERSPECTIVE = 1900;
/** The canvas is this much larger than the heart's box, for glow and tilt. */
export const BLEED = 1.24;

export type GemFrame = {
  x: number;
  y: number;
  z: number;
  /** Girdle radius, in heart units. */
  r: number;
  spin: number;
  color: readonly [number, number, number];
  /** 0..1: lit from inside, for the hovered and the chosen diamond. */
  glow: number;
  /** 0..1: how present it is; the others step back while one is chosen. */
  live: number;
};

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

const MAX_GEMS = 16;

const COMMON = /* glsl */ `#version 300 es
precision highp float;
uniform mat3 uRot;
uniform vec3 uScale;
uniform vec2 uHalf;
uniform vec3 uLight;
const float PERSP = ${PERSPECTIVE.toFixed(1)};
const float RANGE = 700.0;
#define MAX_GEMS ${MAX_GEMS}
`;

const PROJECT = /* glsl */ `
vec4 project(vec3 p) {
  return vec4(p.x / uHalf.x, -p.y / uHalf.y, RANGE / PERSP - p.z / RANGE, 1.0 - p.z / PERSP);
}
`;

/** A small studio to reflect: wine floor, rose walls, warm ceiling, two lamps. */
const STUDIO = /* glsl */ `
float lamp(vec3 r, vec3 d, float a, float b) { return smoothstep(a, b, dot(r, normalize(d))); }
vec3 studio(vec3 r) {
  float up = 0.5 - r.y * 0.5;
  vec3 c = mix(vec3(0.24, 0.02, 0.12), vec3(1.0, 0.42, 0.66), smoothstep(0.08, 0.55, up));
  c = mix(c, vec3(1.0, 0.9, 0.7), smoothstep(0.5, 0.9, up));
  c += vec3(1.0, 0.97, 0.9) * lamp(r, uLight, 0.86, 0.97) * 1.5;
  c += vec3(1.0, 0.7, 0.85) * lamp(r, vec3(0.8, 0.15, 0.6), 0.88, 0.96) * 0.6;
  return c;
}
`;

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

const GOLDWORK_VS = COMMON + PROJECT + /* glsl */ `
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNormal;
layout(location=2) in vec4 aColor;
uniform vec3 uGrow;
out vec3 vPos; out vec3 vNormal; out vec4 vColor;
void main() {
  vec3 grown = vec3((aPos.xy - uGrow.xy) * uGrow.z + uGrow.xy, aPos.z);
  vec3 p = uRot * (grown * uScale);
  vPos = p; vNormal = uRot * aNormal; vColor = aColor;
  gl_Position = project(p);
}`;

const GOLDWORK_FS = COMMON + STUDIO + /* glsl */ `
in vec3 vPos; in vec3 vNormal; in vec4 vColor;
out vec4 frag;
void main() {
  vec3 v = normalize(vec3(0.0, 0.0, PERSP) - vPos);
  vec3 n = normalize(vNormal);
  if (dot(n, v) < 0.0) n = -n;
  vec3 r = reflect(-v, n);
  float fres = pow(1.0 - max(dot(n, v), 0.0), 3.0);
  if (vColor.a > 1.5) {
    // Glass: only what it adds — a lamp's reflection — over the photo below.
    float shine = lamp(r, vec3(uLight.xy * 1.15, uLight.z), 0.90, 0.99) * 0.38;
    float shade = smoothstep(0.80, 1.0, length(n.xy) * 1.6) * 0.45;
    frag = vec4(vec3(shine), max(shine, shade));
    return;
  }
  float diff = max(dot(n, normalize(uLight)), 0.0);
  vec3 metal = vColor.rgb * (0.16 + 0.34 * diff) + vColor.rgb * studio(r) * 0.92;
  vec3 enamel = vColor.rgb * (0.65 + 0.6 * diff) + studio(r) * (0.05 + 0.4 * fres);
  vec3 col = mix(enamel, metal, vColor.a);
  col += vec3(1.0, 0.95, 0.85) * pow(max(dot(n, normalize(normalize(uLight) + v)), 0.0), 60.0) * 0.7 * vColor.a;
  frag = vec4(col, 1.0);
}`;

const GEM_VS = COMMON + PROJECT + /* glsl */ `
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNormal;
layout(location=2) in vec4 iPlace;
layout(location=3) in vec4 iColor;
layout(location=4) in vec2 iMood;
out vec3 vPos; out vec3 vNormal; out vec3 vCut;
flat out vec4 vColor; flat out vec2 vMood;
const float TILT = 0.62;
void main() {
  float a = iColor.a, c = cos(a), s = sin(a), ct = cos(TILT), st = sin(TILT);
  mat3 spin = mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c);
  mat3 lean = mat3(1.0, 0.0, 0.0, 0.0, ct, -st, 0.0, st, ct);
  mat3 m = uRot * lean * spin;
  vec3 p = uRot * (iPlace.xyz * uScale) + m * (aPos * iPlace.w * uScale.x);
  vPos = p; vNormal = m * aNormal; vCut = aPos; vColor = iColor; vMood = iMood;
  gl_Position = project(p);
}`;

const GEM_FS = COMMON + STUDIO + /* glsl */ `
in vec3 vPos; in vec3 vNormal; in vec3 vCut;
flat in vec4 vColor; flat in vec2 vMood;
uniform float uFar;
out vec4 frag;
// What a cut stone shows inside is its own facets, mirrored: folding the ray
// eight ways round and quantising it gives those hard-edged flashes.
float fire(vec3 q) {
  float a = atan(q.z, q.x);
  float k = abs(fract(a * 1.2732 + q.y * 0.8) - 0.5) * 2.0;
  return smoothstep(0.52, 0.60, k) * 0.6 + smoothstep(0.30, 0.34, fract(q.y * 2.6 + k)) * 0.4;
}
void main() {
  vec3 v = normalize(vec3(0.0, 0.0, PERSP) - vPos);
  vec3 n = normalize(vNormal);
  vec3 tint = vColor.rgb;
  float glow = vMood.x;
  if (uFar > 0.5) {
    vec3 r = reflect(-v, -n);
    vec3 col = tint * (0.35 + 0.55 * studio(r)) + vec3(1.0) * lamp(r, uLight, 0.80, 0.95) * 0.5;
    frag = vec4(col, 1.0) * vMood.y;
    return;
  }
  vec3 r = reflect(-v, n);
  vec3 q = refract(-v, n, 0.42);
  float fres = 0.08 + 0.92 * pow(1.0 - max(dot(n, v), 0.0), 4.0);
  float f = fire(q * 1.5 + vCut * 0.55);
  // White at the crown and the stone's colour at the point, as they were drawn.
  float depth = smoothstep(-0.40, 0.55, vCut.y);
  vec3 bright = mix(mix(vec3(1.0), tint, 0.38), tint * 1.12, depth);
  vec3 dark = tint * tint * mix(0.62, 0.34, depth);
  vec3 col = mix(dark, bright, 0.22 + 0.85 * f) + studio(r) * fres * 0.8;
  // A hint of dispersion: the flash splits into gold and rose.
  col += vec3(1.0, 0.72, 0.35) * fire(q.yzx * 1.7) * 0.12 + vec3(1.0, 0.3, 0.7) * fire(q.zxy * 1.6) * 0.12;
  col += vec3(1.0) * pow(max(dot(n, normalize(normalize(uLight) + v)), 0.0), 40.0) * 1.2;
  // Lit from inside: deeper colour in the dark facets, not a white haze over all
  // of them, which is what would hide the cut on the pale stones.
  col = mix(col, col * mix(vec3(1.0), tint, 0.45) + tint * 0.24 * (1.0 - f), glow);
  float alpha = 0.93;
  frag = vec4(col * alpha, alpha) * vMood.y;
}`;

const GEM_FLOATS = 10;

export type HeartRenderer = {
  /** Backing size in device pixels. */
  resize(width: number, height: number): void;
  draw(frame: HeartFrame): void;
  destroy(): void;
};

/** `null` where the browser has no WebGL2; the caller shows the flat heart. */
export function createHeartRenderer(canvas: HTMLCanvasElement): HeartRenderer | null {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'low-power' });
  if (!gl) return null;

  const program = (vs: string, fs: string) => {
    const p = gl.createProgram()!;
    for (const [type, src] of [
      [gl.VERTEX_SHADER, vs],
      [gl.FRAGMENT_SHADER, fs]
    ] as const) {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      gl.attachShader(p, s);
      gl.deleteShader(s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      const why = (gl.getAttachedShaders(p) ?? []).map((s) => gl.getShaderInfoLog(s)).join('\n');
      throw new Error(`heart shader: ${gl.getProgramInfoLog(p)}\n${why}`);
    }
    const at: Record<string, WebGLUniformLocation | null> = {};
    for (const u of ['uRot', 'uScale', 'uHalf', 'uLight', 'uSide', 'uWave', 'uHole', 'uFar', 'uGrow', 'uCrown', 'uBed', 'uBeds'])
      at[u] = gl.getUniformLocation(p, u);
    return { p, at };
  };

  const mesh = (data: Float32Array, stride: number, sizes: number[]) => {
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    let offset = 0;
    sizes.forEach((size, i) => {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, size, gl.FLOAT, false, stride * 4, offset * 4);
      offset += size;
    });
    return { vao, count: data.length / stride };
  };

  let heartP: ReturnType<typeof program>;
  let goldP: ReturnType<typeof program>;
  let gemP: ReturnType<typeof program>;
  try {
    heartP = program(HEART_VS, HEART_FS);
    goldP = program(GOLDWORK_VS, GOLDWORK_FS);
    gemP = program(GEM_VS, GEM_FS);
  } catch (error) {
    // A lost context fails to link too. Either way the flat heart takes over.
    if (!gl.isContextLost()) console.error(error);
    return null;
  }

  const heart = mesh(buildHeart(), HEART_STRIDE, [3, 3, 3, 1, 2]);
  const goldwork = buildGoldwork();
  const gold = mesh(goldwork.data, GOLDWORK_STRIDE, [3, 3, 4]);
  const gem = mesh(buildGem(), GEM_STRIDE, [3, 3]);
  const instances = new Float32Array(MAX_GEMS * GEM_FLOATS);
  const instanceBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, instanceBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, instances.byteLength, gl.DYNAMIC_DRAW);
  [4, 4, 2].reduce((offset, size, i) => {
    gl.enableVertexAttribArray(2 + i);
    gl.vertexAttribPointer(2 + i, size, gl.FLOAT, false, GEM_FLOATS * 4, offset * 4);
    gl.vertexAttribDivisor(2 + i, 1);
    return offset + size;
  }, 0);
  gl.bindVertexArray(null);

  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.clearColor(0, 0, 0, 0);

  return {
    resize(width, height) {
      if (canvas.width === width && canvas.height === height) return;
      canvas.width = width;
      canvas.height = height;
      gl.viewport(0, 0, width, height);
    },

    draw({ rx, ry, beat, wave, light, crown, gems }) {
      const [cx, sx, cy, sy] = [Math.cos(rx), Math.sin(rx), Math.cos(ry), Math.sin(ry)];
      // rotateX(rx) · rotateY(ry), column by column.
      const rot = [cy, sx * sy, -cx * sy, 0, cx, sx, sy, -sx * cy, cx * cy];
      const s = beatScale(beat);
      const use = ({ p, at }: ReturnType<typeof program>) => {
        gl.useProgram(p);
        gl.uniformMatrix3fv(at.uRot, false, rot);
        gl.uniform3f(at.uScale, s.xy, s.xy, s.z);
        gl.uniform2f(at.uHalf, (VIEW_W * BLEED) / 2, (VIEW_H * BLEED) / 2);
        gl.uniform3f(at.uLight, -0.42 + light.x * 0.7, -0.62 + light.y * 0.6, 0.78);
        return at;
      };

      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);

      let at = use(heartP);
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

      at = use(goldP);
      gl.bindVertexArray(gold.vao);
      gl.uniform3f(at.uGrow, 0, 0, 1);
      gl.drawArrays(gl.TRIANGLES, 0, goldwork.crownFrom);
      gl.uniform3f(at.uGrow, CROWN.x, CROWN.y, crown);
      gl.drawArrays(gl.TRIANGLES, goldwork.crownFrom, gold.count - goldwork.crownFrom);

      if (gems.length) {
        // A cut diamond is convex, so near and far faces sort themselves by
        // winding, and the stones sit in front of everything else: no depth.
        gl.disable(gl.DEPTH_TEST);
        const count = Math.min(gems.length, MAX_GEMS);
        for (let i = 0; i < count; i++) {
          const g = gems[i];
          instances.set([g.x, g.y, g.z, g.r, ...g.color, g.spin, g.glow, g.live], i * GEM_FLOATS);
        }
        gl.bindBuffer(gl.ARRAY_BUFFER, instanceBuffer);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, instances, 0, count * GEM_FLOATS);
        at = use(gemP);
        gl.bindVertexArray(gem.vao);
        gl.enable(gl.CULL_FACE);
        for (const far of [1, 0]) {
          gl.uniform1f(at.uFar, far);
          gl.cullFace(far ? gl.BACK : gl.FRONT);
          gl.drawArraysInstanced(gl.TRIANGLES, 0, gem.count, count);
        }
        gl.disable(gl.CULL_FACE);
      }
      gl.bindVertexArray(null);
    },

    destroy() {
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    }
  };
}
