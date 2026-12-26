// G6 "צריך לדבר עם המועמד" — ten minutes with him: three calendars, or one button inside the rikma.
// The real card with the button is the one of somebody who offers a resource (lev/cards/rektom.svelte).
const R = Reel, { $, p, eo, back, fadeIn, popIn, words, shot, shotSpan, talk, LANG, str } = R;
const TAKEN = [1, 0, 1, 1, 0, 0, 1, 1, 0, 1, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 1];

R.mount(`
  <div class="shot bg5" id="sHook"><div class="hook" data-t="hook"></div>${GM.head('h0', 'ring5', '👩‍🦰')}
    <div id="offer"><span class="mini ring4"><span class="emo">😌</span></span><div><b data-t="n2"></b><span class="s"><span data-t="r2"></span></span></div></div></div>
  <div class="shot bgn" id="sRun">
    <div class="m" id="m0"><div class="head ring4" style="top:520px"><span class="face emo">😌</span></div><div class="chip" style="top:1230px">📋 <span data-t="copy"></span></div></div>
    <div class="m" id="m1"><div class="chat2"><div class="msg me" id="q1a" style="opacity:1" data-t="q1"></div><div class="msg me" id="q2a" data-t="q2"></div></div></div>
    <div class="m" id="m2"><div class="head ring3" style="top:480px"><span class="face emo">🤨</span></div><div class="chat2" style="top:1220px;align-items:center"><div class="msg" id="q3a" style="opacity:1" data-t="q3"></div></div></div>
    <div class="m" id="m3"><div id="tabs"><div class="bar">${[1, 2, 3].map(i => `<span id="tb${i}" data-t="tab${i}"></span>`).join('')}</div><div id="wk2">${TAKEN.map(() => '<i></i>').join('')}</div></div></div>
  </div>
  <div class="shot bg5" id="sDesk"><div class="head ring5" id="hd"><span class="face emo">😩</span></div><span class="emo" id="paper">📅</span><span class="emo" id="lap">💻</span><div id="desk"></div><div class="sub" id="u1" data-line="s1"></div></div>
  <div class="shot center" id="sOr" style="background:var(--night)"><div class="cap" id="orr" data-t="or" style="position:static"></div></div>
  <div class="shot bgapp" id="sApp">${GM.phone('ph', ['card', 'form-2', 'created'], { w: 860, h: 1390, top: 90 })}<div class="vo" id="vo" data-line="vo"></div></div>
  <div class="shot bg4" id="sOri">
    <div class="tg"><div class="hd"><img src="../_reel/gm/img/logo.png"><span data-t="bot"></span></div><div class="b" data-t="bt"></div><div class="k" id="key"><span id="kt"></span><i id="ktap"></i></div><div class="b" id="bon" data-t="bon"></div><div class="b" id="brd" data-t="brd"></div></div>
    ${GM.head('ho', 'ring4', '😌')}<span class="emo" id="cart">🛒</span><span class="emo" id="q1">🧍‍♀️</span><div class="sub" id="u2" data-line="o1" style="top:1640px"></div></div>
  ${GM.endHtml()}
`);
document.querySelectorAll('#q1a,#q2a,#q3a').forEach(e => { if (!e.textContent) e.innerHTML = str(e.dataset.t); });

const B = R.plan([
  { id: 'hook', min: 2.9 },
  { id: 'run', min: 5 },
  { id: 'desk', line: 's1', min: 2.6, pad: .4, lead: .35 },
  { id: 'or', min: 1 },
  { id: 'app', line: 'vo', min: 8, pad: .8, lead: .4 },
  { id: 'ori', line: 'o1', min: 4.4, pad: .7, lead: 1.9 },
  { id: 'end', line: 'end', min: 4.4, pad: 1.6, lead: .2 },
]);

