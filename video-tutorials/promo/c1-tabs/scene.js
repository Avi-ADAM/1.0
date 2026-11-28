// C1 "14 טאבים" — fourteen tabs, three technicians, one sentence in /made-for-you.
const R = Reel, { $, p, eo, back, fadeIn, popIn, words, shot, shotSpan, talk, str } = R;
const FAN = id => `<div class="fan" id="${id}"><div class="cage"></div><svg class="blades" viewBox="-50 -50 100 100">
  ${[0, 120, 240].map(a => `<path transform="rotate(${a})" d="M0 0 C 8 -10, 30 -14, 40 -4 C 30 6, 10 6, 0 0Z" fill="#e2e8f0"/>`).join('')}
  <circle r="7" fill="#64748b"/></svg><div class="stem"></div><div class="base"></div></div>`;
const CALLS = [{ id: 't1', face: '🧔', prop: '🕗 ↔ 🕕' }, { id: 't2', face: '🧑‍🔧', prop: '📸🏷️' }, { id: 't3', face: '👨‍🔧', prop: '🧯💨' }];
const Q = str('q');

R.mount(`
  <div class="shot room" id="sHook">
    <div class="guy" id="guy1"><span class="emo">🥵</span></div>
    ${FAN('fan1')}
    <span class="drops emo" id="dr1" style="top:640px;inset-inline-start:420px">💦</span>
    <div id="laptop" class="emo">💻</div>
    <div class="hook" data-t="hook"></div>
  </div>
  <div class="shot" id="sTabs" style="background:#101418">
    <div id="count" class="mono">14</div>
    <div id="br">
      <div id="tabs">${Array.from({ length: 14 }, (_, i) => `<b class="${i === 13 ? 'on' : ''}">${Q}</b>`).join('')}</div>
      <div id="url">🔍 ${Q}</div>
      ${[1, 2, 3, 4].map(i => `<div class="res"><div class="t">${Q} ${i === 1 ? '— 24/7' : '#' + i}</div><div class="s"><span class="stars">★★★★☆</span> · ${Q}…</div></div>`).join('')}
    </div>
  </div>
  ${CALLS.map((c, i) => `
  <div class="shot call" id="s${c.id}">
    <div class="me"><span class="emo" id="mf${i}">😐</span><span class="ph emo">📱</span></div>
    <div class="wire"></div>
    <div class="tech" id="tk${i}"><span class="emo">${c.face}</span></div>
    <div class="prop emo">${c.prop}</div>
    <div class="sub"><span class="spk">📞 <span data-t="tech"></span> ${i + 1}</span><span id="x${c.id}" data-line="${c.id}"></span></div>
  </div>`).join('')}
  <div class="shot room" id="sChaos">
    <div id="tabs2"></div>
    ${FAN('fan2')}
  </div>
  <div class="shot" id="sApp">
    <div id="orTag" data-t="or"></div>
    <div class="mfy" id="card">
      <div class="mhead"><i></i><span data-t="label"></span></div>
      <div class="txt"><span id="typed"></span><span class="caret" id="caret"></span></div>
      <div class="tags"><span class="tag" data-t="tag1"></span><span class="tag" data-t="tag2"></span></div>
    </div>
    <div id="offer"><span class="dot"></span><span data-t="offer"></span></div>
    <div class="vo" id="vo" data-line="vo"></div>
  </div>
  <div class="shot room" id="sWin">
    <div class="shine"></div>
    ${FAN('fan3')}
    <div class="guy" id="guy2"><span class="emo" id="gf">😌</span></div>
    <div class="sub" id="sg" data-line="guy"></div>
  </div>
  <div class="shot center end" id="sEnd">
    <div class="l1" id="l1" data-t="l1"></div>
    <div class="l2" id="l2" data-t="l2"></div>
    <div class="mark" id="mark">${R.MARK}</div>
    <div class="cta" id="cta" data-t="cta"></div>
    <div class="note" id="note" data-t="note"></div>
  </div>
`);

