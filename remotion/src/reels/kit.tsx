/**
 * Shared kit for the vertical reels (1080x1920, 30fps).
 *
 * One idea runs through all of them: the problem scenes happen at night, the
 * rikma scenes happen in daylight, and the way from one to the other is a heart
 * that opens. A thread is stitched along the bottom from the first frame to the
 * end card.
 *
 * Safe area: the Reels UI covers the top ~14% and the bottom ~35% of the frame,
 * so every word that must be read sits between SAFE.top and SAFE.bottom.
 */
import React from 'react';
import {
  AbsoluteFill,
  Easing,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {
  linearTiming,
  type TransitionPresentation,
  type TransitionPresentationComponentProps,
} from '@remotion/transitions';

export const FPS = 30;
export const SAFE = {top: 270, side: 72, bottom: 1250} as const;

export const C = {
  // night
  night: '#1a1238',
  nightDeep: '#0f0b24',
  nightGlow: '#3a2478',
  plum: '#2b1b57',
  plumLine: '#4a3390',
  // day
  day: '#fff4fa',
  dayDeep: '#efe1ff',
  ink: '#2a1550',
  inkSoft: '#6d5a94',
  // brand
  magenta: '#ff0090',
  pinkInk: '#d6007a',
  pinkNight: '#ff5cb3',
  heart: '#f0407e',
  violet: '#8b5cf6',
  lilac: '#c4a6ff',
  gold: '#f7cf4a',
  goldDeep: '#d09018',
  white: '#ffffff',
} as const;

export const FONT = 'Rubik, system-ui, "Segoe UI", sans-serif';

export type Tone = 'night' | 'day';

// ─── motion helpers ────────────────────────────────────────────────────────

const CLAMP = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

/** 0→1 between two frames, eased. */
export const ramp = (
  frame: number,
  from: number,
  to: number,
  easing: (n: number) => number = Easing.out(Easing.cubic)
) => interpolate(frame, [from, to], [0, 1], {...CLAMP, easing});

/** Springy 0→1 that starts at `at`. */
export const usePop = (at: number, damping = 13, stiffness = 150) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  return spring({frame: frame - at, fps, config: {damping, stiffness, mass: 0.7}});
};

export const popAt = (frame: number, at: number, damping = 13, stiffness = 150) =>
  spring({frame: frame - at, fps: FPS, config: {damping, stiffness, mass: 0.7}});

// ─── heart ─────────────────────────────────────────────────────────────────

/** The heart of the 1lev1 coin, centred on (cx, cy). At s=1 it is 116 wide. */
export const heartPath = (cx: number, cy: number, s: number) => {
  const p = (x: number, y: number) => `${(cx + x * s).toFixed(2)} ${(cy + y * s).toFixed(2)}`;
  return [
    `M${p(0, 54)}`,
    `C${p(-26, 30)} ${p(-58, 10)} ${p(-58, -18)}`,
    `C${p(-58, -36)} ${p(-44, -48)} ${p(-28, -48)}`,
    `C${p(-14, -48)} ${p(-5, -40)} ${p(0, -30)}`,
    `C${p(5, -40)} ${p(14, -48)} ${p(28, -48)}`,
    `C${p(44, -48)} ${p(58, -36)} ${p(58, -18)}`,
    `C${p(58, 10)} ${p(26, 30)} ${p(0, 54)}Z`,
  ].join(' ');
};

export const Heart: React.FC<{
  size: number;
  color?: string;
  style?: React.CSSProperties;
}> = ({size, color = C.heart, style}) => (
  <svg width={size} height={size} viewBox="-60 -56 120 120" style={{display: 'block', ...style}}>
    <path d={heartPath(0, 0, 1)} fill={color} />
  </svg>
);

/** A pulse with two beats, like a real one. */
export const heartbeat = (frame: number, period = 34) => {
  const t = (((frame % period) + period) % period) / period;
  const bump = (c: number, w: number) => Math.exp(-((t - c) ** 2) / (2 * w * w));
  return 1 + 0.13 * bump(0.12, 0.05) + 0.08 * bump(0.32, 0.05);
};

