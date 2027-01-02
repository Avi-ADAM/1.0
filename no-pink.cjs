/**
 * Business has no pink (docs/inprogress/PLAN_TWO_SIDES.md §4.6).
 *
 * The site is drawn in the colours of the Personal look, and pink is written out by hand in
 * hundreds of places. The build turns every such pink into a name with the pink as its fallback,
 * `#ff0092` → `rgb(var(--no-pink-ff0092, 255 0 146))`, and gives the name a blue on
 * `html.business`, in the same file. Personal never sets the name, so it paints exactly what was
 * written; nobody who writes a new component has to remember the rule.
 *
 * `styles` reads the stylesheets, Tailwind's classes among them (postcss.config.cjs), and `markup`
 * the drawings and inline styles of a component (kit.config.js). Neither reads a script: a pink in
 * one is written by a name from src/app.postcss, such as `rgb(var(--hot-rgb))`.
 */

const HUE_BLUE = 264;
const HUE_RED = 27;
/** #1d4ed8 on paper, 5.9:1 on the cream page. By night white on it is 4.6:1, and it on navy 4.1:1. */
const ACCENT = { day: [29, 78, 216], night: [45, 110, 238] };

/* ---- sRGB ↔ OKLCH: a colour keeps its own lightness there, so it stays as readable ---- */
const toLinear = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const toGamma = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);

function toLch(rgb) {
  const [r, g, b] = rgb.map((v) => toLinear(v / 255));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, Math.hypot(a, bb)];
}

function fromLch(L, C, hue) {
  const h = (hue * Math.PI) / 180;
  // Less colour until the screen can show it.
  for (let c = C; ; c -= 0.004) {
    const a = Math.max(c, 0) * Math.cos(h);
    const b = Math.max(c, 0) * Math.sin(h);
    const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
    const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
    const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
    const rgb = [
      4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
      -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
      -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s
    ];
    if (c <= 0 || rgb.every((v) => v >= -0.0005 && v <= 1.0005)) {
      return rgb.map((v) => Math.round(255 * toGamma(Math.min(1, Math.max(0, v)))));
    }
  }
}

/** Hue (0–360) and saturation, the way a colour picker names them. */
function hueOf([r, g, b]) {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  if (d < 10) return { hue: 0, sat: 0 };
  const hue = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  const light = (max + min) / 510;
  return { hue: hue * 60, sat: d / 255 / (1 - Math.abs(2 * light - 1)) };
}

/** What Business paints for a pink, by day and by night. Null: the colour is not a pink. */
function inBusiness(rgb) {
  const { hue, sat } = hueOf(rgb);
  if (hue < 285 || hue > 353 || sat < 0.25) return null;
  const [L, C] = toLch(rgb);
  const strong = C > 0.12;
  // A rose red is a warning: it becomes a plain red, not a blue.
  if (strong && hue > 342) {
    const red = fromLch(L, C, HUE_RED);
    return { day: red, night: red };
  }
  // The strong pinks are the accent, and Business has one of its own.
  if (strong && L > 0.45 && L < 0.72) return ACCENT;
  // Everything else keeps its own lightness, and turns blue.
  const blue = fromLch(L, Math.min(strong ? C : C * 0.8, 0.24), HUE_BLUE);
  return { day: blue, night: blue };
}

const COLOUR =
  /url\([^)]*\)|#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})(?![\w-])|rgba?\(\s*(\d{1,3})[\s,]+(\d{1,3})[\s,]+(\d{1,3})\s*([,/)])|(?<![\w-])(?:hotpink|deeppink|lightpink|pink|palevioletred|mediumvioletred|fuchsia|magenta|orchid|plum|violet)(?![\w(-])/gi;
const NAMED = {
  pink: 'ffc0cb', lightpink: 'ffb6c1', hotpink: 'ff69b4', deeppink: 'ff1493', palevioletred: 'db7093',
  mediumvioletred: 'c71585', fuchsia: 'ff00ff', magenta: 'ff00ff', orchid: 'da70d6', plum: 'dda0dd', violet: 'ee82ee'
};
const hex2 = (n) => n.toString(16).padStart(2, '0');

