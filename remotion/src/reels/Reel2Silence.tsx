/**
 * Reel 2 — silence is consent.
 * Six people read, nobody answers, a week goes by. In a rikma the same question
 * has a consent clock, and whoever stays silent agrees.
 */
import React from 'react';
import {AbsoluteFill, Easing, useCurrentFrame} from 'remotion';
import {TransitionSeries} from '@remotion/transitions';
import {slide} from '@remotion/transitions/slide';
import {
  arc,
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
import {Cricket} from './props';
import {sceneFor, Voice, voiceOf} from './voice';

const T = [PUSH_FRAMES, PUSH_FRAMES, HEART_FRAMES, PUSH_FRAMES, HEART_FRAMES] as const;
const say = voiceOf('reel2-silence');
const HOOK = say('hook', 3);
const S1 = say('s1', 7);
const S2 = say('s2', 7);
const S3 = say('s3', 11);
const S3B = say('s3b', S3.end + 9);
const S4 = say('s4', 7);
const END = say('end', 11);
const S = [
  sceneFor(HOOK, T[0]),
  sceneFor(S1, T[1], 34), // nobody answers: this is where the cricket gets its moment
  sceneFor(S2, T[2]),
  sceneFor(S3B, T[3], 8),
  sceneFor(S4, T[4], 10),
  END.end + 18,
] as const;
export const REEL2_FRAMES = reelLength(S, T);

const SIX = [0, 1, 2, 3, 4, 5];
const QUESTION = 'מי בעד?';

const textStyle = (size: number, weight = 800, color: string = C.ink): React.CSSProperties => ({
  fontFamily: FONT,
  fontWeight: weight,
  fontSize: size,
  lineHeight: 1.1,
  color,
  direction: 'rtl',
  whiteSpace: 'nowrap',
});

// ─── opening: six people looking elsewhere ─────────────────────────────────

const AWAY: [number, number][] = [
  [-9, -4],
  [9, -5],
  [8, 5],
  [-8, 5],
  [0, -8],
  [9, 0],
];

const Opening: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <Scene tone="night">
      <Voice line={HOOK} />
      <Say instant tone="night" size={128} text={'ההחלטה *תקועה*\nכי אף אחד\nלא עונה?'} />
      {SIX.map((i) => {
        // now and then the eyes jump to the other side, never to the viewer
        const flip = frame > 26 + i * 5 && frame < 58 + i * 3 ? -1 : 1;
        const [lx, ly] = AWAY[i];
        return (
          <At
            key={i}
            x={92 + (i % 3) * 314}
            y={790 + Math.floor(i / 3) * 290 + Math.sin(frame / 14 + i) * 5}
          >
            <Person
              l={PEOPLE[i]}
              size={262}
              seed={i}
              look={[lx * flip || ly, ly]}
              mouth={i === 3 ? 'open' : 'flat'}
              ring={C.plumLine}
            />
          </At>
        );
      })}
    </Scene>
  );
};

// ─── 1: read by six ────────────────────────────────────────────────────────

const Ticks: React.FC<{size: number; read: number}> = ({size, read}) => (
  <svg width={size} height={size * 0.6} viewBox="0 0 100 60" style={{display: 'block'}}>
    <g
      fill="none"
      stroke={read > 0.5 ? C.magenta : '#a99cc9'}
      strokeWidth={10}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M8 32 L24 48 L56 12" />
      <path d="M42 42 L48 48 L90 12" />
    </g>
  </svg>
);

const Chirp: React.FC<{x: number; y: number; at: number}> = ({x, y, at}) => {
  const frame = useCurrentFrame();
  if (frame < at) return null;
  const t = (frame - at) % 22;
  return (
    <svg width={200} height={200} viewBox="0 0 200 200" style={{position: 'absolute', left: x, top: y}}>
      {[0, 1, 2].map((i) => {
        const p = ramp(t, i * 4, i * 4 + 5);
        const off = ramp(t, 14, 21);
        const r = 34 + i * 30;
        return (
          <path
            key={i}
            d={`M${100 - r * 0.7} ${150 - r * 0.8} A${r} ${r} 0 0 1 ${100 + r * 0.7} ${150 - r * 0.8}`}
            fill="none"
            stroke="#a5d86b"
            strokeWidth={10}
            strokeLinecap="round"
            opacity={p * (1 - off)}
          />
        );
      })}
    </svg>
  );
};

