// G2 "מתי נוח לכם?" — R1's mockumentary, about time: four partners, no slot in common, then one moment.
const R = Reel, { $, p, eo, back, fadeIn, popIn, words, shot, talk, LANG } = R;
const HE = LANG === 'he';
const P = [
  { k: 1, face: '🥵', extra: '' },
  { k: 2, face: '🥱', extra: '<span class="emo" id="baby">👶</span>' },
  { k: 3, face: '😎', extra: '<span class="emo" id="phonesOn">🎧</span>' },
  { k: 4, face: '😊', extra: '' },
];
// the poll: five times somebody proposed, and who can
const COLS = HE ? [['א׳', '07:10'], ['ב׳', '08:35'], ['ג׳', '12:00'], ['ה׳', '17:00'], ['ו׳', '23:15']] : [['Mon', '07:10'], ['Tue', '08:35'], ['Tue', '12:00'], ['Thu', '17:00'], ['Fri', '23:15']];
const CAN = ['10000', '01000', '00000', HE ? '10101' : '01101'];
const ROW3 = '00001';

R.mount(`
  <div class="shot center" id="sHook" style="background:radial-gradient(90% 60% at 50% 45%, #2b2208, var(--night))">
    <div class="rec"><i></i>REC</div>
    <div class="hook" data-t="hook"></div>
    <div id="grid">${P.map(x => `<div class="mini ring${x.k}"><span class="emo">${x.face}</span></div>`).join('')}</div>
    <div id="mic" class="emo">🎙️</div>
  </div>
  ${P.map(x => `
  <div class="shot bg${x.k}" id="sP${x.k}">
    <div class="rec"><i></i>REC</div>
    ${GM.head('h' + x.k, 'ring' + x.k, x.face, x.extra)}
    <div class="tag3"><span data-t="n${x.k}"></span><small data-t="r${x.k}"></small></div>
    <div class="sub" id="sub${x.k}" data-line="p${x.k}"></div>
  </div>`).join('')}
  <div class="shot bgn" id="sPoll">
    <div id="poll"><h2 data-t="poll"></h2>
      <div class="pr"><span></span>${COLS.map(c => `<div class="hd">${c[0]}<b>${c[1]}</b></div>`).join('')}</div>
      ${P.map((x, r) => `<div class="pr"><div class="mini ring${x.k}"><span class="emo">${x.face}</span></div>${COLS.map((_, c) => `<div class="c" id="c${r}${c}"></div>`).join('')}</div>`).join('')}
      <div id="zero" data-t="zero"></div></div>
  </div>
  <div class="shot bgapp" id="sApp">
    <div class="bigclock" id="clk" style="top:110px"></div>
    ${GM.phone('ph', ['list-off', 'list-on', 'room-0', 'room-1', 'room-2', 'room-3', 'room-4', 'room-5', 'room-6'], { w: 820, h: 1200, top: 320 })}
    <div class="vo" id="vo" data-line="vo"></div>
  </div>
  <div class="shot bg3" id="sPunch">
    ${GM.head('h3b', 'ring3', '😴')}
    <span class="emo zz" id="z1" style="top:360px;left:760px">💤</span>
    <div id="alph" class="emo">📱</div>
    <div class="sub" id="sub3b" data-line="p3b"></div>
    <div id="now" data-t="now"></div>
  </div>
  ${GM.endHtml()}
`);

const B = R.plan([
  { id: 'hook', min: 2.5 },
  { id: 'p1', line: 'p1', min: 2.6, pad: .3 },
  { id: 'p2', line: 'p2', min: 2.6, pad: .3 },
  { id: 'p3', line: 'p3', min: 2.6, pad: .35 },
  { id: 'p4', line: 'p4', min: 2.6, pad: .45 },
  { id: 'poll', min: 2.7 },
  { id: 'app', line: 'vo', min: 7, pad: .7, lead: .4 },
  { id: 'punch', line: 'p3b', min: 2.6, pad: 1.2, lead: .4 },
  { id: 'end', line: 'end', min: 4.6, pad: 1, lead: .15 },
]);

