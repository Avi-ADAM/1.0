// G5 "סבתא לא נרשמת" — an account, a password, a code: no. A personal link and a name: yes.
const R = Reel, { $, p, eo, back, fadeIn, popIn, words, shot, shotSpan, talk, LANG } = R;
const GL = '<span class="emo gl">👓</span>', RTL = LANG === 'he';
const FORMS = [
  ['g1', `<h2 data-t="a1"></h2><p data-t="a1b"></p><div class="f">👤 …</div><div class="go" data-t="next"></div>`, 'bg5', '🤨'],
  ['g2', `<h2 data-t="a2"></h2><p data-t="a2b"></p><div class="f bad">🔒 ••••</div><div class="go" data-t="next"></div>`, 'bg4', '🤔'],
  ['g3', `<h2 data-t="a3"></h2><p data-t="a3b"></p><div class="f"><b></b><b></b><b></b><b></b><b></b><b></b></div><div class="go" data-t="next"></div>`, 'bg2', '😤'],
];

R.mount(`
  <div class="shot bg5" id="sHook"><div class="hook" data-t="hook"></div>${GM.head('h0', 'ring5', '👵', '<span class="emo" id="gl0">👓</span>')}<div id="tab0"><span class="emo">👋</span></div></div>
  ${FORMS.map(([id, f, bg]) => `<div class="shot ${bg}" id="s_${id}"><div class="tablet" id="f_${id}">${f}</div>${GM.head('h_' + id, 'ring5 hs', '👵', GL)}<div class="sub" id="u_${id}" data-line="${id}" style="top:1450px"></div></div>`).join('')}
  <div class="shot bg3" id="sKnit">${GM.head('hk', 'ring5', '👵', '<span class="emo gl" style="font-size:230px;margin-left:-115px;top:150px;position:absolute;left:50%">👓</span>')}<div id="lean"></div><span class="emo" id="yarn">🧶</span><span class="emo" id="ndl">🥢</span></div>
  <div class="shot bgapp" id="sHost">${GM.phone('ph', ['invite-0', 'invite-1', 'invite-2'], { w: 820, h: 1340, top: 130 })}</div>
  <div class="shot" id="sWa" style="background:#0b141a"><div id="wah"><span class="mini ring4"><span class="emo">👦</span></span><span data-t="from"></span></div><div id="wam" data-t="wam"></div><i id="wtap"></i></div>
  <div class="shot bgapp" id="sHer">${GM.phone('tb', ['join-0', 'join-1', 'inside-0'], { w: 920, h: 1380, top: 90, bar: false })}</div>
  <div class="vo" id="vo" data-line="vo"></div>
  <div class="shot bgapp" id="sFam">${GM.phone('fm', ['host-1'], { w: 860, h: 1500, top: 180 })}</div>
  <div class="shot bgapp" id="sChat">${GM.phone('ch', ['inside-0', 'inside-1', 'inside-2'], { w: 920, h: 1000, top: 120, bar: false })}${GM.head('hc', 'ring5 hs', '👵', GL)}<div class="sub" id="u_g4" data-line="g4" style="top:1690px"></div></div>
  ${GM.endHtml()}
`);
$('hc').style.cssText = 'top:1190px !important';
$('hc').style.setProperty('top', '1190px', 'important');

const B = R.plan([
  { id: 'hook', min: 2.8 },
  { id: 'g1', line: 'g1', min: 2.4, pad: .3, lead: .45 },
  { id: 'g2', line: 'g2', min: 2.4, pad: .3, lead: .45 },
  { id: 'g3', line: 'g3', min: 2.4, pad: .35, lead: .45 },
  { id: 'knit', min: 2 },
  { id: 'app', line: 'vo', min: 8.6, pad: .8, lead: .4 },
  { id: 'fam', min: 1.9 },
  { id: 'chat', line: 'g4', min: 3, pad: .9, lead: .9 },
  { id: 'end', line: 'end', min: 4.4, pad: 1.3, lead: .2 },
]);