const HOP = S1.end - 4;

const Chat: React.FC = () => {
  const frame = useCurrentFrame();
  const phone = popAt(frame, 2, 17, 120);
  const msg = popAt(frame, 8, 14, 170);
  const hop = ramp(frame, HOP, HOP + 14, Easing.linear);
  const buzz = frame > HOP + 16 && (frame - HOP - 16) % 22 < 13 ? Math.sin(frame * 2.6) * 7 : 0;
  return (
    <Scene tone="night">
      <Voice line={S1} />
      <Say tone="night" size={116} text={'*שישה* קראו.\nאף אחד לא ענה.'} words={S1.w} />
      <At
        x={130}
        y={590}
        w={820}
        h={840}
        style={{
          background: '#f3eaff',
          border: `18px solid #0a0619`,
          outline: `5px solid ${C.plumLine}`,
          borderRadius: 74,
          boxSizing: 'border-box',
          overflow: 'hidden',
          transform: `translateY(${(1 - phone) * 260}px)`,
          opacity: Math.min(1, phone * 1.4),
        }}
      >
        <div
          style={{
            height: 124,
            background: C.violet,
            display: 'flex',
            direction: 'rtl',
            alignItems: 'center',
            gap: 22,
            padding: '0 36px',
          }}
        >
          <div
            style={{
              width: 78,
              height: 78,
              borderRadius: 99,
              background: '#fff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Heart size={52} color={C.magenta} />
          </div>
          <span style={textStyle(54, 700, '#fff')}>הקבוצה שלנו</span>
        </div>

        {/* the question */}
        <At
          x={286}
          y={168}
          w={460}
          h={206}
          style={{
            background: '#fff',
            borderRadius: '46px 12px 46px 46px',
            transform: `scale(${msg})`,
            transformOrigin: '100% 0%',
          }}
        >
          <div style={{position: 'absolute', right: 40, top: 26, ...textStyle(104)}}>{QUESTION}</div>
          <div style={{position: 'absolute', left: 30, bottom: 22}}>
            <Ticks size={66} read={ramp(frame, S1.w[1], S1.w[1] + 2)} />
          </div>
        </At>

        {/* who has seen it */}
        {SIX.map((i) => {
          const p = popAt(frame, S1.w[1] - 2 + i * 4, 12, 190);
          return (
            <At key={i} x={660 - i * 122} y={404} style={{transform: `scale(${p})`}}>
              <Person l={PEOPLE[i]} size={104} seed={i} look={AWAY[i]} mouth="flat" ring={C.violet} />
            </At>
          );
        })}

        {/* and who answers */}
        <At
          x={210 + (1 - hop) * 420}
          y={590 - Math.abs(Math.sin(hop * Math.PI * 2)) * 80}
          style={{opacity: ramp(frame, HOP - 2, HOP + 1)}}
        >
          <Cricket size={270} chirp={buzz} />
        </At>
        <Chirp x={340} y={440} at={HOP + 16} />
        <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: 26, background: '#dccbf7'}} />
      </At>
    </Scene>
  );
};

// ─── 2: a week goes by ─────────────────────────────────────────────────────

const DAYS = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];

const Page: React.FC<{day: number; tear: number}> = ({day, tear}) => (
  <div
    style={{
      position: 'absolute',
      inset: 0,
      background: '#fff',
      borderRadius: '0 0 38px 38px',
      transformOrigin: '50% 0%',
      transform: `perspective(1400px) rotateX(${tear * 100}deg) translateY(${tear * -20}px)`,
      opacity: 1 - ramp(tear, 0.75, 1),
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 34,
      backfaceVisibility: 'hidden',
    }}
  >
    <div style={textStyle(150)}>{DAYS[day]}</div>
    <div style={{display: 'flex', direction: 'rtl', gap: 18}}>
      {DAYS.map((d, i) => (
        <div
          key={d}
          style={{width: 44, height: 44, borderRadius: 99, background: i <= day ? C.magenta : '#e6d9f7'}}
        />
      ))}
    </div>
  </div>
);

