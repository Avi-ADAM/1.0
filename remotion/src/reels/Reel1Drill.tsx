/**
 * Reel 1 — the drill and the room.
 * What sits in the closet is worth something, and there are two ways to let it
 * work: a standing rikma, or now and then through the concierge.
 */
import React from 'react';
import {AbsoluteFill, Easing, interpolate, useCurrentFrame} from 'remotion';
import {TransitionSeries} from '@remotion/transitions';
import {slide} from '@remotion/transitions/slide';
import {
  arc,
  At,
  C,
  EndCard,
  FONT,
  Heart,
  HEART_FRAMES,
  heartbeat,
  HeartBurst,
  heartIris,
  heartTiming,
  PEOPLE,
  Person,
  polar,
  popAt,
  PUSH_FRAMES,
  pushTiming,
  ramp,
  reelLength,
  Say,
  Scene,
  Thread,
} from './kit';
import {Bed, Broom, Car, Drill, EmptyRoom, Ladder, Pot, Shekel, Tag, Wrench} from './props';
import {sceneFor, Voice, voiceOf} from './voice';

const T = [PUSH_FRAMES, PUSH_FRAMES, HEART_FRAMES, PUSH_FRAMES, HEART_FRAMES] as const;
const say = voiceOf('reel1-drill');
const HOOK = say('hook', 3);
const S1 = say('s1', 7);
const S2 = say('s2', 7);
const S3 = say('s3', 11);
const S4 = say('s4', 7);
const END = say('end', 11);
const S = [
  sceneFor(HOOK, T[0]),
  sceneFor(S1, T[1]),
  sceneFor(S2, T[2]),
  sceneFor(S3, T[3]),
  sceneFor(S4, T[4], 5),
  END.end + 18,
] as const;
export const REEL1_FRAMES = reelLength(S, T);

// ─── opening: one drill, then two ──────────────────────────────────────────

const Opening: React.FC = () => {
  const frame = useCurrentFrame();
  const two = popAt(frame, HOOK.w[5] - 3, 12, 120);
  const shake = Math.sin(frame * 2.4) * 2.2;
  return (
    <Scene tone="night">
      <Voice line={HOOK} />
      <Say
        instant
        tone="night"
        size={124}
        text={'המקדחה שלך\nיכולה לעבוד\nבשבילך. *פעמיים.*'}
        accent={C.gold}
      />
      {/* the first one steps aside, and there are two of them, back to back */}
      <At
        x={230 - two * 190}
        y={790 - two * 58}
        style={{transform: `translateX(${shake}px) scale(${1 - two * 0.24})`, transformOrigin: '0% 50%'}}
      >
        <Drill size={620} spin={frame} />
      </At>
      <At
        x={569}
        y={792}
        style={{
          opacity: Math.min(1, two * 1.6),
          transform: `translateX(${-shake + (1 - two) * -160}px) scaleX(-1) scale(${0.5 + two * 0.5})`,
        }}
      >
        <Drill size={471} spin={frame} />
      </At>
    </Scene>
  );
};

// ─── 1: the closet opens ───────────────────────────────────────────────────

const Zzz: React.FC<{x: number; y: number; at: number}> = ({x, y, at}) => {
  const frame = useCurrentFrame();
  return (
    <>
      {[0, 1, 2].map((i) => {
        const t = (((frame - at - i * 13) % 39) + 39) % 39;
        if (frame < at + i * 13) return null;
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: x + t * 1.5 + Math.sin(t / 5) * 8,
              top: y - t * 3.1,
              fontFamily: FONT,
              fontWeight: 800,
              fontSize: 34 + t * 0.9,
              color: C.lilac,
              opacity: Math.sin((t / 39) * Math.PI),
            }}
          >
            z
          </div>
        );
      })}
    </>
  );
};