const a = B.app, X = q => a.s + a.d * q;                // the invitation: his phone, WhatsApp, her tablet
const T1 = X(.36), T2 = X(.58);
const HOST = [
  { at: a.s, shot: 'invite-0', cam: ['invite-0', 'panel', 1.12], clock: '18:05' },
  { at: X(.1), shot: 'invite-1', cam: ['invite-1', 'panel', 1.12], clock: '18:05' },
  { at: X(.23), shot: 'invite-2', cam: ['invite-2', 'panel', 1.12], clock: '18:05' },
];
const HER = [
  { at: T2, shot: 'join-0', cam: ['join-0', 'name', 1.3] },
  { at: X(.7), shot: 'join-1', cam: ['join-1', 'name', 1.45], glide: .3 },
  { at: X(.86), shot: 'inside-0' },
];
const c = B.chat;
const CHAT = [
  { at: c.s, shot: 'inside-0', cam: ['inside-0', 'box', 1.35] },
  { at: c.s + .35, shot: 'inside-1', cam: ['inside-1', 'box', 1.35], glide: .2 },
  { at: c.vs, shot: 'inside-2', cam: ['inside-2', 'msg', 1.45] },
];
GM.sfx('tick', X(.22), .5, .2); GM.sfx('pop', T1 + .1, .5, .2); GM.sfx('tick', T2 - .1, .5, .2); GM.sfx('tick', X(.85), .5, .2);
GM.sfx('ding', B.fam.s + .15, .35); GM.sfx('pop', c.vs, .4, .2);

R.run(t => {
  const h = B.hook; shot($('sHook'), t, h); fadeIn(document.querySelector('#sHook .hook'), t, h.s + .1, .35, 20);
  $('h0').style.transform = `rotate(${Math.sin(t * 1.6) * 4}deg)`; $('tab0').style.transform = `scale(${.9 + .1 * eo(p(t, h.s + .3, .5))})`; $('tab0').firstChild.style.transform = `rotate(${Math.sin(t * 8) * 16}deg)`;

  FORMS.forEach(([id]) => { const b = B[id]; shot($('s_' + id), t, b); fadeIn($('f_' + id), t, b.s, .25, -60); talk($('h_' + id), t, b, `rotate(${id === 'g3' ? Math.sin(t * 5) * 3 : 0}deg)`); words($('u_' + id), t, b); });
  shot($('sKnit'), t, B.knit); $('hk').style.transform = `rotate(${Math.sin(t * 2.4) * 4}deg)`; $('yarn').style.transform = `rotate(${t * 60 % 360}deg)`; $('ndl').style.transform = `rotate(${Math.sin(t * 12) * 14}deg)`;

  shotSpan($('sHost'), t, a.s, T1); shotSpan($('sWa'), t, T1, T2); shotSpan($('sHer'), t, T2, a.e);
  GM.play('ph', t, HOST, { taps: [{ at: X(.21), on: ['invite-1', 'wa'] }], rings: [{ s: X(.11), e: X(.2), on: ['invite-1', 'tel'] }, { s: X(.26), e: T1, on: ['invite-2', 'link'] }] });
  popIn($('wam'), t, T1 + .1, .4);
  const u = $('wam').querySelector('u'), tq = p(t, T2 - .5, .35); $('wtap').style.left = u.offsetLeft + $('wam').offsetLeft + u.offsetWidth / 2 - 60 + 'px'; $('wtap').style.top = u.offsetTop + $('wam').offsetTop + u.offsetHeight / 2 - 60 + 'px'; $('wtap').style.opacity = tq * (1 - p(t, T2 - .1, .1)); $('wtap').style.transform = `scale(${1.4 - .5 * tq})`;
  GM.play('tb', t, HER, { taps: [{ at: X(.84), on: ['join-1', 'join'] }], rings: [{ s: X(.61), e: X(.79), on: ['join-0', 'name'] }] });
  GM.vo($('vo'), t, a); $('vo').style.opacity = t > a.s && t < a.e ? $('vo').style.opacity : 0; $('vo').style.zIndex = 6;

  shot($('sFam'), t, B.fam); GM.play('fm', t, [{ at: B.fam.s, shot: 'host-1', clock: '18:06' }], { rings: [{ s: B.fam.s + .3, e: B.fam.e, on: ['host-1', 'toast'] }] });
  shot($('sChat'), t, c); GM.play('ch', t, CHAT, { taps: [{ at: c.vs - .08, on: ['inside-1', 'send'] }] });
  talk($('hc'), t, c); words($('u_g4'), t, c);
  GM.end(t, B.end);
});