const Week: React.FC = () => {
  const frame = useCurrentFrame();
  const START = 14;
  const STEP = 8;
  const t = Math.max(0, (frame - START) / STEP);
  const day = Math.min(6, Math.floor(t));
  const tear = day < 6 ? ramp(t - day, 0.15, 1, Easing.in(Easing.quad)) : 0;
  const cal = popAt(frame, 2, 16, 120);
  const web = ramp(frame, S2.w[2], S2.w[4] + 8, Easing.inOut(Easing.cubic));
  const flips = frame > START && frame < START + STEP * 6;
  return (
    <Scene tone="night">
      <Voice line={S2} />
      <Say tone="night" size={104} text={'עבר שבוע, וההחלטה\nעדיין *תקועה.*'} words={S2.w} />

      <AbsoluteFill style={{transform: `translateY(${(1 - cal) * 200}px)`, opacity: Math.min(1, cal * 1.4)}}>
        <At x={420} y={546 - (flips ? Math.abs(Math.sin((t * Math.PI) / 1)) * 34 : 0)}>
          <Cricket size={210} />
        </At>
        <At x={210} y={690} w={660} h={106} style={{background: C.magenta, borderRadius: '38px 38px 0 0'}}>
          {[120, 330, 540].map((x) => (
            <div
              key={x}
              style={{position: 'absolute', left: x - 13, top: -30, width: 26, height: 74, borderRadius: 20, background: '#e9dcff'}}
            />
          ))}
        </At>
        <At x={210} y={796} w={660} h={384}>
          <div
            style={{position: 'absolute', left: 18, right: 18, bottom: -18, height: 60, background: '#cbb6ec', borderRadius: '0 0 38px 38px'}}
          />
          {day < 6 ? <Page day={day + 1} tear={0} /> : null}
          <Page day={day} tear={tear} />
        </At>
      </AbsoluteFill>

      {/* the question is still there, gathering cobwebs */}
      <At
        x={300}
        y={1246}
        w={480}
        h={156}
        style={{background: '#b9a9d8', borderRadius: '40px 12px 40px 40px', transform: 'rotate(-2deg)'}}
      >
        <div style={{position: 'absolute', right: 52, top: 26, ...textStyle(92, 800, '#3a2766')}}>{QUESTION}</div>
        <svg width={480} height={156} style={{position: 'absolute', inset: 0, opacity: web}}>
          <g fill="none" stroke="#fff" strokeWidth={3.5} strokeLinecap="round">
            <path d="M0 38 L0 150 M4 6 L132 6 M4 6 L104 76 M4 6 L52 136" />
            <path d="M2 52 Q18 46 24 64 Q32 40 42 34 Q36 20 52 6" />
            <path d="M2 96 Q28 84 38 104 Q54 68 74 56 Q66 28 92 6" />
          </g>
        </svg>
      </At>
    </Scene>
  );
};

// ─── 3: the consent clock ──────────────────────────────────────────────────

const Clock: React.FC<{size: number; left: number}> = ({size, left}) => {
  const a = 360 * (1 - left);
  return (
    <svg width={size} height={size} viewBox="0 0 400 400" style={{display: 'block', overflow: 'visible'}}>
      <circle cx={200} cy={200} r={196} fill="#fff" />
      <circle cx={200} cy={200} r={168} fill="none" stroke="#ecdcfb" strokeWidth={38} />
      {left > 0.003 ? <path d={arc(200, 200, 149, 187, a, 359.9)} fill={C.magenta} /> : null}
      {Array.from({length: 12}, (_, i) => (
        <path
          key={i}
          d="M200 66 V82"
          stroke={C.lilac}
          strokeWidth={8}
          strokeLinecap="round"
          transform={`rotate(${i * 30} 200 200)`}
        />
      ))}
      <g transform={`rotate(${a} 200 200)`}>
        <path d="M200 200 V96" stroke={C.ink} strokeWidth={13} strokeLinecap="round" />
      </g>
      <circle cx={200} cy={200} r={15} fill={C.ink} />
    </svg>
  );
};

const Badge: React.FC<{kind: 'yes' | 'talk' | 'counter' | 'quiet'}> = ({kind}) => {
  const bg = {yes: C.magenta, talk: C.violet, counter: '#d99a00', quiet: '#9a8bbd'}[kind];
  return (
    <svg width={64} height={64} viewBox="0 0 64 64" style={{display: 'block'}}>
      <circle cx={32} cy={32} r={31} fill="#fff" />
      <circle cx={32} cy={32} r={27} fill={bg} />
      <g fill="none" stroke="#fff" strokeWidth={6} strokeLinecap="round" strokeLinejoin="round">
        {kind === 'yes' ? <path d="M20 33 L29 42 L45 23" /> : null}
        {kind === 'talk' ? <path d="M18 22 H46 V40 H34 L26 48 V40 H18Z" strokeWidth={5} /> : null}
        {kind === 'counter' ? <path d="M18 26 H44 L37 19 M46 38 H20 L27 45" strokeWidth={5} /> : null}
      </g>
      {kind === 'quiet' ? (
        <g fill="#fff">
          <circle cx={20} cy={32} r={4.5} />
          <circle cx={32} cy={32} r={4.5} />
          <circle cx={44} cy={32} r={4.5} />
        </g>
      ) : null}
    </svg>
  );
};