const Door: React.FC<{side: 'left' | 'right'; open: number; w: number; h: number}> = ({side, open, w, h}) => (
  <div
    style={{
      position: 'absolute',
      top: 0,
      [side]: 0,
      width: w,
      height: h,
      transformOrigin: side === 'left' ? '0% 50%' : '100% 50%',
      transform: `perspective(1500px) rotateY(${(side === 'left' ? -1 : 1) * 101 * open}deg)`,
      background: '#7a52d6',
      border: '7px solid #9a7bec',
      borderRadius: 10,
      boxSizing: 'border-box',
    }}
  >
    <div style={{position: 'absolute', inset: 22, border: '5px solid #6440bd', borderRadius: 8}} />
    <div
      style={{
        position: 'absolute',
        top: h / 2 - 34,
        [side === 'left' ? 'right' : 'left']: 34,
        width: 15,
        height: 68,
        borderRadius: 9,
        background: C.gold,
      }}
    />
  </div>
);

const Closet: React.FC = () => {
  const frame = useCurrentFrame();
  const open = ramp(frame, S1.w[3] - 12, S1.w[4] + 12, Easing.inOut(Easing.cubic));
  const top = 860;
  const h = 460;
  return (
    <Scene tone="night">
      <Voice line={S1} />
      <Say tone="night" size={104} text={'כמה *כסף* יושב\nאצלכם במחסן\nולא עובד?'} accent={C.gold} words={S1.w} />

      {/* the house, cut open */}
      <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
        <path d="M44 858 L540 676 L1036 858Z" fill="#4a3390" />
        <path d="M44 858 L540 676 L1036 858" fill="none" stroke={C.lilac} strokeWidth={14} strokeLinejoin="round" strokeLinecap="round" />
        <path d={'M540 836 C520 818 498 806 498 787 C498 775 507 767 518 767 C528 767 536 772 540 779 C544 772 552 767 562 767 C573 767 582 775 582 787 C582 806 560 818 540 836Z'} fill={C.heart} opacity={0.9} />
        <rect x={72} y={top} width={936} height={h} fill="#201447" stroke={C.lilac} strokeWidth={12} />
        <rect x={420} y={top + 6} width={12} height={h - 12} fill={C.lilac} />
        <path d="M30 1326 H1050" stroke={C.lilac} strokeWidth={14} strokeLinecap="round" />
      </svg>

      {/* the empty room */}
      <At x={104} y={top + 72}>
        <EmptyRoom size={290} />
      </At>
      <Zzz x={206} y={top + 300} at={S1.w[4]} />

      {/* the closet */}
      <At x={438} y={top + 8} w={562} h={h - 14}>
        <div style={{position: 'absolute', inset: 0, background: '#150c33'}} />
        <div
          style={{
            position: 'absolute',
            inset: 0,
            opacity: open,
            background: `radial-gradient(ellipse at 50% 30%, rgba(247,207,74,0.30), transparent 72%)`,
          }}
        />
        {/* shelf */}
        <div style={{position: 'absolute', left: 14, top: 276, width: 360, height: 16, borderRadius: 6, background: '#7a52d6'}} />
        <At x={34} y={72}>
          <Drill size={300} style={{filter: 'saturate(0.75)'}} />
        </At>
        <At x={52} y={330} w={120} h={106} style={{background: '#b98452', borderRadius: 8}}>
          <div style={{position: 'absolute', left: 48, top: 0, width: 24, height: 106, background: '#d9ad7c'}} />
        </At>
        <At x={186} y={354} w={150} h={82} style={{background: '#9c6b3d', borderRadius: 8}}>
          <div style={{position: 'absolute', left: 62, top: 0, width: 26, height: 82, background: '#c4935f'}} />
        </At>
        <At x={378} y={38}>
          <Ladder size={396} style={{transform: 'rotate(4deg)'}} />
        </At>
        <Door side="left" open={open} w={281} h={h - 14} />
        <Door side="right" open={open} w={281} h={h - 14} />
      </At>
      <Zzz x={720} y={top + 90} at={S1.w[4] + 6} />
    </Scene>
  );
};

// ─── 2: everything gets a tag ──────────────────────────────────────────────

const swingOf = (frame: number, at: number) =>
  frame < at ? 0 : 24 * Math.exp(-(frame - at) / 16) * Math.cos((frame - at) / 3.6);