// ─── transitions ───────────────────────────────────────────────────────────

const HeartIris: React.FC<TransitionPresentationComponentProps<Record<string, never>>> = ({
  children,
  presentationDirection,
  presentationProgress,
}) => {
  if (presentationDirection === 'exiting') {
    return <AbsoluteFill>{children}</AbsoluteFill>;
  }
  const s = 40 * presentationProgress ** 2.1;
  const rim = s + 1.1 * Math.min(1, presentationProgress * 6);
  return (
    <AbsoluteFill>
      <AbsoluteFill
        style={{background: C.magenta, clipPath: `path('${heartPath(540, 900, rim)}')`}}
      />
      <AbsoluteFill style={{clipPath: `path('${heartPath(540, 900, s)}')`}}>{children}</AbsoluteFill>
    </AbsoluteFill>
  );
};

export const HEART_FRAMES = 20;
export const PUSH_FRAMES = 12;

export const heartIris = (): TransitionPresentation<Record<string, never>> => ({
  component: HeartIris,
  props: {},
});

export const heartTiming = linearTiming({
  durationInFrames: HEART_FRAMES,
  easing: Easing.inOut(Easing.quad),
});

export const pushTiming = linearTiming({
  durationInFrames: PUSH_FRAMES,
  easing: Easing.inOut(Easing.cubic),
});

/** Length of a reel, given its scenes and the transitions between them. */
export const reelLength = (scenes: readonly number[], transitions: readonly number[]) =>
  scenes.reduce((a, b) => a + b, 0) - transitions.reduce((a, b) => a + b, 0);

// ─── backgrounds ───────────────────────────────────────────────────────────

export const Backdrop: React.FC<{tone: Tone}> = ({tone}) => {
  const frame = useCurrentFrame();
  const drift = Math.sin(frame / 70) * 5;
  const night = tone === 'night';
  return (
    <AbsoluteFill
      style={{
        background: night
          ? `radial-gradient(ellipse 95% 55% at ${50 + drift}% 50%, ${C.nightGlow} 0%, ${C.night} 58%, ${C.nightDeep} 100%)`
          : `radial-gradient(ellipse 100% 60% at ${50 + drift}% 48%, #ffffff 0%, ${C.day} 45%, ${C.dayDeep} 100%)`,
      }}
    />
  );
};

export const Scene: React.FC<{tone: Tone; children: React.ReactNode}> = ({tone, children}) => (
  <AbsoluteFill style={{overflow: 'hidden', fontFamily: FONT}}>
    <Backdrop tone={tone} />
    {children}
  </AbsoluteFill>
);

/** Absolutely positioned box, in canvas pixels. */
export const At: React.FC<{
  x: number;
  y: number;
  w?: number;
  h?: number;
  style?: React.CSSProperties;
  children?: React.ReactNode;
}> = ({x, y, w, h, style, children}) => (
  <div style={{position: 'absolute', left: x, top: y, width: w, height: h, ...style}}>{children}</div>
);

// ─── text ──────────────────────────────────────────────────────────────────

/**
 * The one sentence of a scene. `\n` breaks a line, `*word*` paints a word in the
 * accent colour. Words rise in one after the other, fast enough that the whole
 * sentence is on screen for most of the scene. `instant` shows it from frame 0,
 * for the opening card (which is also the cover picture of the reel).
 */