const a = B.app, A = q => GM.at(a, q);
const CUES = [
  { at: a.s, shot: 'list-off', cam: ['list-off', 'pill', 1.3], clock: '23:10' },
  { at: a.s + .75, shot: 'list-on', cam: ['list-on', 'pill', 1.3], clock: '23:10', glide: .2 },
  { at: A(.2), shot: 'room-0', clock: '06:49' },
  { at: A(.27), shot: 'room-1', clock: '06:50' },
  { at: A(.38), shot: 'room-2', clock: '08:40' },
  { at: A(.49), shot: 'room-3', clock: '23:10' },
  { at: A(.6), shot: 'room-4', clock: '20:31' },
  { at: A(.7), shot: 'room-5', clock: '20:44' },
  { at: A(.8), shot: 'room-6', clock: '20:52' },
];
// who has just switched on (or off) in each of those moments
const RINGS = [['room-1', 0], ['room-2', 1], ['room-3', 2], ['room-4', 3], ['room-5', 1]].map(([r, i]) => { const n = CUES.findIndex(c => c.shot === r); return { s: CUES[n].at + .05, e: CUES[n + 1].at, on: [r, 'r' + i] }; });
GM.sfx('tick', a.s + .75, .5, .2);
CUES.slice(3, 8).forEach(c => GM.sfx('pop', c.at, .28, .2));
GM.sfx('ding', A(.8), .4);
const bw = B.punch, wake = bw.vs - .15;
GM.sfx('buzz', bw.s + .05, .35, .95);
GM.sfx('ding', bw.ve + .15, .3);

R.run(t => {
  const bh = B.hook; shot($('sHook'), t, bh);
  fadeIn(document.querySelector('#sHook .hook'), t, bh.s + .1, .35, 20);
  document.querySelectorAll('#grid .mini').forEach((m, i) => popIn(m, t, bh.s + .5 + i * .25, .4));
  $('mic').style.transform = `rotate(${Math.sin(t * 3) * 6}deg)`;
  document.querySelectorAll('.rec i').forEach(r => r.style.opacity = Math.floor(t * 2) % 2 ? .2 : 1);

  P.forEach(x => {
    const b = B['p' + x.k]; shot($('sP' + x.k), t, b);
    const zoom = 1 + .05 * p(t, b.s, b.d), jog = x.k === 1 ? `translateY(${-Math.abs(Math.sin(t * 10)) * 46}px) rotate(${Math.sin(t * 10) * 4}deg)` : '';
    talk($('h' + x.k), t, b, `${jog} scale(${zoom})`);
    words($('sub' + x.k), t, b);
  });
  $('baby').style.transform = `rotate(${Math.sin(t * 1.6) * 7}deg)`;
  GM.face('h4', t > GM.at(B.p4, .52) ? '😅' : '😊');

  // the poll: every row has its own time; one column almost makes it, then goes grey
  const bp = B.poll; shot($('sPoll'), t, bp);
  fadeIn($('poll'), t, bp.s, .3, 60);
  const almost = t > bp.s + 1.35 && t < bp.s + 2.1;
  CAN.forEach((row, r) => [...row].forEach((v, c) => {
    const yes = (r === 2 ? ROW3 : row)[c] === '1' && t > bp.s + .35 + r * .2 || (c === 2 && almost && t > bp.s + 1.35 + r * .14);
    const el = $(`c${r}${c}`); el.classList.toggle('y', yes); el.textContent = yes ? '✓' : t > bp.s + .35 + r * .2 ? '–' : '';
  }));
  const zq = popIn($('zero'), t, bp.s + 2.15, .35); if (!zq) $('zero').style.opacity = 0;

  // the real site: one switch, then everyone in their own time, then all at once
  shot($('sApp'), t, a);
  const cur = GM.play('ph', t, CUES, { taps: [{ at: a.s + .7, on: ['list-off', 'sw'] }], rings: RINGS });
  $('clk').textContent = cur.clock; $('clk').style.transform = `scale(${1 + .1 * (1 - eo(p(t, cur.at, .3)))})`;
  $('clk').style.color = cur.shot === 'room-6' ? '#4ade80' : '';
  GM.vo($('vo'), t, a);

  // punchline: he slept through the good news
  shot($('sPunch'), t, bw);
  GM.face('h3b', t < wake ? '😴' : t < bw.ve + .15 ? '😳' : '😮');
  talk($('h3b'), t, bw, t < wake ? `rotate(${12 + Math.sin(t * 2) * 3}deg)` : `translateY(${-50 * Math.sin(Math.PI * p(t, wake, .3))}px)`);
  $('z1').style.opacity = t < wake ? .9 : 0; $('z1').style.transform = `translateY(${-40 * p(t, bw.s, .6)}px)`;
  $('alph').style.transform = `rotate(${t < wake ? Math.sin(t * 70) * 5 : -8}deg)`;
  words($('sub3b'), t, bw);
  popIn($('now'), t, bw.ve + .15, .4);

  GM.end(t, B.end);
});
