/** Drawn objects for the reels. Every one fills its own viewBox and scales by `size`. */
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {C, FONT} from './kit';

/** Cordless drill, bit to the left. `spin` is in frames; 0 = switched off. */
export const Drill: React.FC<{size: number; spin?: number; style?: React.CSSProperties}> = ({
  size,
  spin = 0,
  style,
}) => {
  const id = React.useId();
  const shift = (spin * 9) % 20;
  return (
    <svg width={size} height={size * 0.8} viewBox="0 0 440 352" style={{display: 'block', overflow: 'visible', ...style}}>
      <defs>
        <clipPath id={id}>
          <path d="M12 101 L-4 108 L12 115 H92 V101Z" />
        </clipPath>
      </defs>
      {/* bit */}
      <path d="M12 101 L-4 108 L12 115 H92 V101Z" fill="#c9cede" />
      <g clipPath={`url(#${id})`} stroke="#7f86a3" strokeWidth={5}>
        {Array.from({length: 8}, (_, i) => (
          <path key={i} d={`M${i * 20 - 24 + shift} 120 L${i * 20 - 8 + shift} 96`} />
        ))}
      </g>
      {/* chuck */}
      <path d="M90 92 L128 74 V142 L90 124Z" fill="#8d93ad" />
      <path d="M100 87 V129 M112 81 V135" stroke="#5f6583" strokeWidth={4} />
      <rect x={126} y={66} width={26} height={84} rx={8} fill="#6b50c4" />
      {/* grip + battery */}
      <path d="M232 132 L318 132 C318 190 326 226 340 268 H252 C240 226 226 190 232 132Z" fill="#c2006e" />
      <path d="M250 176 L322 176 M254 200 L326 200 M259 224 L331 224" stroke="#8f0052" strokeWidth={7} strokeLinecap="round" />
      <path d="M214 150 H238 C236 172 238 186 242 198 H226 C216 184 212 168 214 150Z" fill="#6b50c4" />
      <rect x={222} y={262} width={164} height={66} rx={16} fill="#6b50c4" />
      <rect x={240} y={286} width={26} height={16} rx={5} fill={C.gold} />
      <rect x={274} y={286} width={26} height={16} rx={5} fill={C.gold} />
      <rect x={308} y={286} width={26} height={16} rx={5} fill={spin ? C.gold : '#4a3390'} />
      {/* body */}
      <path d="M150 58 H318 C352 58 374 78 374 108 C374 138 352 158 318 158 H150Z" fill={C.magenta} />
      <path d="M150 58 H318 C352 58 374 78 374 108 H150Z" fill="#fff" opacity={0.16} />
      <path d="M322 82 V134 M338 86 V130 M354 94 V122" stroke="#8f0052" strokeWidth={7} strokeLinecap="round" />
      <path
        d="M236 134 C222 122 206 112 206 97 C206 88 213 82 221 82 C228 82 233 86 236 91 C239 86 244 82 251 82 C259 82 266 88 266 97 C266 112 250 122 236 134Z"
        fill="#fff"
      />
    </svg>
  );
};

export const Ladder: React.FC<{size: number; style?: React.CSSProperties}> = ({size, style}) => (
  <svg width={size * 0.5} height={size} viewBox="0 0 200 400" style={{display: 'block', overflow: 'visible', ...style}}>
    <g stroke={C.goldDeep} strokeWidth={15} strokeLinecap="round">
      {[52, 110, 168, 226, 284, 342].map((y) => (
        <path key={y} d={`M${44 - y * 0.05} ${y} H${156 + y * 0.05}`} />
      ))}
    </g>
    <g stroke={C.gold} strokeWidth={19} strokeLinecap="round">
      <path d="M44 12 L22 390" />
      <path d="M156 12 L178 390" />
    </g>
  </svg>
);