export const Say: React.FC<{
  text: string;
  tone: Tone;
  size?: number;
  y?: number;
  at?: number;
  step?: number;
  out?: number;
  accent?: string;
  weight?: number;
  instant?: boolean;
  /** the frame on which each word is said; the word arrives with the voice */
  words?: number[];
}> = ({
  text,
  tone,
  size = 92,
  y = SAFE.top,
  at = 6,
  step = 2,
  out,
  accent,
  weight = 800,
  instant = false,
  words,
}) => {
  const frame = useCurrentFrame();
  const ink = tone === 'night' ? C.white : C.ink;
  const mark = accent ?? (tone === 'night' ? C.pinkNight : C.pinkInk);
  const gone = out === undefined ? 0 : ramp(frame, out, out + 8, Easing.in(Easing.cubic));
  let i = -1;
  return (
    <div
      style={{
        position: 'absolute',
        top: y,
        left: SAFE.side,
        right: SAFE.side,
        direction: 'rtl',
        textAlign: 'right',
        fontFamily: FONT,
        fontWeight: weight,
        fontSize: size,
        lineHeight: 1.14,
        letterSpacing: -1,
        color: ink,
        opacity: 1 - gone,
        transform: `translateY(${-30 * gone}px)`,
      }}
    >
      {text.split('\n').map((line, l) => (
        <div key={l} style={{whiteSpace: 'nowrap'}}>
          {line.split(' ').map((raw, w) => {
            i += 1;
            const accentWord = raw.startsWith('*') && raw.endsWith('*');
            const word = accentWord ? raw.slice(1, -1) : raw;
            const from = words?.[i] === undefined ? at + i * step : words[i] - 5;
            const p = instant ? 1 : ramp(frame, from, from + 9);
            return (
              <React.Fragment key={w}>
                {w > 0 ? ' ' : null}
                <span
                  style={{
                    display: 'inline-block',
                    direction: 'rtl',
                    opacity: p,
                    transform: `translateY(${(1 - p) * 34}px)`,
                    color: accentWord ? mark : undefined,
                  }}
                >
                  {word}
                </span>
              </React.Fragment>
            );
          })}
        </div>
      ))}
    </div>
  );
};

// ─── the thread along the bottom ───────────────────────────────────────────

const threadY = (x: number) => 1500 + Math.sin(x / 105) * 26;

/** A needle that stitches from right to left as the reel goes on. */
export const Thread: React.FC<{until: number}> = ({until}) => {
  const frame = useCurrentFrame();
  const x = interpolate(frame, [0, until], [1010, -120], CLAMP);
  const pts: string[] = [];
  for (let px = 1100; px >= x; px -= 12) pts.push(`${px},${threadY(px).toFixed(1)}`);
  const slope = (Math.atan2(threadY(x - 6) - threadY(x + 6), -12) * 180) / Math.PI;
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <svg width={1080} height={1920}>
        <polyline
          points={pts.join(' ')}
          fill="none"
          stroke={C.magenta}
          strokeWidth={9}
          strokeLinecap="round"
          strokeDasharray="30 22"
        />
        <g transform={`translate(${x} ${threadY(x)}) rotate(${slope})`}>
          <path d="M-6 -7 L86 -3 L104 0 L86 3 L-6 7 Q-20 0 -6 -7Z" fill={C.gold} />
          <ellipse cx={4} cy={0} rx={9} ry={2.6} fill={C.goldDeep} />
        </g>
      </svg>
    </AbsoluteFill>
  );
};

// ─── people ────────────────────────────────────────────────────────────────

type Hair = 'short' | 'bun' | 'curly' | 'long' | 'beard' | 'scarf' | 'cap';

export type Look = {
  hair: Hair;
  hairColor: string;
  skin: string;
  shirt: string;
  bg: string;
};

export const PEOPLE: Look[] = [
  {hair: 'curly', hairColor: '#3b2145', skin: '#c98a5e', shirt: '#ff0090', bg: '#ffd3ea'},
  {hair: 'beard', hairColor: '#4a2b1c', skin: '#f0c19a', shirt: '#6d3fe0', bg: '#ddccff'},
  {hair: 'bun', hairColor: '#8a4a22', skin: '#f6cfae', shirt: '#f5b301', bg: '#ffeab0'},
  {hair: 'short', hairColor: '#1f1a2e', skin: '#8f5a3a', shirt: '#ff6f61', bg: '#ffd9d2'},
  {hair: 'scarf', hairColor: '#8b5cf6', skin: '#e8b48c', shirt: '#4b2a9b', bg: '#e9dcff'},
  {hair: 'cap', hairColor: '#ff0090', skin: '#f3c7a1', shirt: '#2f2358', bg: '#ffd9ee'},
  {hair: 'long', hairColor: '#5a2d5f', skin: '#eebd96', shirt: '#c4a6ff', bg: '#f4e6ff'},
];

