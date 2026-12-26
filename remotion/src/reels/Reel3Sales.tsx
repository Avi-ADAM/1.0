/**
 * Reel 3 — AI built it, who will sell it?
 * The app is ready and nobody uses it. An open mission in the rikma brings in
 * someone who sells it for a share, not a salary.
 */
import React from 'react';
import {AbsoluteFill, Easing, interpolate, useCurrentFrame} from 'remotion';
import {TransitionSeries} from '@remotion/transitions';
import {slide} from '@remotion/transitions/slide';
import {
  At,
  C,
  Check,
  EndCard,
  FONT,
  Heart,
  HEART_FRAMES,
  heartbeat,
  HeartBurst,
  heartIris,
  heartPath,
  heartTiming,
  PEOPLE,
  Person,
  popAt,
  PUSH_FRAMES,
  pushTiming,
  ramp,
  reelLength,
  Say,
  Scene,
  Thread,
} from './kit';
import {Megaphone, Robot} from './props';
import {sceneFor, Voice, voiceOf} from './voice';

const T = [PUSH_FRAMES, PUSH_FRAMES, HEART_FRAMES, PUSH_FRAMES, HEART_FRAMES] as const;
const say = voiceOf('reel3-sales');
const HOOK = say('hook', 3);
const S1 = say('s1', 7);
const S2 = say('s2', 7);
const S3 = say('s3', 11);
const S4 = say('s4', 7);
const END = say('end', 11);
const S = [
  sceneFor(HOOK, T[0]),
  sceneFor(S1, T[1], 10),
  sceneFor(S2, T[2], 8),
  sceneFor(S3, T[3], 10),
  sceneFor(S4, T[4], 10),
  END.end + 18,
] as const;
export const REEL3_FRAMES = reelLength(S, T);

const textStyle = (size: number, weight = 800, color: string = C.ink): React.CSSProperties => ({
  fontFamily: FONT,
  fontWeight: weight,
  fontSize: size,
  lineHeight: 1.1,
  color,
  direction: 'rtl',
  whiteSpace: 'nowrap',
});

/** The app everybody is talking about: one tile, seen in every scene. */
const AppTile: React.FC<{size: number; style?: React.CSSProperties}> = ({size, style}) => (
  <div
    style={{
      width: size,
      height: size,
      borderRadius: size * 0.24,
      background: `linear-gradient(145deg, ${C.gold}, #ff9a3d)`,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      ...style,
    }}
  >
    <svg width={size * 0.6} height={size * 0.6} viewBox="0 0 100 100">
      <path d="M54 6 L18 56 H46 L40 94 L82 40 H53Z" fill="#fff" stroke="#fff" strokeWidth={6} strokeLinejoin="round" />
    </svg>
  </div>
);

// ─── opening: the robot shrugs ─────────────────────────────────────────────

const Opening: React.FC = () => {
  const frame = useCurrentFrame();
  const shrug = 0.35 + 0.65 * popAt(frame, HOOK.w[4] - 3, 11, 130);
  const bob = Math.sin(frame / 9) * 8;
  return (
    <Scene tone="night">
      <Voice line={HOOK} />
      <Say instant tone="night" size={128} text={'AI בנה לך\nאפליקציה. *מי*\n*ימכור* *אותה?*'} />
      <At x={210} y={790}>
        <Robot size={660} shrug={shrug} look={[Math.sin(frame / 13) * 12, -3]} />
      </At>
      <At x={92} y={960 - shrug * 60 + bob}>
        <AppTile size={190} style={{transform: `rotate(${-8 + bob * 0.5}deg)`}} />
      </At>
      <At
        x={846}
        y={900 - shrug * 60 - bob}
        style={{...textStyle(250, 900, C.pinkNight), lineHeight: 1, transform: `rotate(${10 - bob * 0.6}deg)`}}
      >
        ?
      </At>
    </Scene>
  );
};

// ─── 1: a weekend of code ──────────────────────────────────────────────────

// [indent, ...segment widths], drawn as bars so it reads as code at a glance
const CODE: number[][] = [
  [0, 120, 210, 60],
  [1, 90, 260],
  [1, 160, 110, 180],
  [2, 210, 130],
  [2, 80, 240, 90],
  [1, 60],
  [1, 190, 150],
  [2, 130, 220],
  [0, 60],
];
const CODE_COLORS = [C.pinkNight, C.gold, C.lilac, '#7ee0ff'];