/** The empty room: floor, wall, a window and a bulb nobody turned on. */
export const EmptyRoom: React.FC<{size: number; lit?: number; style?: React.CSSProperties}> = ({
  size,
  lit = 0,
  style,
}) => (
  <svg width={size} height={size} viewBox="0 0 320 320" style={{display: 'block', overflow: 'visible', ...style}}>
    <rect x={8} y={8} width={304} height={304} rx={22} fill="#5a3fb0" />
    <path d="M8 236 H312 V290 A22 22 0 0 1 290 312 H30 A22 22 0 0 1 8 290Z" fill="#3b2580" />
    <path d="M60 312 L96 236 M150 312 L156 236 M250 312 L222 236" stroke="#5a3fb0" strokeWidth={4} />
    <rect x={182} y={78} width={92} height={104} rx={8} fill={lit > 0.5 ? '#bfe3ff' : '#231652'} />
    <path d="M228 78 V182 M182 130 H274" stroke="#e9dcff" strokeWidth={7} />
    <rect x={182} y={78} width={92} height={104} rx={8} fill="none" stroke="#e9dcff" strokeWidth={8} />
    {[96, 74, 52].map((r) => (
      <circle key={r} cx={96} cy={106} r={r} fill="#ffe9a0" opacity={0.13 * lit} />
    ))}
    <path d="M96 8 V74" stroke="#e9dcff" strokeWidth={5} />
    <path d="M84 74 H108 V88 H84Z" fill="#e9dcff" />
    <circle cx={96} cy={106} r={22} fill={lit > 0.1 ? C.gold : '#8f7ad0'} />
    <rect x={8} y={8} width={304} height={304} rx={22} fill="none" stroke="#e9dcff" strokeWidth={9} />
  </svg>
);

/** A price tag on a string. It says "worth money", never a made-up amount. */
export const Tag: React.FC<{size: number; swing?: number; style?: React.CSSProperties}> = ({
  size,
  swing = 0,
  style,
}) => (
  <svg
    width={size}
    height={size * 1.3}
    viewBox="0 0 160 208"
    style={{display: 'block', overflow: 'visible', transformOrigin: '50% 0%', transform: `rotate(${swing}deg)`, ...style}}
  >
    <path d="M80 0 V50" stroke="#fff" strokeWidth={6} strokeLinecap="round" />
    <path d="M80 34 L144 82 V188 A16 16 0 0 1 128 204 H32 A16 16 0 0 1 16 188 V82Z" fill={C.goldDeep} transform="translate(5 5)" />
    <path d="M80 34 L144 82 V188 A16 16 0 0 1 128 204 H32 A16 16 0 0 1 16 188 V82Z" fill={C.gold} />
    <circle cx={80} cy={72} r={11} fill={C.night} />
    <text x={80} y={176} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={92} fill={C.ink}>
      ₪
    </text>
  </svg>
);

/** A gold ₪ coin. */
export const Shekel: React.FC<{size: number; style?: React.CSSProperties}> = ({size, style}) => (
  <svg width={size} height={size} viewBox="0 0 100 100" style={{display: 'block', ...style}}>
    <circle cx={50} cy={50} r={48} fill={C.goldDeep} />
    <circle cx={50} cy={47} r={45} fill={C.gold} />
    <text x={50} y={68} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={58} fill={C.ink}>
      ₪
    </text>
  </svg>
);

// ─── skills ────────────────────────────────────────────────────────────────

export const Broom: React.FC<{size: number}> = ({size}) => (
  <svg width={size} height={size} viewBox="0 0 160 160" style={{display: 'block'}}>
    <path d="M118 16 L82 84" stroke={C.goldDeep} strokeWidth={13} strokeLinecap="round" />
    <path d="M62 74 L104 96 L96 114 L52 92Z" fill={C.magenta} />
    <path d="M52 92 L96 114 C92 132 84 144 72 152 C52 148 32 136 20 120 C34 116 46 106 52 92Z" fill={C.gold} />
    <path d="M58 108 L40 132 M74 114 L58 142 M86 118 L76 146" stroke={C.goldDeep} strokeWidth={5} strokeLinecap="round" />
    <path d="M128 104 L132 116 L144 120 L132 124 L128 136 L124 124 L112 120 L124 116Z" fill={C.lilac} />
  </svg>
);

