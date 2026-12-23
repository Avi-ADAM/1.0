/**
 * The stage both pieces of 3D gold are drawn on, with WebGL2 directly and no
 * library: the heart on the lev page and the crown on `/me`.
 *
 * three.js is in the repo, but neither page loads it, and half a megabyte of
 * engine for one object would undo what replacing the drawn artwork gained. A
 * stage holds no clock and no state of its own: the component on top decides
 * when a frame is worth drawing and says exactly what is in it.
 */
import { buildGem, GEM_STRIDE, GOLDWORK_STRIDE } from './shapes.js';

/** Eye distance in the object's units. The HTML layer's CSS `perspective` must match. */
export const PERSPECTIVE = 1900;
/** The canvas is this much larger than the object's box, for glow and tilt. */
export const BLEED = 1.24;

export type GemFrame = {
  x: number;
  y: number;
  z: number;
  /** Girdle radius, in the object's units. */
  r: number;
  spin: number;
  color: readonly [number, number, number];
  /** 0..1: lit from inside, for the hovered and the chosen stone. */
  glow: number;
  /** 0..1: how present it is; the others step back while one is chosen. */
  live: number;
  /** Radians it leans towards the viewer: how much of its flat top is seen. */
  tilt?: number;
};

/** What every pass of a frame shares. */
export type StageFrame = {
  /** Radians, as CSS `rotateX` / `rotateY`. */
  rx: number;
  ry: number;
  /** Where the light comes from, -1..1 on each axis. */
  light: { x: number; y: number };
  scale?: { xy: number; z: number };
};

export const MAX_GEMS = 16;
const GEM_TILT = 0.62;

export const COMMON = /* glsl */ `#version 300 es
precision highp float;
uniform mat3 uRot;
uniform vec3 uScale;
uniform vec2 uHalf;
uniform vec3 uLight;
const float PERSP = ${PERSPECTIVE.toFixed(1)};
const float RANGE = 700.0;
#define MAX_GEMS ${MAX_GEMS}
`;

export const PROJECT = /* glsl */ `
vec4 project(vec3 p) {
  return vec4(p.x / uHalf.x, -p.y / uHalf.y, RANGE / PERSP - p.z / RANGE, 1.0 - p.z / PERSP);
}
`;