const Tagged: React.FC<{x: number; y: number; at: number; tagX: number; tagY: number; children: React.ReactNode}> = ({
  x,
  y,
  at,
  tagX,
  tagY,
  children,
}) => {
  const frame = useCurrentFrame();
  const p = popAt(frame, at);
  const t = popAt(frame, at + 8, 11, 170);
  return (
    <At x={x} y={y} style={{transform: `scale(${0.6 + 0.4 * p})`, opacity: Math.min(1, p * 1.3)}}>
      {children}
      <At x={tagX} y={tagY - (1 - t) * 90} style={{opacity: Math.min(1, t * 1.5)}}>
        <Tag size={122} swing={swingOf(frame, at + 10)} />
      </At>
    </At>
  );
};

const SKILLS: {word: string; icon: React.ReactNode}[] = [
  {word: 'לנקות,', icon: <Broom size={150} />},
  {word: 'להסיע,', icon: <Car size={156} />},
  {word: 'לבשל,', icon: <Pot size={150} />},
  {word: 'לתקן.', icon: <Wrench size={150} />},
];

const TURN = S2.w[4] - 3;

const Tags: React.FC = () => {
  const frame = useCurrentFrame();
  const leave = ramp(frame, TURN - 6, TURN + 6, Easing.in(Easing.cubic));
  return (
    <Scene tone="night">
      <Voice line={S2} />
      <Say tone="night" size={116} text={'מקדחה, סולם,\nחדר ריק.'} words={S2.w} out={TURN - 9} />
      <AbsoluteFill style={{transform: `translateX(${leave * 1100}px)`}}>
        <Tagged x={590} y={640} at={S2.w[0] - 2} tagX={196} tagY={196}>
          <Drill size={400} />
        </Tagged>
        <Tagged x={130} y={600} at={S2.w[1] - 2} tagX={86} tagY={250}>
          <Ladder size={600} />
        </Tagged>
        <Tagged x={570} y={1010} at={S2.w[2] - 4} tagX={236} tagY={148}>
          <EmptyRoom size={330} lit={ramp(frame, S2.w[2] + 2, S2.w[2] + 12)} />
        </Tagged>
      </AbsoluteFill>

      {frame > TURN - 2 ? (
        <>
          <Say tone="night" size={116} text={'וגם *המיומנויות*\nשלכם:'} words={S2.w.slice(4).map((f) => f + 4)} />
          {SKILLS.map((s, i) => {
            // the four places are laid out first, and each is filled as its word is said
            const at = S2.w[7 + i] - 4;
            const place = popAt(frame, TURN + 4 + i * 4);
            const p = popAt(frame, at);
            const t = popAt(frame, at + 8, 11, 170);
            const col = i % 2 === 0 ? 556 : 72;
            const row = 590 + Math.floor(i / 2) * 338;
            return (
              <At
                key={s.word}
                x={col}
                y={row}
                w={452}
                h={308}
                style={{
                  background: frame < at ? 'transparent' : C.plum,
                  border: `5px ${frame < at ? 'dashed' : 'solid'} ${C.plumLine}`,
                  borderRadius: 40,
                  boxSizing: 'border-box',
                  opacity: Math.min(1, place * 1.4),
                  transform: `scale(${frame < at ? 0.7 + 0.3 * place : 0.92 + 0.08 * p})`,
                }}
              >
                <At x={238} y={24} style={{opacity: Math.min(1, p * 1.4), transform: `scale(${0.6 + 0.4 * p})`}}>
                  {s.icon}
                </At>
                <At x={52} y={-6 - (1 - t) * 60} style={{opacity: Math.min(1, t * 1.5)}}>
                  <Tag size={112} swing={swingOf(frame, at + 10)} />
                </At>
                <div
                  style={{
                    position: 'absolute',
                    bottom: 22,
                    right: 44,
                    direction: 'rtl',
                    fontFamily: FONT,
                    fontWeight: 800,
                    fontSize: 82,
                    lineHeight: 1.1,
                    color: '#fff',
                    opacity: Math.min(1, p * 1.4),
                  }}
                >
                  {s.word}
                </div>
              </At>
            );
          })}
        </>
      ) : null}
    </Scene>
  );
};

// ─── 3: a standing rikma ───────────────────────────────────────────────────