/** `value` with its pinks named, and every name it used → its channels. `words`: `pink` too. */
function namePinks(value, used, words = true) {
  return value.replace(COLOUR, (found, r, g, b, after) => {
    if (/^url\(/i.test(found) || (!words && NAMED[found.toLowerCase()])) return found;
    let rgb;
    let alpha = '';
    if (r !== undefined) {
      rgb = [+r, +g, +b];
    } else {
      let hex = (NAMED[found.toLowerCase()] ?? found.slice(1)).toLowerCase();
      if (hex.length < 6) hex = [...hex].map((c) => c + c).join('');
      rgb = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
      if (hex.length === 8) alpha = ` / ${+(parseInt(hex.slice(6), 16) / 255).toFixed(3)}`;
    }
    if (!inBusiness(rgb)) return found;
    const name = `--no-pink-${rgb.map(hex2).join('')}`;
    used.set(name, rgb);
    const channels = `rgb(var(${name}, ${rgb.join(' ')})`;
    if (r !== undefined) return after === ')' ? `${channels})` : `${channels} / `;
    return `${channels}${alpha})`;
  });
}

/** The blue of every name, by day and where the night's is another one. */
function blues(used) {
  const day = [];
  const night = [];
  for (const [prop, rgb] of used) {
    const blue = inBusiness(rgb);
    day.push([prop, blue.day.join(' ')]);
    if (blue.night.join() !== blue.day.join()) night.push([prop, blue.night.join(' ')]);
  }
  return { ':where(html.business)': day, ':where(html.business.dark)': night };
}

const hasPink = (text) => {
  const used = new Map();
  namePinks(text, used);
  return used.size > 0;
};

/** A rule that already speaks to one of the two looks knows its own colours. */
const forOneLook = (node) => {
  for (let n = node.parent; n; n = n.parent) {
    if (n.selector && /\.(?:personal|business)(?![\w-])/.test(n.selector)) return true;
    if (n.type === 'atrule' && /^(?:property|font-face)$/i.test(n.name)) return true;
  }
  return false;
};

const styles = () => ({
  postcssPlugin: 'business-no-pink',
  OnceExit(root, { Rule, Declaration }) {
    const used = new Map();
    root.walkDecls((decl) => {
      if (decl.prop.startsWith('--no-pink-') || forOneLook(decl)) return;
      const next = namePinks(decl.value, used);
      if (next !== decl.value) decl.value = next;
    });
    for (const [selector, lines] of Object.entries(blues(used))) {
      if (lines.length) root.append(new Rule({ selector, nodes: lines.map(decl) }));
    }
    function decl([prop, value]) {
      return new Declaration({ prop, value });
    }
  }
});
styles.postcss = true;

/** The attributes of a drawing that hold a colour, and the inline style of any element. */
const PAINTED = /^(?:fill|stroke|stop-color|flood-color|lighting-color|style)$/;

/** @type {import('svelte/compiler').PreprocessorGroup} */
const markup = {
  name: 'business-no-pink',
  async markup({ content, filename }) {
    if (!hasPink(content.replace(/<(script|style)\b[\s\S]*?<\/\1>/g, ''))) return;
    const { parse } = await import('svelte/compiler');
    const used = new Map();
    /** @type {[start: number, end: number, text: string][]} */
    const edits = [];
    const edit = (node) => {
      const before = content.slice(node.start, node.end);
      // In an expression, `pink` is a variable.
      const after = namePinks(before, used, node.type === 'Text');
      if (after !== before) edits.push([node.start, node.end, after]);
    };
    const walk = (node) => {
      if (!node || typeof node !== 'object') return;
      if (Array.isArray(node)) return node.forEach(walk);
      if (node.type === 'RegularElement') {
        for (const at of node.attributes) {
          if (at.type === 'StyleDirective' || (at.type === 'Attribute' && PAINTED.test(at.name))) {
            for (const part of [at.value].flat()) if (part?.type) edit(part);
          }
        }
      }
      for (const [key, child] of Object.entries(node)) if (key !== 'attributes') walk(child);
    };
    const root = parse(content, { filename, modern: true });
    walk(root.fragment);
    if (!edits.length) return;
    const css = Object.entries(blues(used))
      .map(([on, lines]) => lines.length && `:global(${on}){${lines.map((l) => l.join(':')).join(';')}}`)
      .filter(Boolean)
      .join('');
    const at = root.css ? root.css.content.end : content.length;
    edits.push([at, at, root.css ? css : `<style>${css}</style>`]);
    let code = content;
    for (const [start, end, text] of edits.sort((a, b) => b[0] - a[0])) {
      code = code.slice(0, start) + text + code.slice(end);
    }
    return { code };
  }
};

module.exports = { styles, markup, inBusiness };