const HairBack: React.FC<{l: Look}> = ({l}) =>
  l.hair === 'long' ? (
    <path
      d="M50 152 C42 62 64 36 100 36 C136 36 158 62 150 152 C140 160 126 154 126 140 L74 140 C74 154 60 160 50 152Z"
      fill={l.hairColor}
    />
  ) : l.hair === 'bun' ? (
    <circle cx={100} cy={32} r={19} fill={l.hairColor} />
  ) : l.hair === 'curly' ? (
    <g fill={l.hairColor}>
      {[
        [62, 78, 19],
        [66, 54, 20],
        [86, 40, 21],
        [112, 39, 21],
        [133, 54, 20],
        [139, 78, 19],
      ].map(([x, y, r]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r={r} />
      ))}
    </g>
  ) : null;

const HairFront: React.FC<{l: Look}> = ({l}) => {
  const f = l.hairColor;
  switch (l.hair) {
    case 'short':
      return (
        <path
          d="M59 90 C54 50 78 36 104 37 C130 38 148 56 141 92 C137 78 130 69 120 65 C102 74 80 72 69 70 C63 75 61 82 59 90Z"
          fill={f}
        />
      );
    case 'bun':
    case 'long':
      return (
        <path
          d="M59 94 C55 54 76 42 100 42 C124 42 145 54 141 94 C136 76 126 64 108 60 C96 72 76 76 66 78 C62 82 60 88 59 94Z"
          fill={f}
        />
      );
    case 'curly':
      return (
        <g fill={f}>
          <circle cx={76} cy={58} r={14} />
          <circle cx={98} cy={52} r={15} />
          <circle cx={121} cy={57} r={14} />
        </g>
      );
    case 'beard':
      return (
        <g fill={f}>
          <path d="M61 96 C61 140 84 146 100 146 C116 146 139 140 139 96 C134 108 124 106 118 104 C108 100 92 100 82 104 C76 106 66 108 61 96Z" />
          <path d="M60 86 C58 52 80 42 100 42 C120 42 142 52 140 86 C134 70 120 63 100 63 C80 63 66 70 60 86Z" />
        </g>
      );
    case 'scarf':
      return (
        <g>
          <path
            d="M55 100 C48 48 76 32 100 32 C124 32 152 48 145 100 C140 72 124 62 100 62 C76 62 60 72 55 100Z"
            fill={f}
          />
          <path d="M60 66 C74 48 126 48 140 66" stroke="#fff" strokeOpacity={0.5} strokeWidth={5} fill="none" />
          <path d="M144 84 C162 92 164 120 156 138 C148 128 142 112 144 84Z" fill={f} />
        </g>
      );
    case 'cap':
      return (
        <g>
          <path d="M60 74 C58 46 78 34 100 34 C122 34 142 46 140 74Z" fill={f} />
          <path d="M58 72 C44 74 34 80 30 86 C50 84 90 80 140 76 L140 68 Z" fill="#b80069" />
        </g>
      );
    default:
      return null;
  }
};

