// G1 "מה עם רביעי?" — 47 messages for a half-hour meeting; then the same three people, with no date at all.
const R = Reel, { $, p, eo, back, fadeIn, popIn, words, shot, talk, LANG, str } = R;
const H = [['d1', 1, '🧔', 'n1'], ['n1', 2, '👩‍🦱', 'n2'], ['o1', 3, '👨‍🦰', 'n3'], ['d2', 1, '🧔', 'n1']];
const MSG = str('bubbles').split('|'), DAYS = str('days').split(',');

R.mount(`
  <div class="shot" id="sHook" style="background:radial-gradient(90% 60% at 50% 45%, #0f3d2e, var(--night))">
    <div class="hook" data-t="hook"></div>
    <div id="chat"><div class="hd"><span class="emo">👥</span><span data-t="group"></span><i id="cnt">0</i></div><div id="flow">${MSG.map((m, i) => `<div class="msg ${i % 3 === 1 ? 'me' : ''}">${m}</div>`).join('')}</div></div>
  </div>
  ${H.map(([id, r, f, n]) => `
  <div class="shot bg${r}" id="s_${id}">${GM.head('h_' + id, 'ring' + r, f)}<div class="tag3"><span data-t="${n}"></span></div><div class="sub" id="u_${id}" data-line="${id}"></div></div>`).join('')}
  <div class="shot bgn" id="sCal"><div id="cal"><h2 data-t="month"></h2><div id="days">${DAYS.map(d => `<b>${d}</b>`).join('')}${Array.from({ length: 28 }, (_, i) => `<span>${i + 1}</span>`).join('')}</div><div id="after" data-t="after"></div></div></div>
  <div class="shot bgapp" id="sApp">
    <div class="bigclock" id="clk" style="top:110px"></div>
    ${GM.phone('ph', ['list-off', 'list-on', 'room-0', 'room-1', 'room-2', 'room-3', 'room-4', 'room-5', 'room-6'], { w: 820, h: 1200, top: 320 })}
    <div class="vo" id="vo" data-line="vo"></div>
  </div>
  <div class="shot" id="sPush"><div id="lock"></div><div class="bigclock" style="top:380px;font-size:230px;color:#fff">21:14</div>${GM.push('push', 'top:800px')}</div>
  <div class="shot bgn" id="sPj"><span class="emo" id="moon">🌙</span>${GM.head('hp', 'ring2', '😳', '<span class="emo" id="pj">🧸</span>')}<div class="tag3"><span data-t="n2"></span></div><div class="sub" id="u_n2" data-line="n2"></div></div>
  ${GM.endHtml()}
`);

const B = R.plan([
  { id: 'hook', min: 2.9 },
  { id: 'd1', line: 'd1', min: 1.5, pad: .3 },
  { id: 'n1', line: 'n1', min: 2, pad: .3 },
  { id: 'o1', line: 'o1', min: 2, pad: .3 },
  { id: 'd2', line: 'd2', min: 2, pad: .4 },
  { id: 'cal', min: 2.9 },
  { id: 'app', line: 'vo', min: 7, pad: .7, lead: .5 },
  { id: 'push', min: 1.7 },
  { id: 'pj', line: 'n2', min: 3, pad: .5, lead: .3 },
  { id: 'end', line: 'end', min: 4.4, pad: 1.4, lead: .2 },
]);

const a = B.app, A = q => GM.at(a, q), h = B.hook;
const CUES = [
  { at: a.s, shot: 'list-off', cam: ['list-off', 'pill', 1.3], clock: '12:30' },
  { at: a.s + .75, shot: 'list-on', cam: ['list-on', 'pill', 1.3], clock: '12:30', glide: .2 },
  { at: A(.2), shot: 'room-0', clock: '08:09' },
  { at: A(.27), shot: 'room-1', clock: '08:10' },
  { at: A(.38), shot: 'room-2', clock: '12:40' },
  { at: A(.5), shot: 'room-3', clock: '17:20' },
  { at: A(.61), shot: 'room-4', clock: '21:02' },
  { at: A(.7), shot: 'room-5', clock: '21:09' },
  { at: A(.79), shot: 'room-6', clock: '21:14' },
];
const RINGS = [['room-1', 0], ['room-2', 1], ['room-3', 2], ['room-4', 0], ['room-5', 1]].map(([r, i]) => { const n = CUES.findIndex(c => c.shot === r); return { s: CUES[n].at + .05, e: CUES[n + 1].at, on: [r, 'r' + i] }; });
const msgAt = i => h.s + .25 + 2.2 * (1 - Math.pow(1 - i / MSG.length, 1.35));
MSG.forEach((_, i) => GM.sfx('pop', msgAt(i), .3, .2));
GM.sfx('tick', a.s + .75, .5, .2); CUES.slice(3, 8).forEach(c => GM.sfx('pop', c.at, .28, .2));
GM.sfx('ding', B.push.s + .1, .5);
const strikeAt = i => B.cal.s + .3 + i * .055;
for (let i = 0; i < 28; i += 4) GM.sfx('strike', strikeAt(i), .3, .2);

R.run(t => {
  shot($('sHook'), t, h);
  fadeIn(document.querySelector('#sHook .hook'), t, h.s + .05, .3, 20);
  document.querySelectorAll('#flow .msg').forEach((m, i) => { const on = t >= msgAt(i); m.style.display = on ? '' : 'none'; if (on) popIn(m, t, msgAt(i), .25); });
  const c = Math.round(47 * p(t, h.s + .25, 2.2)); $('cnt').textContent = c; $('cnt').style.transform = `scale(${c === 47 ? 1 + .25 * Math.sin(Math.PI * p(t, h.s + 2.45, .35)) : 1})`;

  H.forEach(([id]) => { const b = B[id]; shot($('s_' + id), t, b); talk($('h_' + id), t, b, `scale(${1 + .05 * p(t, b.s, b.d)})`); words($('u_' + id), t, b); });

  shot($('sCal'), t, B.cal); fadeIn($('cal'), t, B.cal.s, .25, 50);
  document.querySelectorAll('#days span').forEach((d, i) => d.style.setProperty('--q', eo(p(t, strikeAt(i), .18))));
  const q = popIn($('after'), t, B.cal.s + 2.0, .4); if (!q) $('after').style.opacity = 0;

  shot($('sApp'), t, a);
  const cur = GM.play('ph', t, CUES, { taps: [{ at: a.s + .7, on: ['list-off', 'sw'] }], rings: RINGS });
  $('clk').textContent = cur.clock; $('clk').style.transform = `scale(${1 + .1 * (1 - eo(p(t, cur.at, .3)))})`; $('clk').style.color = cur.shot === 'room-6' ? '#4ade80' : '';
  GM.vo($('vo'), t, a);

  shot($('sPush'), t, B.push); GM.drop($('push'), t, B.push.s + .1);

  const b = B.pj; shot($('sPj'), t, b); GM.face('hp', t < GM.at(b, .62) ? '😳' : '😄');
  talk($('hp'), t, b, `translateY(${-40 * Math.sin(Math.PI * p(t, b.s, .3))}px)`); words($('u_n2'), t, b);
  GM.end(t, B.end);
});