const B = R.plan([
  { id: 'hook', min: 2.8 },
  { id: 'tabs', min: 2.4 },
  { id: 't1', line: 't1', min: 1.9, pad: .3 },
  { id: 't2', line: 't2', min: 1.9, pad: .3 },
  { id: 't3', line: 't3', min: 2.2, pad: .5 },
  { id: 'chaos', min: 2.6 },
  { id: 'type', min: 2.6 },
  { id: 'app', line: 'vo', min: 4.0, pad: .3, lead: .1 },
  { id: 'offer', min: 1.4 },
  { id: 'win', line: 'guy', min: 2.6, pad: 1.0, lead: .8 },
  { id: 'end', line: 'end', min: 5.2, pad: 1.8, lead: .2 },
]);
const TEXT = str('text');
const spin = (id, t, speed, wobble = 0) => {
  document.querySelector(`#${id} .blades`).style.transform = `rotate(${t * speed}deg)`;
  if (wobble) $(id).style.transform = `rotate(${Math.sin(t * 23) * wobble}deg)`;
};

R.run(t => {
  // a dying fan, a sweating man
  const bh = B.hook; shot($('sHook'), t, bh);
  fadeIn(document.querySelector('#sHook .hook'), t, bh.s + .1, .35, 20);
  spin('fan1', t, 160 + 60 * Math.sin(t * 3), 2.5);                 // it stutters
  $('dr1').style.transform = `translateY(${((t * 300) % 260)}px)`; $('dr1').style.opacity = 1 - ((t * 300) % 260) / 260;
  $('guy1').style.transform = `rotate(${Math.sin(t * 2) * 3}deg)`;

  // zoom out on fourteen tabs
  const bt = B.tabs; shot($('sTabs'), t, bt);
  const z = eo(p(t, bt.s, 1.6));
  $('br').style.transform = `scale(${2.1 - 1.1 * z})`;
  popIn($('count'), t, bt.s + 1.4, .4);

  // three calls
  CALLS.forEach((c, i) => {
    const b = B[c.id]; shot($('s' + c.id), t, b);
    talk($('tk' + i), t, b);
    words($('x' + c.id), t, b);
    $('mf' + i).textContent = t > b.ve ? ['😑', '😒', '🫠'][i] : '😐';
  });

  // close a tab, two open; the fan gives up
  const bc = B.chaos; shot($('sChaos'), t, bc);
  const k = p(t, bc.s, bc.d);
  const n = Math.max(1, Math.round(4 + 14 * k * k));
  if ($('tabs2').childElementCount !== n) $('tabs2').innerHTML = Array.from({ length: n }, () => `<b>${Q}<i>✕</i></b>`).join('');
  const fall = eo(p(t, bc.s + 1.4, .5));
  spin('fan2', t, 200 * (1 - fall));
  $('fan2').style.transform = `rotate(${(R.LANG === 'he' ? -1 : 1) * 90 * fall}deg)`;

  // or: one sentence in the concierge
  const by = B.type, ba = B.app, bo = B.offer;
  shotSpan($('sApp'), t, by.s, bo.e);
  popIn($('orTag'), t, by.s + .05, .35);
  fadeIn($('card'), t, by.s + .2, .45, 60);
  const m = Math.round(TEXT.length * p(t, by.s + .55, by.e - by.s - .5));
  $('typed').textContent = TEXT.slice(0, m);
  $('caret').style.opacity = m < TEXT.length ? (Math.floor(t * 3) % 2 ? .3 : 1) : 0;
  words($('vo'), t, ba, 14); $('vo').style.opacity = t > ba.vs - .1 && t < ba.e ? 1 : 0;
  document.querySelectorAll('#card .tag').forEach((g, i) => popIn(g, t, ba.vs + (ba.ve - ba.vs) * (.55 + i * .15), .4));
  popIn($('offer'), t, bo.s + .05, .45);

  // the trophy
  const bw = B.win; shot($('sWin'), t, bw);
  const lift = eo(p(t, bw.s + .1, .6));
  $('fan3').style.transform = `translateY(${120 - 120 * lift}px) rotate(${Math.sin(t * 2) * 4}deg)`;
  spin('fan3', t, 600);
  talk($('guy2'), t, bw);
  $('gf').textContent = t > bw.vs ? '🤔' : '😌';
  words($('sg'), t, bw);

  const be = B.end; shot($('sEnd'), t, be, .25);
  R.endCard(t, be, ['l1', 'l2', 'mark', 'cta', 'note']);
});