/** A small studio to reflect: wine floor, rose walls, warm ceiling, two lamps. */
export const STUDIO = /* glsl */ `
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
    float shine = lamp(r, vec3(uLight.xy * 1.15, uLight.z), 0.90, 0.99) * 0.38 * vColor.r;
    float shade = smoothstep(0.80, 1.0, length(n.xy) * 1.6) * 0.45 * vColor.g;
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
layout(location=4) in vec3 iMood;
out vec3 vPos; out vec3 vNormal; out vec3 vCut;
flat out vec4 vColor; flat out vec2 vMood;
void main() {
  float a = iColor.a, c = cos(a), s = sin(a), ct = cos(iMood.z), st = sin(iMood.z);
  mat3 spin = mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c);
  mat3 lean = mat3(1.0, 0.0, 0.0, 0.0, ct, -st, 0.0, st, ct);
  mat3 m = uRot * lean * spin;
  vec3 p = uRot * (iPlace.xyz * uScale) + m * (aPos * iPlace.w * uScale.x);
  vPos = p; vNormal = m * aNormal; vCut = aPos; vColor = iColor; vMood = iMood.xy;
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

const GEM_FLOATS = 11;

type Program = { p: WebGLProgram; at: Record<string, WebGLUniformLocation | null> };

/** `null` where the browser has no WebGL2; the caller shows its flat version. */
export function createStage(canvas: HTMLCanvasElement, view: { w: number; h: number }) {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'low-power' });
  if (!gl) return null;

  /** Null when it does not link; the reason is in the console. */
  const program = (vs: string, fs: string): Program | null => {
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
      // A lost context fails to link too, and there is nothing to say about it.
      if (!gl.isContextLost()) {
        const why = (gl.getAttachedShaders(p) ?? []).map((s) => gl.getShaderInfoLog(s)).join('\n');
        console.error(`gold stage shader: ${gl.getProgramInfoLog(p)}\n${why}`);
      }
      return null;
    }
    const at: Program['at'] = {};
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
      const { name } = gl.getActiveUniform(p, i)!;
      at[name.replace('[0]', '')] = gl.getUniformLocation(p, name);
    }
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

  const goldP = program(GOLDWORK_VS, GOLDWORK_FS);
  const gemP = program(GEM_VS, GEM_FS);
  if (!goldP || !gemP) return null;

  const gem = mesh(buildGem(), GEM_STRIDE, [3, 3]);
  const instances = new Float32Array(MAX_GEMS * GEM_FLOATS);
  const instanceBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, instanceBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, instances.byteLength, gl.DYNAMIC_DRAW);
  [4, 4, 3].reduce((offset, size, i) => {
    gl.enableVertexAttribArray(2 + i);
    gl.vertexAttribPointer(2 + i, size, gl.FLOAT, false, GEM_FLOATS * 4, offset * 4);
    gl.vertexAttribDivisor(2 + i, 1);
    return offset + size;
  }, 0);
  gl.bindVertexArray(null);

  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.clearColor(0, 0, 0, 0);

  /** Set by `begin`, and given to every program the frame uses. */
  let now = { rot: [1, 0, 0, 0, 1, 0, 0, 0, 1], xy: 1, z: 1, light: { x: 0, y: 0 } };

  const use = ({ p, at }: Program) => {
    gl.useProgram(p);
    gl.uniformMatrix3fv(at.uRot, false, now.rot);
    gl.uniform3f(at.uScale, now.xy, now.xy, now.z);
    gl.uniform2f(at.uHalf, (view.w * BLEED) / 2, (view.h * BLEED) / 2);
    gl.uniform3f(at.uLight, -0.42 + now.light.x * 0.7, -0.62 + now.light.y * 0.6, 0.78);
    return at;
  };

  return {
    gl,
    program,
    mesh,
    use,

    /** Backing size in device pixels. */
    resize(width: number, height: number) {
      if (canvas.width === width && canvas.height === height) return;
      canvas.width = width;
      canvas.height = height;
      gl.viewport(0, 0, width, height);
    },

    /** Clears the canvas and sets what the frame's passes share. */
    begin({ rx, ry, light, scale }: StageFrame) {
      const [cx, sx, cy, sy] = [Math.cos(rx), Math.sin(rx), Math.cos(ry), Math.sin(ry)];
      // rotateX(rx) · rotateY(ry), column by column.
      const rot = [cy, sx * sy, -cx * sy, 0, cx, sx, sy, -sx * cy, cx * cy];
      now = { rot, xy: scale?.xy ?? 1, z: scale?.z ?? 1, light };
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);
    },

    /**
     * Gold, enamel and glass from `goldsmith()`, in parts that can each grow on
     * their own: from which vertex, and how much bigger around which point.
     */
    goldwork(data: Float32Array) {
      const { vao, count } = mesh(data, GOLDWORK_STRIDE, [3, 3, 4]);
      gl.bindVertexArray(null);
      return (parts: { from: number; x?: number; y?: number; grow?: number }[]) => {
        const at = use(goldP);
        gl.bindVertexArray(vao);
        parts.forEach(({ from, x = 0, y = 0, grow = 1 }, i) => {
          gl.uniform3f(at.uGrow, x, y, grow);
          gl.drawArrays(gl.TRIANGLES, from, (parts[i + 1]?.from ?? count) - from);
        });
        gl.bindVertexArray(null);
      };
    },

    /** The stones, back to front: they go over everything else in the frame. */
    gems(list: GemFrame[]) {
      const count = Math.min(list.length, MAX_GEMS);
      if (!count) return;
      // A cut stone is convex, so near and far faces sort themselves by
      // winding, and the stones sit in front of everything else: no depth.
      gl.disable(gl.DEPTH_TEST);
      for (let i = 0; i < count; i++) {
        const g = list[i];
        instances.set(
          [g.x, g.y, g.z, g.r, ...g.color, g.spin, g.glow, g.live, g.tilt ?? GEM_TILT],
          i * GEM_FLOATS
        );
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, instanceBuffer);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, instances, 0, count * GEM_FLOATS);
      const at = use(gemP);
      gl.bindVertexArray(gem.vao);
      gl.enable(gl.CULL_FACE);
      for (const far of [1, 0]) {
        gl.uniform1f(at.uFar, far);
        gl.cullFace(far ? gl.BACK : gl.FRONT);
        gl.drawArraysInstanced(gl.TRIANGLES, 0, gem.count, count);
      }
      gl.disable(gl.CULL_FACE);
      gl.bindVertexArray(null);
    },

    destroy() {
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    }
  };
}