const RING = {cx: 540, cy: 1010, r: 236, r0: 118, r1: 186};
const SLICE = ['#8b5cf6', '#f5b301', '#ff7ac1', '#5b2bbd', C.magenta];

// the drill takes its seat on "משימה", and the income goes out on "ומקבלים"
const SIT = S3.w[6] - 4;
const PAY = S3.w[7] - 2;

/** Shares that move as people give: four partners, then five. */
const Rikma: React.FC = () => {
  const frame = useCurrentFrame();
  const join = popAt(frame, SIT, 16, 90);
  const fly = ramp(frame, SIT - 24, SIT + 2, Easing.inOut(Easing.cubic));
  const grow = ramp(frame, PAY - 2, PAY + 32, Easing.inOut(Easing.cubic));
  const before = [30, 26, 24, 20, 0];
  const joined = [25, 22, 20, 17, 16];
  const after = [22, 18, 19, 15, 26];
  const shares = before.map((b, i) => {
    const mid = b + (joined[i] - b) * Math.min(1, join);
    return mid + (after[i] - mid) * grow;
  });
  const total = shares.reduce((a, b) => a + b, 0);
  let angle = -30 + frame * 0.12;
  const seats = shares.map((s, i) => {
    const a0 = angle;
    angle += (s / total) * 360;
    return {a0, a1: angle, mid: (a0 + angle) / 2, i};
  });
  const enter = popAt(frame, 10, 16, 110);
  const drillX = interpolate(fly, [0, 1], [-330, 0]);
  const newcomer = polar(RING.cx, RING.cy, RING.r, seats[4].mid);
  return (
    <Scene tone="day">
      <Voice line={S3} />
      <Say tone="day" size={116} text={'*רקמה* *קבועה:*'} words={S3.w} />
      <Say
        tone="day"
        size={80}
        y={410}
        words={S3.w.slice(2)}
        text={'מביאים משאב או\nלוקחים משימה, ומקבלים\n*חלק* *בהכנסות.*'}
      />

      <AbsoluteFill
        style={{
          transform: `scale(${0.8 + 0.2 * enter})`,
          transformOrigin: `${RING.cx}px ${RING.cy}px`,
          opacity: Math.min(1, enter * 1.3),
        }}
      >
        <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
          <circle
            cx={RING.cx}
            cy={RING.cy}
            r={RING.r}
            fill="none"
            stroke={C.magenta}
            strokeWidth={8}
            strokeDasharray="28 20"
            strokeDashoffset={-frame * 1.4}
            strokeLinecap="round"
          />
          {seats.map((s) =>
            s.a1 - s.a0 > 3 ? (
              <path key={s.i} d={arc(RING.cx, RING.cy, RING.r0, RING.r1, s.a0 + 1.6, s.a1 - 1.6)} fill={SLICE[s.i]} />
            ) : null
          )}
        </svg>
        <At x={RING.cx - 76} y={RING.cy - 72} style={{transform: `scale(${heartbeat(frame)})`}}>
          <Heart size={152} color={C.heart} />
        </At>

        {/* income going out, more of it to whoever holds more */}
        {seats.map((s) =>
          Array.from({length: Math.round(shares[s.i] / 9)}, (_, k) => {
            const t = ramp(frame, PAY + k * 8 + s.i * 2, PAY + 20 + k * 8 + s.i * 2, Easing.inOut(Easing.quad));
            if (t <= 0 || t >= 1) return null;
            const [x, y] = polar(RING.cx, RING.cy, 50 + t * (RING.r - 50), s.mid + (k - 1) * 7);
            return <Shekel key={`${s.i}-${k}`} size={62} style={{position: 'absolute', left: x - 31, top: y - 31}} />;
          })
        )}

        {seats.map((s) => {
          const [x, y] = polar(RING.cx, RING.cy, RING.r, s.mid);
          const p = s.i === 4 ? join : popAt(frame, 12 + s.i * 4);
          const size = 132 + (shares[s.i] - 20) * 2.2;
          return (
            <At
              key={s.i}
              x={x - size / 2}
              y={y - size / 2}
              style={{transform: `scale(${p})`, opacity: Math.min(1, p * 1.4)}}
            >
              <Person l={PEOPLE[[1, 2, 3, 4, 0][s.i]]} size={size} seed={s.i} ring={SLICE[s.i]} />
            </At>
          );
        })}
      </AbsoluteFill>

      {/* the drill comes in and takes a seat */}
      <At
        x={newcomer[0] - 150 + drillX}
        y={newcomer[1] - 120 - Math.sin(fly * Math.PI) * 90}
        style={{
          transform: `scale(${1 - 0.55 * Math.min(1, join)}) translate(${join * -70}px, ${join * 130}px)`,
          opacity: ramp(frame, SIT - 26, SIT - 22),
        }}
      >
        <Drill size={300} spin={frame} />
      </At>
      <HeartBurst x={newcomer[0]} y={newcomer[1]} at={SIT + 4} n={8} reach={200} />
    </Scene>
  );
};