const r = B.run, M = [0, 1, 2.4, 3.4].map(x => r.s + x), a = B.app, A = q => GM.at(a, q), o = B.ori;
const CUES = [
  { at: a.s, shot: 'card', clock: '11:20' },
  { at: A(.14), shot: 'card', cam: ['card', 'link', 1.35], clock: '11:20', glide: .7 },
  { at: A(.44), shot: 'form-2', cam: ['form-2', 'title', 1.35], clock: '11:20', glide: .3 },
  { at: A(.56), shot: 'form-2', cam: ['form-2', 'who', 1.35], clock: '11:20', glide: .5 },
  { at: A(.68), shot: 'form-2', cam: ['form-2', 'create', 1.2], clock: '11:20', glide: .5 },
  { at: A(.8), shot: 'created', cam: [180, 700, 1.05], clock: '11:21', glide: .3 },
];
GM.sfx('tick', M[0] + .15, .5, .2); [M[1] + .05, M[1] + .8, M[2] + .1].forEach(x => GM.sfx('pop', x, .45, .2)); [0, .5, 1].forEach(x => GM.sfx('tick', M[3] + x, .5, .2));
GM.sfx('tick', A(.43), .5, .2); GM.sfx('tick', A(.79), .5, .2); GM.sfx('tick', o.s + .9, .5, .2); GM.sfx('ding', o.s + 1.35, .4);

R.run(t => {
  const h = B.hook; shot($('sHook'), t, h); fadeIn(document.querySelector('#sHook .hook'), t, h.s + .1, .35, 20); popIn($('offer'), t, h.s + .6, .4);
  $('h0').style.transform = `rotate(${Math.sin(t * 1.8) * 3}deg) scale(${1 + .04 * p(t, h.s, h.d)})`;

  shot($('sRun'), t, r); M.forEach((s, i) => shotSpan($('m' + i), t, s, M[i + 1] ?? r.e));
  popIn(document.querySelector('#m0 .chip'), t, M[0] + .15, .3, 'translateX(-50%)');
  popIn($('q1a'), t, M[1] + .05, .3); popIn($('q2a'), t, M[1] + .8, .3); popIn($('q3a'), t, M[2] + .1, .3);
  const tab = Math.min(2, Math.floor(Math.max(0, t - M[3]) / .5)), C = ['#f472b6', '#34d399', '#d5d8e4'];
  [1, 2, 3].forEach(i => { $('tb' + i).classList.toggle('on', i === tab + 1); $('tb' + i).style.visibility = i <= tab + 1 ? '' : 'hidden'; });
  document.querySelectorAll('#wk2 i').forEach((e, i) => { const x = TAKEN[(i + tab * 7) % 25]; e.classList.toggle('x', !!x && tab < 2 || tab === 2 && i % 2 === 0); e.style.setProperty('--c', C[tab]); });
  $('tabs').style.transform = `rotate(${(tab - 1) * 1.5}deg)`;

  const d = B.desk; shot($('sDesk'), t, d); const fall = eo(p(t, d.s, .35)); talk($('hd'), t, d, `translateY(${-160 + 160 * fall}px) rotate(${(LANG === 'he' ? -1 : 1) * 82 * fall}deg)`); words($('u1'), t, d);
  shot($('sOr'), t, B.or); popIn($('orr'), t, B.or.s + .1, .35);

  shot($('sApp'), t, a);
  GM.play('ph', t, CUES, { taps: [{ at: A(.43), on: ['card', 'link'] }, { at: A(.79), on: ['form-2', 'create'] }], rings: [{ s: A(.2), e: A(.41), on: ['card', 'link'] }, { s: A(.47), e: A(.56), on: ['form-2', 'title'] }, { s: A(.59), e: A(.69), on: ['form-2', 'who'] }] });
  GM.vo($('vo'), t, a);

  shot($('sOri'), t, o); const on = t > o.s + .9;
  $('kt').textContent = `${on ? '✅' : '💤'} ${str('bmt')} (${on ? 2 : 1}/2)`; $('key').style.background = on ? '#15803d' : '';
  $('ktap').style.opacity = p(t, o.s + .5, .2) * (1 - p(t, o.s + .95, .3)); $('ktap').style.transform = `scale(${1.3 - .4 * p(t, o.s + .5, .4) + .8 * p(t, o.s + .95, .3)})`;
  popIn($('bon'), t, o.s + 1.1, .3); popIn($('brd'), t, o.s + 1.35, .35);
  GM.face('ho', t > o.vs - .1 ? '😃' : '😌'); talk($('ho'), t, o); words($('u2'), t, o);
  $('q1').style.transform = `translateX(${Math.sin(t) * 6}px)`;
  GM.end(t, B.end);
});
