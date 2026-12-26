// G3 "שכח לכבות" — available at nine, still "available" at half past four, dancing. So it switches itself off.
const R = Reel, { $, p, eo, back, fadeIn, popIn, words, shot, talk, LANG } = R;
const DIR = LANG === 'he' ? -1 : 1;
// a necktie, where neckties end up at weddings
const TIE = '<svg class="tie" viewBox="0 0 640 640"><path d="M92 214 Q320 92 548 214" fill="none" stroke="#b91c1c" stroke-width="58"/><path d="M92 214 Q320 92 548 214" fill="none" stroke="#fca5a5" stroke-width="8" stroke-dasharray="26 40"/><path d="M548 190 l54 26 -14 62 -52 -10z" fill="#991b1b"/><path d="M556 270 l40 6 34 210 -44 54 -46 -46z" fill="#b91c1c"/><path d="M560 340 l54 16 M566 400 l56 14" stroke="#fca5a5" stroke-width="9"/></svg>';
const party = (id, face, extra) => `
  <div class="light" id="${id}a" style="background:#ff0092;top:-200px;left:-300px"></div><div class="light" id="${id}b" style="background:#3b82f6;top:300px;left:480px"></div><div class="light" id="${id}c" style="background:#e8b923;top:900px;left:-100px"></div>
  <div class="emo" id="ball">🪩</div>${GM.head(id + 'h', 'ring1', face, extra)}
  <span class="emo dancer" data-d="0" style="left:40px;top:1380px">💃</span><span class="emo dancer" data-d="1" style="right:40px;top:1380px">🕺</span>`;

R.mount(`
  <div class="shot bg1" id="sHook">
    <div class="hook" data-t="hook"></div>
    ${GM.head('h0', 'ring1', '😄', '<span class="emo" id="coffee">☕</span>')}
    <div id="sw"><span data-t="avail"></span><i></i></div>
    <div class="cal" id="c0" style="top:1470px;font-size:120px" data-t="t0"></div>
  </div>
  <div class="shot" id="sWed" style="background:#1a0b2e">${party('w', '😝', TIE)}<div class="cal" id="c1" style="top:1110px" data-t="at"></div></div>
  <div class="shot bgn" id="sWait">
    <div id="wtitle" data-t="wait"></div>
    <div class="vcall">
      ${[['👩‍💼', 2, 'n2'], ['🧑‍💻', 3, 'n3'], ['👨‍🦱', 4, 'n4']].map(([f, r, n], i) => `<div class="tile"><div class="mini ring${r}" id="t${i}"><span class="emo">${f}</span></div><small data-t="${n}"></small></div>`).join('')}
      <div class="tile off"><div class="mini"><span class="emo">😄</span></div><small data-t="n1"></small></div>
    </div>
    <div class="sub" id="sub1" data-line="b1" style="top:1370px"></div>
  </div>
  <div class="shot" id="sAns" style="background:#1a0b2e">${party('v', '😆', TIE)}<span class="emo" id="rphone">📱</span><div class="sub" id="sub2" data-line="i1" style="top:1150px"></div></div>
  <div class="shot center" id="sFix" style="background:var(--night)"><div class="cap" id="fix" data-t="fix"></div></div>
  <div class="shot bgapp" id="sApp">
    <div class="bigclock" id="clk" style="top:110px"></div>
    ${GM.phone('ph', ['off', 'on-60', 'on-59', 'on-30', 'on-2', 'ended', 'pick-120', 'again-5', 'extended'], { w: 820, h: 1200, top: 320 })}
    <div class="vo" id="vo" data-line="vo"></div>
  </div>
  <div class="shot" id="sCalm" style="background:#1a0b2e">${party('u', '😌', TIE).replace('id="ball"', 'id="ball3"')}<div class="sub" id="sub3" data-line="i2" style="top:1130px"></div></div>
  ${GM.endHtml()}
`);
$('ball3').style.cssText = 'position:absolute;top:-20px;left:50%;margin-left:-100px;font-size:200px';

const B = R.plan([
  { id: 'hook', min: 2.9 },
  { id: 'wed', min: 2.4 },
  { id: 'wait', line: 'b1', min: 2.6, pad: .7, lead: .8 },
  { id: 'ans', line: 'i1', min: 3, pad: .35, lead: .25 },
  { id: 'fix', min: 2 },
  { id: 'app', line: 'vo', min: 8, pad: 1, lead: .7 },
  { id: 'calm', line: 'i2', min: 3, pad: .7, lead: .4 },
  { id: 'end', line: 'end', min: 4.2, pad: 1.8, lead: .2 },
]);