// ─── 4: now and then, through the concierge ────────────────────────────────

const PW = 880;
const PH = 158;
const piecePath = (socket: boolean, tab: boolean) => {
  const c = PW / 2;
  const r = 27;
  const k = 28;
  return [
    `M${k} 0`,
    socket ? `H${c - r} A${r} ${r} 0 0 0 ${c + r} 0` : '',
    `H${PW - k} A${k} ${k} 0 0 1 ${PW} ${k} V${PH - k} A${k} ${k} 0 0 1 ${PW - k} ${PH}`,
    tab ? `H${c + r} A${r} ${r} 0 0 1 ${c - r} ${PH}` : '',
    `H${k} A${k} ${k} 0 0 1 0 ${PH - k} V${k} A${k} ${k} 0 0 1 ${k} 0Z`,
  ].join(' ');
};

const PIECES = [
  {text: 'החדר של אחד,', icon: <Bed size={112} />, bg: '#5b2bbd', who: 1, from: -1},
  {text: 'הניקיון של שנייה,', icon: <Broom size={112} />, bg: '#8f1fa8', who: 2, from: 1},
  {text: 'ההסעה של שלישי.', icon: <Car size={116} />, bg: '#c2006e', who: 5, from: -1},
];

const WISH = 'סוף שבוע שקט בצפון';
// the thread goes round while the third part is still being named
const SEW = S4.w[13] - 12;