export const Car: React.FC<{size: number; roll?: number}> = ({size, roll = 0}) => (
  <svg width={size} height={size} viewBox="0 0 160 160" style={{display: 'block'}}>
    <path d="M10 104 C10 88 20 82 36 80 L54 54 C58 48 64 46 70 46 H104 C112 46 118 50 122 56 L134 80 C146 82 150 90 150 102 V112 A8 8 0 0 1 142 120 H18 A8 8 0 0 1 10 112Z" fill={C.magenta} />
    <path d="M52 80 L66 60 C68 57 70 56 74 56 H84 V80Z M94 80 V56 H102 C108 56 110 58 113 63 L121 80Z" fill="#e9dcff" />
    <rect x={10} y={90} width={14} height={11} rx={4} fill={C.gold} />
    {[46, 116].map((x) => (
      <g key={x} transform={`rotate(${roll} ${x} 120)`}>
        <circle cx={x} cy={120} r={17} fill="#241545" />
        <circle cx={x} cy={120} r={7} fill="#e9dcff" />
        <path d={`M${x} 106 V112`} stroke="#e9dcff" strokeWidth={4} />
      </g>
    ))}
  </svg>
);

export const Pot: React.FC<{size: number}> = ({size}) => {
  const frame = useCurrentFrame();
  return (
    <svg width={size} height={size} viewBox="0 0 160 160" style={{display: 'block'}}>
      {[56, 80, 104].map((x, i) => {
        const w = Math.sin(frame / 7 + i * 1.7) * 6;
        return (
          <path
            key={x}
            d={`M${x} 50 C${x + 8 + w} 40 ${x - 8 - w} 28 ${x} 16`}
            stroke="#e9dcff"
            strokeWidth={6}
            strokeLinecap="round"
            fill="none"
          />
        );
      })}
      <path d="M26 72 H134 V118 C134 134 122 144 108 144 H52 C38 144 26 134 26 118Z" fill={C.magenta} />
      <rect x={18} y={60} width={124} height={17} rx={8} fill={C.gold} />
      <path d="M26 88 H12 M134 88 H148" stroke={C.gold} strokeWidth={12} strokeLinecap="round" />
    </svg>
  );
};

export const Wrench: React.FC<{size: number}> = ({size}) => (
  <svg width={size} height={size} viewBox="0 0 160 160" style={{display: 'block'}}>
    <g transform="rotate(45 80 80)">
      <path
        d="M58 14 V44 L80 56 L102 44 V14 C120 22 130 38 128 56 C126 72 114 84 100 88 V140 A20 20 0 0 1 60 140 V88 C46 84 34 72 32 56 C30 38 40 22 58 14Z"
        fill={C.lilac}
      />
      <circle cx={80} cy={138} r={8} fill={C.night} />
    </g>
  </svg>
);

export const Bed: React.FC<{size: number}> = ({size}) => (
  <svg width={size} height={size} viewBox="0 0 160 160" style={{display: 'block'}}>
    <path d="M16 44 V132 M144 88 V132" stroke={C.goldDeep} strokeWidth={12} strokeLinecap="round" />
    <rect x={16} y={90} width={128} height={26} rx={8} fill={C.gold} />
    <rect x={26} y={66} width={42} height={26} rx={10} fill="#e9dcff" />
    <path d="M70 90 V76 C70 68 76 64 84 64 H124 C136 64 142 72 142 84 V96 H70Z" fill={C.magenta} />
  </svg>
);

/** The cricket that answers when nobody else does. */
export const Cricket: React.FC<{size: number; chirp?: number}> = ({size, chirp = 0}) => (
  <svg width={size} height={size * 0.72} viewBox="0 0 220 158" style={{display: 'block', overflow: 'visible'}}>
    <g fill="none" stroke="#4e7d2c" strokeWidth={8} strokeLinecap="round" strokeLinejoin="round">
      <path d="M150 88 L186 36 L206 140" />
      <path d="M96 106 L88 142 M74 104 L60 142 M118 106 L124 142" />
    </g>
    <path d="M50 88 C50 68 70 58 104 60 C146 62 190 82 204 100 C178 114 128 118 92 114 C66 112 50 104 50 88Z" fill="#7bb342" />
    <g transform={`rotate(${-chirp} 92 66)`}>
      <path d="M86 66 C120 48 176 66 200 94 C162 98 112 94 86 66Z" fill="#a5d86b" />
      <path d="M104 72 C134 70 164 80 184 92" stroke="#7bb342" strokeWidth={4} fill="none" />
    </g>
    <circle cx={48} cy={82} r={27} fill="#8cc751" />
    <circle cx={39} cy={76} r={9} fill="#fff" />
    <circle cx={37} cy={76} r={4.8} fill="#241338" />
    <path d="M32 94 Q40 101 50 97" stroke="#3f6722" strokeWidth={4} fill="none" strokeLinecap="round" />
    <path d="M40 58 C32 30 14 18 -4 18 M54 56 C54 30 44 10 28 2" stroke="#4e7d2c" strokeWidth={5} fill="none" strokeLinecap="round" />
  </svg>
);