const Phone: React.FC<{w: number; children: React.ReactNode}> = ({w, children}) => (
  <div
    style={{
      width: w,
      height: w * 1.86,
      borderRadius: w * 0.16,
      background: '#fff',
      border: `${w * 0.045}px solid #0a0619`,
      outline: `5px solid ${C.lilac}`,
      boxSizing: 'border-box',
      overflow: 'hidden',
      position: 'relative',
    }}
  >
    {children}
  </div>
);

const Weekend: React.FC = () => {
  const frame = useCurrentFrame();
  const win = popAt(frame, 2, 17, 120);
  const phone = popAt(frame, 50, 13, 120);
  const total = CODE.flatMap((r) => r.slice(1)).reduce((a, b) => a + b, 0);
  let budget = ramp(frame, 8, 50, Easing.linear) * total;
  return (
    <Scene tone="night">
      <Voice line={S1} />
      <Say tone="night" size={112} text={'בניתם אפליקציה\nבסוף שבוע עם *AI.*'} words={S1.w} />
      <At
        x={72}
        y={600}
        w={936}
        h={650}
        style={{
          background: '#0c0722',
          border: `6px solid ${C.plumLine}`,
          borderRadius: 40,
          boxSizing: 'border-box',
          overflow: 'hidden',
          opacity: Math.min(1, win * 1.4),
          transform: `translateY(${(1 - win) * 160}px)`,
        }}
      >
        <div style={{height: 70, background: C.plum, display: 'flex', alignItems: 'center', gap: 16, paddingLeft: 32}}>
          {[C.heart, C.gold, C.lilac].map((c) => (
            <div key={c} style={{width: 24, height: 24, borderRadius: 99, background: c}} />
          ))}
        </div>
        {CODE.map((row, r) => {
          let x = 44 + row[0] * 56;
          return row.slice(1).map((w, k) => {
            const shown = Math.max(0, Math.min(w, budget));
            budget -= w;
            const left = x;
            x += w + 22;
            return shown > 0 ? (
              <div
                key={`${r}-${k}`}
                style={{
                  position: 'absolute',
                  left,
                  top: 104 + r * 58,
                  width: shown,
                  height: 30,
                  borderRadius: 15,
                  background: CODE_COLORS[(r * 2 + k) % CODE_COLORS.length],
                }}
              />
            ) : null;
          });
        })}
      </At>
      <At x={690} y={1064} style={{opacity: Math.min(1, win * 1.4)}}>
        <Robot size={350} happy look={[-14, -4 + Math.sin(frame / 3) * 5]} shrug={0.2 + 0.2 * Math.sin(frame * 1.1)} />
      </At>

      {/* and there it is */}
      <At
        x={330}
        y={690 + (1 - phone) * 1500}
        style={{transform: `rotate(${-6 + (1 - phone) * 20}deg)`}}
      >
        <Phone w={340}>
          <div style={{height: '100%', background: `linear-gradient(170deg, #fff, #f3e6ff)`, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 26, paddingTop: 66}}>
            <AppTile size={150} />
            <div style={{width: 200, height: 26, borderRadius: 20, background: '#d9c6f3'}} />
            <div style={{width: 150, height: 26, borderRadius: 20, background: '#e8dbf8'}} />
            <div style={{width: 220, height: 70, borderRadius: 40, background: C.magenta, marginTop: 8}} />
          </div>
        </Phone>
        <div style={{position: 'absolute', right: -52, top: -46, transform: `scale(${popAt(frame, 62, 10, 190)})`}}>
          <Check size={132} p={ramp(frame, 65, 74)} />
        </div>
      </At>
    </Scene>
  );
};

// ─── the users chart, flat at first and climbing later ─────────────────────

const CHART = {w: 936, h: 0, left: 60, right: 880};