const Concierge: React.FC = () => {
  const frame = useCurrentFrame();
  const bubble = popAt(frame, 8, 15, 130);
  const typed = Math.floor(ramp(frame, 13, S4.w[5] - 2, Easing.linear) * WISH.length);
  const close = ramp(frame, SEW, SEW + 22, Easing.inOut(Easing.cubic));
  const squeeze = 1 - 0.03 * Math.sin(Math.PI * ramp(frame, SEW, SEW + 14, Easing.linear));
  const top = 742;
  const mask = React.useId();
  return (
    <Scene tone="day">
      <Voice line={S4} />
      <Say tone="day" size={104} text={"או *מדי* *פעם*\nדרך הקונסיירז':"} words={S4.w} />

      {/* the customer writes what she needs */}
      <At
        x={72}
        y={540}
        w={936}
        style={{
          display: 'flex',
          direction: 'rtl',
          alignItems: 'center',
          gap: 22,
          opacity: Math.min(1, bubble * 1.4),
          transform: `translateY(${(1 - bubble) * 50}px)`,
        }}
      >
        <Person l={PEOPLE[6]} size={148} seed={3} ring={C.magenta} />
        <div
          style={{
            background: '#fff',
            border: `6px solid ${C.magenta}`,
            borderRadius: '44px 10px 44px 44px',
            padding: '24px 38px 26px',
            minWidth: 610,
            fontFamily: FONT,
            fontWeight: 600,
            fontSize: 62,
            lineHeight: 1.15,
            color: C.ink,
            whiteSpace: 'nowrap',
          }}
        >
          {WISH.slice(0, typed)}
          <span style={{opacity: frame % 16 < 9 && frame < S4.w[8] ? 1 : 0, color: C.magenta, fontWeight: 400}}>|</span>
        </div>
      </At>

      <HeartBurst x={540} y={top + PH * 3 + 24} at={SEW + 20} n={9} reach={330} />

      {/* the parts click into one package */}
      <AbsoluteFill style={{transform: `scale(${squeeze})`, transformOrigin: '540px 980px'}}>
        {PIECES.map((p, i) => {
          const at = S4.w[5 + i * 3] - 6;
          const s = popAt(frame, at, 15, 120);
          return (
            <At
              key={p.text}
              x={100}
              y={top + i * PH}
              w={PW}
              h={PH}
              style={{
                zIndex: 3 - i,
                opacity: ramp(frame, at, at + 4),
                transform: `translateX(${(1 - s) * p.from * 760}px) rotate(${(1 - s) * p.from * 7}deg)`,
              }}
            >
              <svg width={PW} height={PH + 40} style={{position: 'absolute', overflow: 'visible'}}>
                <path d={piecePath(i > 0, i < 2)} fill={p.bg} stroke="#fff" strokeWidth={6} />
              </svg>
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  display: 'flex',
                  direction: 'rtl',
                  alignItems: 'center',
                  padding: '0 26px',
                  gap: 24,
                }}
              >
                {p.icon}
                <span style={{fontFamily: FONT, fontWeight: 800, fontSize: 68, color: '#fff', flex: 1, whiteSpace: 'nowrap'}}>
                  {p.text}
                </span>
                <Person l={PEOPLE[p.who]} size={116} seed={i} />
              </div>
            </At>
          );
        })}
      </AbsoluteFill>

      {/* and are stitched together */}
      <svg width={1080} height={1920} style={{position: 'absolute', inset: 0, zIndex: 9}}>
        <defs>
          <mask id={mask} maskUnits="userSpaceOnUse" x={0} y={0} width={1080} height={1920}>
            <rect
              x={76}
              y={top - 24}
              width={PW + 48}
              height={PH * 3 + 48}
              rx={52}
              fill="none"
              stroke="#fff"
              strokeWidth={26}
              pathLength={1}
              strokeDasharray="1 1"
              strokeDashoffset={1 - close}
            />
          </mask>
        </defs>
        <rect
          x={76}
          y={top - 24}
          width={PW + 48}
          height={PH * 3 + 48}
          rx={52}
          fill="none"
          stroke={C.magenta}
          strokeWidth={9}
          strokeDasharray="28 20"
          strokeLinecap="round"
          mask={`url(#${mask})`}
        />
      </svg>
      <At x={540 - 70} y={top + PH * 3 - 40} style={{zIndex: 10, transform: `scale(${popAt(frame, SEW + 18, 10, 170) * heartbeat(frame - SEW - 26)})`}}>
        <Heart size={140} color={C.magenta} style={{filter: 'drop-shadow(0 0 0 #fff)'}} />
      </At>
    </Scene>
  );
};

// ─── the reel ──────────────────────────────────────────────────────────────

export const Reel1Drill: React.FC = () => (
  <AbsoluteFill style={{background: C.night}}>
    <TransitionSeries>
      <TransitionSeries.Sequence durationInFrames={S[0]}>
        <Opening />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={slide({direction: 'from-left'})} timing={pushTiming} />
      <TransitionSeries.Sequence durationInFrames={S[1]}>
        <Closet />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={slide({direction: 'from-left'})} timing={pushTiming} />
      <TransitionSeries.Sequence durationInFrames={S[2]}>
        <Tags />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={heartIris()} timing={heartTiming} />
      <TransitionSeries.Sequence durationInFrames={S[3]}>
        <Rikma />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={slide({direction: 'from-left'})} timing={pushTiming} />
      <TransitionSeries.Sequence durationInFrames={S[4]}>
        <Concierge />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={heartIris()} timing={heartTiming} />
      <TransitionSeries.Sequence durationInFrames={S[5]}>
        <EndCard text={'מה שיש לכם\nכבר *שווה* *משהו*'} size={120} words={END.w} />
        <Voice line={END} />
      </TransitionSeries.Sequence>
    </TransitionSeries>
    <Thread until={REEL1_FRAMES - S[5] + 10} />
  </AbsoluteFill>
);
