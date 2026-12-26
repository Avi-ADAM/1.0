// G4 "23:40" — not a joke, a small love letter to overlap: nights for her, dawns for him, one quarter of an hour.
const R = Reel, { $, p, eo, back, fadeIn, popIn, words, shot, talk, LANG, str } = R;
const FREE = { her: [[13, 16]], him: [[4.8, 6.3], [18, 21]] };          // hours of a day each one is free: they never meet
const bars = (who, c) => FREE[who].map(([s, e]) => `<i style="--c:${c};left:${s / 24 * 100}%;width:${(e - s) / 24 * 100}%"></i>`).join('');
const dark = (id, x, n) => `<div class="dark" id="${id}" style="left:${x}px"><div class="lit"></div><div class="ck">23:40</div><div class="pc"><img src="../_reel/gm/img/logo.png"><span data-t="push"></span></div></div><div class="dw" style="left:${x}px" data-t="${n}"></div>`;

R.mount(`
  <div class="shot" id="sHook">
    <div class="half a" id="ha"><div class="sky emo">🏥</div><div class="mini ring5"><span class="emo">👩‍⚕️</span></div><div class="nm" data-t="n1"></div><div class="it emo">🌙</div></div>
    <div class="half b" id="hb"><div class="sky emo">🛏️</div><div class="mini ring4"><span class="emo" id="him0">🧔</span></div><div class="nm" data-t="n2"></div><div class="it emo">💤</div></div><div id="seam"></div>
    <div class="hook" data-t="hook"></div>
  </div>
  <div class="shot bgn" id="sWeeks">
    <div id="wk"></div>
    <div id="talk"><div class="msg" id="m1"><span data-t="m1"></span></div><div class="msg me" id="m2"><span data-t="m2"></span></div><div class="msg" id="m3"><span data-t="m3"></span></div><div class="msg me" id="m4"><span>🕐</span></div></div>
    <div class="lab" style="top:1080px;color:#f9a8d4" data-t="her"></div><div class="day" style="top:1145px">${bars('her', '#f472b6')}</div>
    <div class="lab" style="top:1310px;color:#93c5fd" data-t="him"></div><div class="day" style="top:1375px">${bars('him', '#60a5fa')}</div>
    <div class="hrs" style="top:1515px"><span>00</span><span>06</span><span>12</span><span>18</span><span>24</span></div>
  </div>
  <div class="shot" id="sNote" style="background:radial-gradient(80% 50% at 50% 45%, #2a2330, #08070c)">
    <div class="sticky" id="note1" style="top:560px"><b data-t="idea"></b><span data-t="idea2"></span><div id="dust"></div></div><span class="emo" id="web">🕸️</span>
    ${Array.from({ length: 40 }, (_, i) => `<i class="mote" id="mo${i}"></i>`).join('')}
  </div>
  <div class="shot" id="sOpen" style="background:var(--night)"><div class="cap" id="open" data-t="opened"></div></div>
  <div class="shot bgapp" id="sApp">
    <div class="bigclock" id="clk" style="top:110px"></div>
    ${GM.phone('ph', ['room-0', 'room-1', 'room-2', 'room-3', 'room-4'], { w: 820, h: 1200, top: 320 })}
    <div class="vo" id="vo" data-line="vo"></div>
  </div>
  <div class="shot" id="sDark" style="background:#020308">${dark('da', 80, 'n1')}${dark('db', 570, 'n2')}</div>
  <div class="shot" id="sCall" style="background:#0a0c16">
    <div class="vt" style="top:110px;background:linear-gradient(#10325c,#081a33)"><div class="mini ring5" id="v1"><span class="emo">👩‍⚕️</span></div><small data-t="n1"></small><span class="emo side">🏥</span></div>
    <div class="vt" style="top:740px;background:linear-gradient(#33205e,#150b2b)"><div class="mini ring4" id="v2"><span class="emo">🧔</span></div><small data-t="n2"></small><span class="emo side">🛋️</span></div>
    <div class="sticky" id="note2"><b data-t="idea"></b><span data-t="idea2"></span></div>
    <div class="sub" id="u1" data-line="y1" style="top:1500px"></div>
  </div>
  ${GM.endHtml()}
`);

const B = R.plan([
  { id: 'hook', min: 3.2 },
  { id: 'weeks', min: 5.2 },
  { id: 'note', min: 2.8 },
  { id: 'open', min: 2.4 },
  { id: 'app', line: 'vo', min: 7, pad: .7, lead: .35 },
  { id: 'dark', min: 2.2 },
  { id: 'call', line: 'y1', min: 3.4, pad: .9, lead: .5 },
  { id: 'end', line: 'end', min: 4.8, pad: 1.2, lead: .2 },
]);