/** The AI that can build anything and sell nothing. */
export const Robot: React.FC<{
  size: number;
  look?: [number, number];
  shrug?: number;
  happy?: boolean;
  style?: React.CSSProperties;
}> = ({size, look = [0, 0], shrug = 0, happy = false, style}) => {
  const frame = useCurrentFrame();
  const blink = (frame + 25) % 70 < 4 ? 0.12 : 1;
  const lift = shrug * 26;
  return (
    <svg width={size} height={size} viewBox="0 0 400 400" style={{display: 'block', overflow: 'visible', ...style}}>
      <path d="M200 60 V28" stroke={C.lilac} strokeWidth={9} strokeLinecap="round" />
      <circle cx={200} cy={22} r={15} fill={C.gold} />
      {/* arms, palms up when it shrugs */}
      <g stroke={C.lilac} strokeWidth={26} strokeLinecap="round" fill="none">
        <path d={`M112 ${292 - lift * 0.4} L62 ${330 - lift * 0.6} L${40 - shrug * 14} ${312 - lift * 2.6}`} />
        <path d={`M288 ${292 - lift * 0.4} L338 ${330 - lift * 0.6} L${360 + shrug * 14} ${312 - lift * 2.6}`} />
      </g>
      <rect x={108} y={256} width={184} height={122} rx={34} fill={C.violet} />
      <path
        d="M200 346 C182 330 162 318 162 300 C162 289 170 282 180 282 C189 282 196 287 200 294 C204 287 211 282 220 282 C230 282 238 289 238 300 C238 318 218 330 200 346Z"
        fill="none"
        stroke="#fff"
        strokeWidth={6}
        strokeDasharray="13 9"
        strokeLinecap="round"
        opacity={0.8}
      />
      <g transform={`translate(0 ${-lift * 0.25})`}>
        <rect x={70} y={58} width={260} height={186} rx={56} fill={C.lilac} />
        <rect x={94} y={84} width={212} height={134} rx={40} fill={C.nightDeep} />
        <g transform={`translate(${look[0]} ${look[1]})`} fill={C.gold}>
          <ellipse cx={156} cy={142} rx={15} ry={20 * blink} />
          <ellipse cx={244} cy={142} rx={15} ry={20 * blink} />
        </g>
        {happy ? (
          <path d="M176 180 Q200 202 224 180" stroke={C.gold} strokeWidth={9} strokeLinecap="round" fill="none" />
        ) : (
          <path d="M180 190 Q200 178 220 190" stroke={C.gold} strokeWidth={9} strokeLinecap="round" fill="none" />
        )}
      </g>
    </svg>
  );
};

export const Megaphone: React.FC<{size: number}> = ({size}) => (
  <svg width={size} height={size} viewBox="0 0 160 160" style={{display: 'block', overflow: 'visible'}}>
    <path d="M100 98 L110 138 A8 8 0 0 0 118 144 H126 A8 8 0 0 0 134 134 L126 94Z" fill={C.goldDeep} />
    <path d="M44 34 L112 62 H132 A18 18 0 0 1 132 104 H112 L44 130Z" fill={C.magenta} />
    <path d="M112 62 H132 A18 18 0 0 1 132 104 H112Z" fill={C.gold} />
    <rect x={32} y={26} width={18} height={112} rx={9} fill="#b80069" />
    <path d="M16 62 L2 54 M14 84 H-4 M16 106 L2 114" stroke={C.violet} strokeWidth={8} strokeLinecap="round" />
  </svg>
);