const ANSWERS = [
  {kind: 'yes', label: 'מאשר', who: 1},
  {kind: 'talk', label: 'פותח שיחה', who: 3},
  {kind: 'counter', label: 'הצעה נגדית', who: 5},
  {kind: 'quiet', label: 'שותק', who: 0},
] as const;

// each answer comes in on its own "מי"; the quiet one last, just before the next line speaks of it
const ANSWER_AT = [S3B.w[0], S3B.w[3], S3B.w[8], S3B.w[12]].map((f) => f - 3);

const ConsentClock: React.FC = () => {
  const frame = useCurrentFrame();
  const inn = popAt(frame, 12, 14, 120);
  const left = 1 - 0.72 * ramp(frame, 26, S3B.end + 8, Easing.linear);
  return (
    <Scene tone="day">
      <Voice line={S3} />
      <Voice line={S3B} />
      <Say tone="day" size={116} text={'ברקמה לכל הצעה\nיש *שעון* *הסכמה.*'} words={S3.w} />
      <At x={540 - 200} y={572} style={{transform: `scale(${inn})`, opacity: Math.min(1, inn * 1.4)}}>
        <Clock size={400} left={left} />
      </At>
      {ANSWERS.map((a, i) => {
        const p = popAt(frame, ANSWER_AT[i], 14, 160);
        const quiet = a.kind === 'quiet';
        return (
          <At
            key={a.kind}
            x={i % 2 === 0 ? 550 : 72}
            y={1006 + Math.floor(i / 2) * 146}
            w={458}
            h={126}
            style={{
              boxSizing: 'border-box',
              background: '#fff',
              border: `6px ${quiet ? 'dashed' : 'solid'} ${{yes: C.magenta, talk: C.violet, counter: '#d99a00', quiet: '#9a8bbd'}[a.kind]}`,
              borderRadius: 70,
              display: 'flex',
              direction: 'rtl',
              alignItems: 'center',
              gap: 18,
              paddingInlineStart: 8,
              opacity: Math.min(1, p * 1.4),
              transform: `translateY(${(1 - p) * 60}px)`,
            }}
          >
            <div style={{position: 'relative', width: 102, height: 102}}>
              <Person
                l={PEOPLE[a.who]}
                size={102}
                seed={i}
                mouth={quiet ? 'flat' : 'smile'}
                look={quiet ? [8, -4] : [0, 0]}
              />
              <div style={{position: 'absolute', left: -16, bottom: -12}}>
                <Badge kind={a.kind} />
              </div>
            </div>
            <span style={{...textStyle(56, 700), paddingInlineStart: 6}}>{a.label}</span>
          </At>
        );
      })}
    </Scene>
  );
};

// ─── 4: approved by itself ─────────────────────────────────────────────────

const ZERO = S4.w[2];
const STAMP = S4.w[4] - 3;