const Tumbleweed: React.FC<{size: number; turn: number}> = ({size, turn}) => (
  <svg width={size} height={size} viewBox="0 0 100 100" style={{display: 'block', transform: `rotate(${turn}deg)`}}>
    <g fill="none" stroke={C.goldDeep} strokeWidth={4} strokeLinecap="round">
      <circle cx={50} cy={50} r={40} />
      <path d="M14 40 C40 10 70 30 88 60 M20 72 C30 30 70 20 84 30 M50 10 C20 40 40 70 66 88 M12 54 C40 80 70 70 90 46 M30 16 C60 40 60 70 34 86" />
    </g>
  </svg>
);

const NoUsers: React.FC = () => {
  const frame = useCurrentFrame();
  const card = popAt(frame, 4, 16, 120);
  const line = ramp(frame, 18, 66, Easing.inOut(Easing.quad));
  const roll = interpolate(frame, [46, 120], [-120, 1080]);
  const base = 470;
  return (
    <Scene tone="night">
      <Voice line={S2} />
      <Say
        tone="night"
        size={104}
        text={'ואין *משתמשים.*\nה־AI לא ימכור אותה\nבשבילכם.'}
        words={S2.w}
      />
      <At
        x={72}
        y={690}
        w={CHART.w}
        h={556}
        style={{
          background: C.plum,
          border: `6px solid ${C.plumLine}`,
          borderRadius: 48,
          boxSizing: 'border-box',
          overflow: 'hidden',
          opacity: Math.min(1, card * 1.4),
          transform: `translateY(${(1 - card) * 180}px)`,
        }}
      >
        <div style={{position: 'absolute', right: 48, top: 40, ...textStyle(68, 700, C.lilac)}}>משתמשים</div>
        <div style={{position: 'absolute', right: 48, top: 112, ...textStyle(220, 900, '#fff'), lineHeight: 1}}>0</div>
        <div style={{position: 'absolute', left: 48, top: 48}}>
          <AppTile size={150} style={{filter: 'grayscale(0.85) brightness(0.8)'}} />
        </div>
        <svg width={CHART.w} height={556} style={{position: 'absolute', inset: 0}}>
          {[380, 425].map((y) => (
            <path key={y} d={`M${CHART.left - 12} ${y} H${CHART.right}`} stroke={C.plumLine} strokeWidth={4} strokeDasharray="4 16" strokeLinecap="round" />
          ))}
          <path
            d={`M${CHART.left - 12} ${base} H${CHART.left - 12 + line * (CHART.right - CHART.left)}`}
            stroke={C.pinkNight}
            strokeWidth={14}
            strokeLinecap="round"
          />
        </svg>
        <At x={roll} y={base - 156 - Math.abs(Math.sin(frame / 6)) * 34}>
          <Tumbleweed size={150} turn={frame * 9} />
        </At>
      </At>
    </Scene>
  );
};

// ─── the seats of the rikma ────────────────────────────────────────────────

const SEAT = 190;
const SEAT_X = [742, 445, 148];

const EmptySeat: React.FC<{frame: number; glow: number}> = ({frame, glow}) => (
  <svg width={SEAT} height={SEAT} viewBox="0 0 200 200" style={{display: 'block', overflow: 'visible'}}>
    <circle cx={100} cy={100} r={100 + 9 * glow} fill={C.magenta} opacity={0.14 * glow} />
    <circle
      cx={100}
      cy={100}
      r={92}
      fill="#fff"
      stroke={C.magenta}
      strokeWidth={9}
      strokeDasharray="28 20"
      strokeDashoffset={-frame * 1.2}
      strokeLinecap="round"
    />
    <path d="M100 66 V134 M66 100 H134" stroke={C.magenta} strokeWidth={14} strokeLinecap="round" />
  </svg>
);

const SeatThread: React.FC<{y: number; frame: number}> = ({y, frame}) => (
  <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
    <path
      d={`M${SEAT_X[2] + SEAT / 2} ${y} H${SEAT_X[0] + SEAT / 2}`}
      stroke={C.magenta}
      strokeWidth={9}
      strokeDasharray="28 20"
      strokeDashoffset={-frame * 1.2}
      strokeLinecap="round"
    />
  </svg>
);

// ─── 3: an open mission ────────────────────────────────────────────────────