const a = B.app, A = q => GM.at(a, q), T = k => R.str(k), Z = 1.3;
const CUES = [
  { at: a.s, shot: 'off', cam: ['off', 'pill', Z], clock: T('t0') },
  { at: a.s + .65, shot: 'on-60', cam: ['on-60', 'pill', Z], clock: T('t0'), glide: .2 },
  { at: A(.12), shot: 'on-59', cam: ['on-59', 'pill', Z], clock: T('t1') },
  { at: A(.21), shot: 'on-30', cam: ['on-30', 'pill', Z], clock: T('t2') },
  { at: A(.28), shot: 'on-2', cam: ['on-2', 'pill', Z], clock: T('t3') },
  { at: A(.36), shot: 'ended', cam: [180, 200, 1.06], clock: T('t4') },
  { at: A(.53), shot: 'pick-120', cam: ['pick-120', 'pick', Z], clock: T('t4') },
  { at: A(.7), shot: 'again-5', cam: ['again-5', 'pill', 1.3], clock: T('t5') },
  { at: A(.86), shot: 'extended', cam: [180, 200, 1.06], clock: T('t5') },
];
const RINGS = [{ s: A(.1), e: A(.35), on: ['on-59', 'pill'] }, { s: A(.38), e: A(.52), on: ['ended', 'toast'] }, { s: A(.55), e: A(.69), on: ['pick-120', 'pick'] }, { s: A(.72), e: A(.83), on: ['again-5', 'extend'] }, { s: A(.88), e: a.e, on: ['extended', 'toast'] }];
const TAPS = [{ at: a.s + .62, on: ['off', 'sw'] }, { at: A(.85), on: ['again-5', 'extend'] }];
const h = B.hook;
GM.sfx('tick', h.s + 1.3, .6, .2); GM.sfx('tick', a.s + .65, .5, .2); GM.sfx('tick', A(.86), .5, .2); GM.sfx('pop', A(.36), .5, .2);
GM.sfx('party', B.wed.s, .5, B.wed.d, { fadeOut: .15 });
GM.sfx('buzz', B.wait.s + .05, .45, .95); GM.sfx('buzz', B.wed.e - 1, .5, .95);
GM.sfx('party', B.ans.s, .2, B.ans.d, { fadeOut: .15 }); GM.sfx('party', B.calm.s, .17, B.calm.d, { fadeOut: .4 });

const lights = (id, t) => ['a', 'b', 'c'].forEach((c, i) => { const e = $(id + c); e.style.transform = `translate(${Math.sin(t * 2.2 + i * 2) * 260}px, ${Math.cos(t * 1.7 + i) * 200}px)`; });
const dance = (t, amp = 1) => `translate(${Math.sin(t * 6.9) * 60 * amp}px, ${-Math.abs(Math.sin(t * 13.8)) * 50 * amp}px) rotate(${Math.sin(t * 6.9) * 13 * amp}deg)`;

R.run(t => {
  shot($('sHook'), t, h);
  fadeIn(document.querySelector('#sHook .hook'), t, h.s + .1, .35, 20);
  const on = t > h.s + 1.3; $('sw').classList.toggle('on', on);
  $('sw').querySelector('i').style.setProperty('--x', `${DIR * 86 * eo(p(t, h.s + 1.3, .2))}px`);
  $('sw').style.transform = `scale(${1 - .06 * Math.sin(Math.PI * p(t, h.s + 1.2, .25))})`;
  $('h0').style.transform = `rotate(${Math.sin(t * 2) * 3}deg) scale(${1 + .04 * p(t, h.s, h.d)})`; GM.face('h0', on ? '😁' : '😄');

  shot($('sWed'), t, B.wed); lights('w', t); $('wh').style.transform = dance(t);
  popIn($('c1'), t, B.wed.s + .15, .4);
  document.querySelectorAll('.dancer').forEach((d, i) => { d.style.transform = `translateY(${-Math.abs(Math.sin(t * 6.9 + (i % 2) * 1.5)) * 90}px) rotate(${Math.sin(t * 6.9 + i) * 10}deg)`; });

  const w = B.wait; shot($('sWait'), t, w);
  [0, 1, 2].forEach(i => { $('t' + i).style.transform = i === 1 && t > w.vs && t < w.ve ? `scale(${1 + .05 * Math.abs(Math.sin((t - w.vs) * 17))})` : `translateY(${Math.sin(t * 1.4 + i) * 5}px)`; });
  words($('sub1'), t, w);

  shot($('sAns'), t, B.ans); lights('v', t); talk($('vh'), t, B.ans, dance(t, .5));
  GM.face('vh', t > GM.at(B.ans, .62) ? '😳' : '😆');
  $('rphone').style.transform = `rotate(${20 + Math.sin(t * 9) * 5}deg)`; words($('sub2'), t, B.ans);

  shot($('sFix'), t, B.fix); fadeIn($('fix'), t, B.fix.s + .1, .35, 24);

  shot($('sApp'), t, a);
  const cur = GM.play('ph', t, CUES, { taps: TAPS, rings: RINGS });
  $('clk').textContent = cur.clock; $('clk').style.transform = `scale(${1 + .1 * (1 - eo(p(t, cur.at, .3)))})`;
  GM.vo($('vo'), t, a);

  shot($('sCalm'), t, B.calm); lights('u', t * .6); talk($('uh'), t, B.calm, dance(t * .5, .6)); words($('sub3'), t, B.calm);
  $('ball').style.transform = $('ball3').style.transform = `rotate(${Math.sin(t * 2) * 8}deg)`;
  GM.end(t, B.end);
});