export const Person: React.FC<{
  l: Look;
  size: number;
  /** where the eyes point, in the 200-unit face */
  look?: [number, number];
  mouth?: 'smile' | 'flat' | 'open';
  seed?: number;
  ring?: string;
  style?: React.CSSProperties;
}> = ({l, size, look = [0, 0], mouth = 'smile', seed = 0, ring = '#fff', style}) => {
  const frame = useCurrentFrame();
  const blink = (frame + 30 + seed * 11) % 78 < 4 ? 0.12 : 1;
  const id = React.useId();
  const lip = l.hair === 'beard' ? '#fff' : '#5c2340';
  return (
    <svg width={size} height={size} viewBox="0 0 200 200" style={{display: 'block', overflow: 'visible', ...style}}>
      <defs>
        <clipPath id={id}>
          <circle cx={100} cy={100} r={94} />
        </clipPath>
      </defs>
      <circle cx={100} cy={100} r={99} fill={ring} />
      <circle cx={100} cy={100} r={92} fill={l.bg} />
      <g clipPath={`url(#${id})`}>
        <HairBack l={l} />
        <path d="M24 206 C24 164 60 150 100 150 C140 150 176 164 176 206Z" fill={l.shirt} />
        <path d="M84 122 H116 V150 C116 164 84 164 84 150Z" fill={l.skin} />
        <path d="M84 132 C92 142 108 142 116 132 V140 C108 148 92 148 84 140Z" fill="#000" opacity={0.1} />
        <circle cx={61} cy={98} r={9} fill={l.skin} />
        <circle cx={139} cy={98} r={9} fill={l.skin} />
        <ellipse cx={100} cy={92} rx={39} ry={44} fill={l.skin} />
        <HairFront l={l} />
        <g transform={`translate(${look[0]} ${look[1]})`}>
          <ellipse cx={85} cy={95} rx={4.8} ry={6 * blink} fill="#241338" />
          <ellipse cx={115} cy={95} rx={4.8} ry={6 * blink} fill="#241338" />
        </g>
        <ellipse cx={75} cy={109} rx={7} ry={4.5} fill="#ff4d8d" opacity={0.28} />
        <ellipse cx={125} cy={109} rx={7} ry={4.5} fill="#ff4d8d" opacity={0.28} />
        {mouth === 'smile' ? (
          <path d="M87 114 Q100 127 113 114" stroke={lip} strokeWidth={4.5} strokeLinecap="round" fill="none" />
        ) : mouth === 'flat' ? (
          <path d="M91 119 H109" stroke={lip} strokeWidth={4.5} strokeLinecap="round" />
        ) : (
          <ellipse cx={100} cy={119} rx={8} ry={7} fill={lip} />
        )}
      </g>
    </svg>
  );
};

// ─── small shared pieces ───────────────────────────────────────────────────

/** ✓ that draws itself. */
export const Check: React.FC<{size: number; p?: number; color?: string; bg?: string}> = ({
  size,
  p = 1,
  color = '#fff',
  bg = C.magenta,
}) => (
  <svg width={size} height={size} viewBox="0 0 100 100" style={{display: 'block'}}>
    <circle cx={50} cy={50} r={48} fill={bg} />
    <path
      d="M28 52 L44 68 L73 35"
      fill="none"
      stroke={color}
      strokeWidth={11}
      strokeLinecap="round"
      strokeLinejoin="round"
      pathLength={1}
      strokeDasharray="1 1"
      strokeDashoffset={1 - p}
    />
  </svg>
);

/** Hearts thrown outwards from a point. */
export const HeartBurst: React.FC<{x: number; y: number; at: number; n?: number; reach?: number}> = ({
  x,
  y,
  at,
  n = 10,
  reach = 380,
}) => {
  const frame = useCurrentFrame();
  const t = frame - at;
  if (t < 0 || t > 40) return null;
  const p = ramp(t, 0, 34);
  const colors = [C.magenta, C.gold, C.violet, C.heart];
  return (
    <>
      {Array.from({length: n}, (_, i) => {
        const a = (i / n) * Math.PI * 2 + 0.35;
        const d = reach * p * (0.75 + 0.25 * ((i * 7) % 4) / 3);
        const size = 34 + ((i * 13) % 4) * 11;
        return (
          <Heart
            key={i}
            size={size}
            color={colors[i % colors.length]}
            style={{
              position: 'absolute',
              left: x + Math.cos(a) * d - size / 2,
              top: y + Math.sin(a) * d + 50 * p * p - size / 2,
              opacity: 1 - ramp(t, 20, 38),
              transform: `rotate(${(i % 2 ? 1 : -1) * 24 * p}deg)`,
            }}
          />
        );
      })}
    </>
  );
};