const Approved: React.FC = () => {
  const frame = useCurrentFrame();
  const card = popAt(frame, 4, 16, 120);
  const left = 0.28 * (1 - ramp(frame, 12, ZERO, Easing.linear));
  const ring = frame > ZERO && frame < ZERO + 16 ? Math.sin(frame * 2.7) * 9 : 0;
  const slam = ramp(frame, STAMP, STAMP + 6, Easing.in(Easing.cubic));
  const hit = frame - (STAMP + 6);
  const quake = hit >= 0 && hit < 12 ? Math.sin(hit * 2.6) * 12 * (1 - hit / 12) : 0;
  const jump = hit >= 0 ? Math.max(0, Math.sin((Math.min(hit, 16) / 16) * Math.PI)) * 26 : 0;
  return (
    <Scene tone="day">
      <Voice line={S4} />
      <Say tone="day" size={100} text={'ומי ששותק, *מסכים.*\nההצעה מאושרת לבד.'} words={S4.w} />

      <AbsoluteFill
        style={{
          transform: `translate(${quake * 0.6}px, ${(1 - card) * 220 + quake}px)`,
          opacity: Math.min(1, card * 1.4),
        }}
      >
        <At x={690} y={522 - jump}>
          <Cricket size={190} />
        </At>
        <At
          x={90}
          y={652}
          w={900}
          h={600}
          style={{background: '#fff', borderRadius: 56, border: `7px solid ${C.lilac}`, boxSizing: 'border-box'}}
        >
          <div style={{position: 'absolute', right: 52, top: 44, ...textStyle(124)}}>{QUESTION}</div>
          <At x={40} y={34} style={{transform: `rotate(${ring}deg)`}}>
            <Clock size={190} left={left} />
          </At>
          <div style={{position: 'absolute', right: 56, top: 226, width: 520, height: 30, borderRadius: 20, background: '#efe4fb'}} />
          <div style={{position: 'absolute', right: 56, top: 280, width: 390, height: 30, borderRadius: 20, background: '#efe4fb'}} />

          {/* two answered; when the clock runs out, the quiet ones agree */}
          {SIX.map((i) => {
            const said = i === 1 || i === 2;
            const at = said ? 0 : ZERO + 2 + [0, 0, 0, 5, 10, 15][i];
            const p = said ? 1 : popAt(frame, at, 12, 200);
            const yes = said || frame >= at;
            return (
              <At key={i} x={738 - i * 140} y={418}>
                <Person
                  l={PEOPLE[i]}
                  size={122}
                  seed={i}
                  mouth={yes ? 'smile' : 'flat'}
                  look={yes ? [0, 0] : AWAY[i]}
                  ring={yes ? C.magenta : '#cbbbe6'}
                />
                <div style={{position: 'absolute', left: -10, bottom: -14}}>
                  {yes ? (
                    <div style={{transform: `scale(${p})`}}>
                      <Check size={56} p={said ? 1 : ramp(frame, at + 2, at + 9)} />
                    </div>
                  ) : (
                    <Badge kind="quiet" />
                  )}
                </div>
              </At>
            );
          })}
        </At>
      </AbsoluteFill>

      {/* the stamp */}
      {frame >= STAMP ? (
        <At
          x={128}
          y={862}
          w={480}
          h={204}
          style={{
            transform: `rotate(-7deg) scale(${2.6 - 1.6 * slam})`,
            opacity: Math.min(1, slam * 1.6),
            border: `14px solid ${C.pinkInk}`,
            borderRadius: 36,
            boxSizing: 'border-box',
            background: 'rgba(255,255,255,0.93)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <div style={{position: 'absolute', inset: 10, border: `5px solid ${C.pinkInk}`, borderRadius: 20}} />
          <span style={{...textStyle(158, 900, C.pinkInk), lineHeight: 1, marginTop: -8}}>אושר</span>
        </At>
      ) : null}
      <HeartBurst x={368} y={964} at={STAMP + 6} n={12} reach={520} />
    </Scene>
  );
};

// ─── the reel ──────────────────────────────────────────────────────────────

export const Reel2Silence: React.FC = () => (
  <AbsoluteFill style={{background: C.night}}>
    <TransitionSeries>
      <TransitionSeries.Sequence durationInFrames={S[0]}>
        <Opening />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={slide({direction: 'from-left'})} timing={pushTiming} />
      <TransitionSeries.Sequence durationInFrames={S[1]}>
        <Chat />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={slide({direction: 'from-left'})} timing={pushTiming} />
      <TransitionSeries.Sequence durationInFrames={S[2]}>
        <Week />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={heartIris()} timing={heartTiming} />
      <TransitionSeries.Sequence durationInFrames={S[3]}>
        <ConsentClock />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={slide({direction: 'from-left'})} timing={pushTiming} />
      <TransitionSeries.Sequence durationInFrames={S[4]}>
        <Approved />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={heartIris()} timing={heartTiming} />
      <TransitionSeries.Sequence durationInFrames={S[5]}>
        <EndCard text={'החלטות\n*שלא* *נתקעות*'} size={128} words={END.w} />
        <Voice line={END} />
      </TransitionSeries.Sequence>
    </TransitionSeries>
    <Thread until={REEL2_FRAMES - S[5] + 10} />
  </AbsoluteFill>
);