const a = B.app, A = q => GM.at(a, q);
const CUES = [
  { at: a.s, shot: 'room-0', clock: '04:59' },
  { at: A(.12), shot: 'room-1', clock: '05:00' },
  { at: A(.32), shot: 'room-2', clock: '14:00' },
  { at: A(.52), shot: 'room-3', clock: '23:32' },
  { at: A(.66), shot: 'room-4', clock: '23:40' },
];
const RINGS = [['room-1', 1], ['room-2', 0], ['room-3', 1]].map(([r, i]) => { const n = CUES.findIndex(c => c.shot === r); return { s: CUES[n].at + .05, e: CUES[n + 1].at, on: [r, 'r' + i] }; });
CUES.slice(1, 4).forEach(c => GM.sfx('pop', c.at, .28, .2));
const w = B.weeks; [.3, 1.5, 2.7, 3.9].forEach(d => GM.sfx('pop', w.s + d, .25, .2));
GM.sfx('ding', B.dark.s + .45, .5);

R.run(t => {
  const h = B.hook; shot($('sHook'), t, h);
  fadeIn(document.querySelector('#sHook .hook'), t, h.s + .1, .4, 20);
  $('ha').style.transform = `translateX(${-60 * (1 - eo(p(t, h.s, .6)))}px)`; $('hb').style.transform = `translateX(${60 * (1 - eo(p(t, h.s, .6)))}px)`;
  const him = $('him0'), f = t > h.s + 1.5 ? '😴' : '🧔'; if (him.textContent !== f) him.textContent = f;

  shot($('sWeeks'), t, w);
  $('wk').textContent = str('wk').replace('{n}', 1 + Math.min(7, Math.floor(p(t, w.s, 4.8) * 8)));
  ['m1', 'm2', 'm3', 'm4'].forEach((m, i) => fadeIn($(m), t, w.s + .3 + i * 1.2, .35, 24));
  document.querySelectorAll('#sWeeks .day').forEach((d, i) => { d.style.clipPath = `inset(0 ${100 - 100 * eo(p(t, w.s + .4 + i * .4, 1.2))}% 0 0 round 30px)`; });

  const n = B.note; shot($('sNote'), t, n);
  const q = p(t, n.s + .4, 2); $('dust').style.opacity = .62 * q; $('note1').style.filter = `saturate(${1 - .7 * q})`; $('note1').style.transform = `rotate(-3deg) scale(${1 + .04 * p(t, n.s, n.d)})`; $('web').style.opacity = eo(p(t, n.s + 1.3, .8)) * .9;
  for (let i = 0; i < 40; i++) { const m = $('mo' + i), sx = (i * 197) % 1000 + 40, fall = ((t * (50 + i % 7 * 14) + i * 131) % 1100) + 420; m.style.left = sx + Math.sin(t + i) * 24 + 'px'; m.style.top = fall + 'px'; m.style.opacity = .15 + (i % 5) * .09; }

  shot($('sOpen'), t, B.open); fadeIn($('open'), t, B.open.s + .1, .45, 24);

  shot($('sApp'), t, a);
  const cur = GM.play('ph', t, CUES, { rings: RINGS });
  $('clk').textContent = cur.clock; $('clk').style.transform = `scale(${1 + .1 * (1 - eo(p(t, cur.at, .3)))})`; $('clk').style.color = cur.shot === 'room-4' ? '#4ade80' : '';
  GM.vo($('vo'), t, a);

  const d = B.dark; shot($('sDark'), t, d);
  document.querySelectorAll('.dark').forEach(x => { x.querySelector('.lit').style.opacity = eo(p(t, d.s + .45, .25)); x.querySelector('.ck').style.opacity = .12 + .88 * eo(p(t, d.s + .45, .25)); x.style.boxShadow = `0 0 ${170 * eo(p(t, d.s + .45, .4))}px rgba(120,140,255,.45)`; popIn(x.querySelector('.pc'), t, d.s + .55, .4); });

  const c = B.call; shot($('sCall'), t, c);
  talk($('v1'), t, c); $('v2').style.transform = `rotate(${Math.sin(t * 1.5) * 3}deg)`; $('note2').style.transform = `rotate(-7deg)`;
  words($('u1'), t, c);
  GM.end(t, B.end);
});