/** Annular sector, angles in degrees clockwise from the top. */
export const arc = (cx: number, cy: number, r0: number, r1: number, a0: number, a1: number) => {
  const pt = (r: number, a: number) => {
    const t = ((a - 90) * Math.PI) / 180;
    return `${(cx + r * Math.cos(t)).toFixed(2)} ${(cy + r * Math.sin(t)).toFixed(2)}`;
  };
  const big = a1 - a0 > 180 ? 1 : 0;
  return `M${pt(r1, a0)} A${r1} ${r1} 0 ${big} 1 ${pt(r1, a1)} L${pt(r0, a1)} A${r0} ${r0} 0 ${big} 0 ${pt(r0, a0)}Z`;
};

export const polar = (cx: number, cy: number, r: number, a: number): [number, number] => {
  const t = ((a - 90) * Math.PI) / 180;
  return [cx + r * Math.cos(t), cy + r * Math.sin(t)];
};

// ─── logo + end card ───────────────────────────────────────────────────────

/** The site's coin (static/brand/icon-coin.svg), with a heart that beats. */
export const Coin: React.FC<{size: number; beat?: number}> = ({size, beat = 1}) => {
  const id = React.useId();
  const one =
    'M350 170L320 194Q314 200 322 205L350 199V322Q350 338 332 343Q320 347 320 354V360H440V354Q440 347 428 343Q405 338 405 322V162Q405 152 395 152H374Q360 152 350 170Z';
  return (
    <svg width={size} height={size} viewBox="0 0 512 512" style={{display: 'block'}}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#F7CF4A" />
          <stop offset="1" stopColor="#D09018" />
        </linearGradient>
      </defs>
      <circle cx={256} cy={256} r={244} fill="#000" />
      <circle cx={256} cy={256} r={232} fill="none" stroke={`url(#${id})`} strokeWidth={22} />
      <path d={one} fill={`url(#${id})`} />
      <path d={one} fill={`url(#${id})`} transform="translate(512 0) scale(-1 1)" />
      <path d={heartPath(256, 266, beat)} fill="#F0407E" />
    </svg>
  );
};

/** Last scene of every reel: the closing line, the coin and the address. */
export const EndCard: React.FC<{text: string; size?: number; words?: number[]}> = ({text, size = 104, words}) => {
  const frame = useCurrentFrame();
  const coin = usePop(12, 12, 130);
  const pill = usePop(20, 14, 150);
  const stitched = ramp(frame, 18, 52, Easing.inOut(Easing.cubic));
  const mask = React.useId();
  return (
    <Scene tone="night">
      <Say text={text} tone="night" size={size} at={4} step={2} words={words} />
      {/* a heart stitched around the coin */}
      <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
        <defs>
          <mask id={mask} maskUnits="userSpaceOnUse" x={0} y={0} width={1080} height={1920}>
            <path
              d={heartPath(540, 850, 5.8)}
              fill="none"
              stroke="#fff"
              strokeWidth={30}
              pathLength={1}
              strokeDasharray="1 1"
              strokeDashoffset={1 - stitched}
            />
          </mask>
        </defs>
        <path
          d={heartPath(540, 850, 5.8)}
          fill="none"
          stroke={C.magenta}
          strokeWidth={9}
          strokeLinecap="round"
          strokeDasharray="30 22"
          mask={`url(#${mask})`}
        />
      </svg>
      <At x={540 - 145} y={836 - 145} style={{transform: `scale(${coin})`, opacity: Math.min(1, coin)}}>
        <Coin size={290} beat={heartbeat(frame - 20)} />
      </At>
      <At
        x={0}
        y={1118}
        w={1080}
        style={{display: 'flex', justifyContent: 'center', opacity: Math.min(1, pill), transform: `translateY(${(1 - pill) * 60}px)`}}
      >
        <div
          style={{
            direction: 'ltr',
            fontFamily: FONT,
            fontWeight: 800,
            fontSize: 88,
            lineHeight: 1,
            letterSpacing: 0,
            color: '#fff',
            background: C.pinkInk,
            borderRadius: 999,
            padding: '26px 64px 28px',
          }}
        >
          1lev1.com
        </div>
      </At>
    </Scene>
  );
};