const OpenMission: React.FC = () => {
  const frame = useCurrentFrame();
  const card = popAt(frame, S3.w[1] - 3, 13, 120);
  const pay = popAt(frame, S3.w[5] - 3, 13, 150);
  const glow = (1 + Math.sin(frame / 7)) / 2;
  const seatsY = 1056;
  return (
    <Scene tone="day">
      <Voice line={S3} />
      <Say
        tone="day"
        size={96}
        text={'פותחים *משימה* *פתוחה*\nברקמה. התמורה:\n*חלק* *בהכנסות.*'}
        words={S3.w}
      />

      <SeatThread y={seatsY + SEAT / 2} frame={frame} />
      {[0, 1].map((i) => (
        <At key={i} x={SEAT_X[i]} y={seatsY} style={{transform: `scale(${popAt(frame, 10 + i * 5)})`}}>
          <Person l={PEOPLE[[3, 2][i]]} size={SEAT} seed={i} ring={[C.violet, C.gold][i]} />
        </At>
      ))}
      <At x={SEAT_X[2]} y={seatsY} style={{transform: `scale(${popAt(frame, 20)})`}}>
        <EmptySeat frame={frame} glow={glow} />
      </At>

      {/* the card hangs from the empty seat's side of the thread */}
      <At
        x={90}
        y={668}
        w={900}
        h={350}
        style={{
          background: '#fff',
          border: `8px solid ${C.magenta}`,
          borderRadius: 52,
          boxSizing: 'border-box',
          opacity: Math.min(1, card * 1.4),
          transform: `translateY(${(1 - card) * -120}px) rotate(${(1 - card) * -10}deg)`,
        }}
      >
        <div style={{position: 'absolute', right: 48, top: 34, ...textStyle(66, 700, C.inkSoft)}}>משימה פתוחה:</div>
        <div style={{position: 'absolute', right: 46, top: 112, ...textStyle(168, 900, C.ink), lineHeight: 1.05}}>מכירות</div>
        <At x={70} y={64} style={{transform: `rotate(${Math.sin(frame / 5) * 5}deg)`}}>
          <Megaphone size={190} />
        </At>
        <At x={40} y={-46} style={{transform: `scale(${pay}) rotate(-7deg)`}}>
          <svg width={104} height={104} viewBox="-60 -56 120 120">
            <path d={heartPath(0, 0, 1)} fill={C.gold} />
          </svg>
        </At>
        <svg width={900} height={90} style={{position: 'absolute', left: -8, top: 334, overflow: 'visible'}}>
          <path d="M128 0 H178 L153 34Z" fill={C.magenta} />
        </svg>
      </At>
    </Scene>
  );
};

// ─── 4: someone joins, and it grows ────────────────────────────────────────

const CURVE: [number, number][] = [
  [48, 352],
  [190, 346],
  [330, 316],
  [470, 262],
  [610, 196],
  [750, 116],
  [866, 58],
];

/** The curve up to progress p, as a polyline, and where its tip is. */
const curveTo = (p: number) => {
  const pos = p * (CURVE.length - 1);
  const k = Math.min(CURVE.length - 2, Math.floor(pos));
  const f = pos - k;
  const tip: [number, number] = [
    CURVE[k][0] + (CURVE[k + 1][0] - CURVE[k][0]) * f,
    CURVE[k][1] + (CURVE[k + 1][1] - CURVE[k][1]) * f,
  ];
  const pts = [...CURVE.slice(0, k + 1), tip];
  return {tip, pts, d: `M${pts.map(([x, y]) => `${x} ${y}`).join(' L')}`};
};

const SIT = S4.w[1] + 10;
const TOP = S4.w[9] + 4;

const Joins: React.FC = () => {
  const frame = useCurrentFrame();
  const come = popAt(frame, SIT - 8, 15, 90);
  const seated = frame >= SIT;
  const card = popAt(frame, 8, 16, 120);
  const grow = ramp(frame, S4.w[5] - 6, TOP, Easing.inOut(Easing.quad));
  const {tip, d, pts} = curveTo(grow);
  const seatsY = 612;
  const cardY = 836;
  return (
    <Scene tone="day">
      <HeartBurst x={SEAT_X[2] + SEAT / 2} y={seatsY + SEAT / 2} at={SIT} n={9} reach={230} />
      <Voice line={S4} />
      <Say
        tone="day"
        size={92}
        text={'מי שמצטרף הוא\n*חלק* *מהרקמה.*\nיש לו סיבה שזה יצליח.'}
        words={S4.w}
      />

      <SeatThread y={seatsY + SEAT / 2} frame={frame} />
      {[0, 1].map((i) => (
        <At key={i} x={SEAT_X[i]} y={seatsY}>
          <Person
            l={PEOPLE[[3, 2][i]]}
            size={SEAT}
            seed={i}
            ring={[C.violet, C.gold][i]}
            look={frame < S4.w[5] - 6 ? [-8, 0] : [0, 4]}
          />
        </At>
      ))}
      <At x={SEAT_X[2]} y={seatsY} style={{opacity: 1 - ramp(frame, SIT - 4, SIT + 4)}}>
        <EmptySeat frame={frame} glow={1} />
      </At>
      <At x={SEAT_X[2] - (1 - come) * 420} y={seatsY} style={{opacity: ramp(frame, SIT - 10, SIT - 7)}}>
        <Person l={PEOPLE[0]} size={SEAT} seed={4} ring={C.magenta} look={seated ? [6, 0] : [8, 0]} />
        <div style={{position: 'absolute', right: -22, bottom: -14}}>
          <Megaphone size={84} />
        </div>
      </At>

      <At
        x={72}
        y={cardY}
        w={936}
        h={420}
        style={{
          background: '#fff',
          border: `6px solid ${C.lilac}`,
          borderRadius: 48,
          boxSizing: 'border-box',
          opacity: Math.min(1, card * 1.4),
          transform: `translateY(${(1 - card) * 140}px)`,
        }}
      >
        <svg width={924} height={408} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
          {[130, 204, 278].map((y) => (
            <path key={y} d={`M48 ${y} H876`} stroke="#e9dbfa" strokeWidth={4} strokeDasharray="4 16" strokeLinecap="round" />
          ))}
          <path d={`${d} L${tip[0]} 372 L48 372Z`} fill={C.magenta} opacity={0.1} />
          <path d={d} fill="none" stroke={C.magenta} strokeWidth={15} strokeLinecap="round" strokeLinejoin="round" />
          {pts.slice(1, -1).map(([x, y]) => (
            <path key={x} d={heartPath(x, y, 0.36)} fill={C.magenta} stroke="#fff" strokeWidth={5} />
          ))}
        </svg>
        {/* same word as on the flat chart, on the side the curve has not reached */}
        <div style={{position: 'absolute', left: 48, top: 34, ...textStyle(68, 700, C.inkSoft)}}>משתמשים</div>
        <At x={tip[0] - 58} y={tip[1] - 58} style={{transform: `scale(${0.9 + 0.1 * heartbeat(frame)})`}}>
          <AppTile size={116} />
        </At>
      </At>
      {frame > TOP - 2 ? <HeartBurst x={72 + 866} y={cardY + 58} at={TOP} n={9} reach={220} /> : null}
    </Scene>
  );
};

// ─── the reel ──────────────────────────────────────────────────────────────

export const Reel3Sales: React.FC = () => (
  <AbsoluteFill style={{background: C.night}}>
    <TransitionSeries>
      <TransitionSeries.Sequence durationInFrames={S[0]}>
        <Opening />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={slide({direction: 'from-left'})} timing={pushTiming} />
      <TransitionSeries.Sequence durationInFrames={S[1]}>
        <Weekend />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={slide({direction: 'from-left'})} timing={pushTiming} />
      <TransitionSeries.Sequence durationInFrames={S[2]}>
        <NoUsers />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={heartIris()} timing={heartTiming} />
      <TransitionSeries.Sequence durationInFrames={S[3]}>
        <OpenMission />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={slide({direction: 'from-left'})} timing={pushTiming} />
      <TransitionSeries.Sequence durationInFrames={S[4]}>
        <Joins />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={heartIris()} timing={heartTiming} />
      <TransitionSeries.Sequence durationInFrames={S[5]}>
        <EndCard text={'*חלק* *ברקמה*\nבמקום משכורת'} size={124} words={END.w} />
        <Voice line={END} />
      </TransitionSeries.Sequence>
    </TransitionSeries>
    <Thread until={REEL3_FRAMES - S[5] + 10} />
  </AbsoluteFill>
);
