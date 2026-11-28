// R1 "240 אחוז" — mockumentary: four partners, four confident percentages, one calculator.
const R = Reel, { $, p, eo, back, fadeIn, popIn, words, shot, talk, str } = R;

const P = [
  { k: 1, face: '😎', prop: '☕', propPos: 'bottom:40px;inset-inline-end:-30px', num: 70, at: .42 },
  { k: 2, face: '🙄', prop: '💅', propPos: 'bottom:30px;inset-inline-start:-20px', num: 80, at: .82 },
  { k: 3, face: '😌', prop: '🛋️', propPos: 'bottom:-60px;left:50%;margin-left:-95px', num: 50, at: .6 },
  { k: 4, face: '😇', prop: '🗂️', propPos: 'bottom:20px;inset-inline-end:-40px', num: 40, at: .04 },
];
const HOURS = [120, 160, 20, 100];           // illustration: approved hours -> 30 / 40 / 5 / 25

R.mount(`
  <div class="shot center" id="sHook" style="background:radial-gradient(90% 60% at 50% 45%, #2a1f5c, var(--night))">
    <div class="rec"><i></i>REC</div>
    <div class="hook" data-t="hook"></div>
    <div id="grid">${P.map(x => `<div class="mini ring${x.k}"><span class="emo">${x.face}</span></div>`).join('')}</div>
    <div id="mic" class="emo">🎙️</div>
  </div>
  ${P.map(x => `
  <div class="shot bg${x.k}" id="sP${x.k}">
    <div class="rec"><i></i>REC</div>
    <div class="head ring${x.k}" id="h${x.k}"><span class="face emo">${x.face}</span><span class="prop emo" style="${x.propPos}">${x.prop}</span></div>
    <div class="num" id="num${x.k}">${x.num}%</div>
    <div class="tag3"><span data-t="n${x.k}"></span><small data-t="r${x.k}"></small></div>
    <div class="sub" id="sub${x.k}" data-line="p${x.k}"></div>
  </div>`).join('')}
  <div class="shot" id="sCalc" style="background:#120d26">
    <div id="calc">
      <div id="disp"><div id="expr"></div><div id="res"></div></div>
      <div id="keys">${['7','8','9','÷','4','5','6','×','1','2','3','−','0','%','=','+'].map(c => `<b class="${/[÷×−+=%]/.test(c) ? 'op' : ''}" data-k="${c}">${c}</b>`).join('')}</div>
    </div>
    <div id="row">${P.map(x => `<div class="mini ring${x.k}"><span class="emo">${x.face}</span></div>`).join('')}</div>
  </div>
  <div class="shot" id="sStare" style="background:#120d26">
    <div id="mini240">240%</div>
    <div id="dots">. . .</div>
    <div id="row2">${['😳', '😑', '😶', '🫢'].map((f, i) => `<div class="mini ring${i + 1}" id="st${i}"><span class="emo">${f}</span>${i === 0 ? '<span class="emo" id="cup">☕</span>' : ''}</div>`).join('')}</div>
  </div>
  <div class="shot" id="sApp" style="background:radial-gradient(90% 60% at 50% 40%, #2a1050, var(--night))">
    <div class="phone" id="ph"><div class="notch"></div><div class="scr">
      <div class="top"><b data-t="rk"></b><small data-t="rksub"></small></div>
      ${P.map((x, i) => `<div class="mrow" id="m${i}"><div class="av ring${x.k}"><span class="emo">${x.face}</span></div>
        <div class="nm"><span data-t="n${x.k}"></span><small><span class="mono" id="hh${i}">0</span> <span data-t="hrs"></span> <span class="ok" id="ok${i}" data-t="ok"></span></small>
        <div class="bar"><i id="bar${i}"></i></div></div><div class="pc" id="pc${i}">–</div></div>`).join('')}
      <div id="sum"><span data-t="total"></span><b id="sumv">100%</b></div>
    </div></div>
    <div class="vo" id="vo" data-line="vo"></div>
  </div>
  <div class="shot bg3" id="sPunch">
    <div class="head ring3" id="h3b"><span class="face emo" id="f3b">🤨</span></div>
    <div id="phone2" class="emo">📱</div>
    <div class="tag3"><span data-t="n3"></span><small data-t="r3"></small></div>
    <div class="sub" id="sub3b" data-line="p3b"></div>
  </div>
  <div class="shot center end" id="sEnd">
    <div class="l1" id="l1" data-t="l1"></div>
    <div class="l2" id="l2" data-t="l2"></div>
    <div class="mark" id="mark">${R.MARK}</div>
    <div class="cta" id="cta" data-t="cta"></div>
  </div>
`);

const B = R.plan([
  { id: 'hook', min: 2.7 },
  { id: 'p1', line: 'p1', min: 2.6, pad: .45 },
  { id: 'p2', line: 'p2', min: 2.6, pad: .45 },
  { id: 'p3', line: 'p3', min: 2.6, pad: .45 },
  { id: 'p4', line: 'p4', min: 2.6, pad: .5 },
  { id: 'calc', min: 2.9 },
  { id: 'stare', min: 2.2 },
  { id: 'app', line: 'vo', min: 5.5, pad: .5, lead: .2 },
  { id: 'punch', line: 'p3b', min: 2.4, pad: .8 },
  { id: 'end', line: 'end', min: 4.8, pad: 1.6, lead: .2 },
]);

const EXPR = '70+80+50+40';

R.run(t => {
  // hook: four faces pop around the mic
  const bh = B.hook; shot($('sHook'), t, bh);
  fadeIn(document.querySelector('#sHook .hook'), t, bh.s + .1, .35, 20);
  document.querySelectorAll('#grid .mini').forEach((m, i) => popIn(m, t, bh.s + .5 + i * .25, .4));
  $('mic').style.transform = `rotate(${Math.sin(t * 3) * 6}deg)`;
  document.querySelectorAll('#sHook .rec i, #sP1 .rec i').forEach(r => r.style.opacity = Math.floor(t * 2) % 2 ? .2 : 1);

  // the four interviews
  P.forEach(x => {
    const b = B['p' + x.k]; shot($('sP' + x.k), t, b);
    document.querySelectorAll(`#sP${x.k} .rec i`).forEach(r => r.style.opacity = Math.floor(t * 2) % 2 ? .2 : 1);
    const zoom = 1 + .05 * p(t, b.s, b.d);                  // slow push-in, documentary style
    talk($('h' + x.k), t, b, `scale(${zoom})`);
    words($('sub' + x.k), t, b);
    popIn($('num' + x.k), t, b.vs + (b.ve - b.vs) * x.at, .4, `rotate(${x.k % 2 ? -8 : 8}deg)`);
  });

  // calculator: the four numbers typed, then 240%
  const bc = B.calc; shot($('sCalc'), t, bc);
  const typed = Math.floor(EXPR.length * p(t, bc.s + .2, 1.5));
  $('expr').textContent = EXPR.slice(0, typed);
  const key = EXPR[typed - 1] === '+' ? '+' : EXPR[typed - 1];
  const eq = t > bc.s + 1.9;
  document.querySelectorAll('#keys b').forEach(k => k.classList.toggle('hit', (!eq && typed > 0 && t < bc.s + 1.75 && k.dataset.k === key) || (eq && t < bc.s + 2.1 && k.dataset.k === '=')));
  const rq = p(t, bc.s + 2.0, .35);
  $('res').textContent = rq > 0 ? '240%' : '';
  $('res').style.color = rq > 0 ? '#c1121f' : '';
  const shake = rq > 0 && rq < 1 ? Math.sin(t * 80) * 14 * (1 - rq) : 0;
  $('calc').style.transform = `translateX(${shake}px)`;
  document.querySelectorAll('#row .mini').forEach((m, i) => { m.style.transform = `translateY(${rq > 0 ? -18 * eo(rq) : 0}px)`; });

  // the stare: silence, one sip of coffee
  const bs = B.stare; shot($('sStare'), t, bs);
  const dots = Math.min(3, Math.floor(p(t, bs.s + .2, 1.2) * 4));
  $('dots').textContent = '. '.repeat(dots).trim() || ' ';
  const sip = Math.sin(Math.PI * p(t, bs.s + 1.2, .9));
  $('cup').style.transform = `translate(${-60 * sip}px, ${-120 * sip}px) rotate(${-30 * sip}deg)`;
  document.querySelectorAll('#row2 .mini').forEach((m, i) => { m.style.transform = `translateY(${Math.sin(t * 1.3 + i) * 4}px)`; });

  // the rikma: hours logged -> approved -> shares that add up to 100
  const ba = B.app; shot($('sApp'), t, ba);
  fadeIn($('ph'), t, ba.s, .45, 80);
  words($('vo'), t, ba, 14); $('vo').style.opacity = t > ba.vs - .1 ? 1 : 0;
  const span = ba.ve - ba.vs;
  const tHours = ba.vs + span * .33, tOk = ba.vs + span * .55, tPct = ba.vs + span * .75;
  HOURS.forEach((h, i) => {
    fadeIn($('m' + i), t, ba.s + .3 + i * .15, .35, 24);
    $('hh' + i).textContent = Math.round(h * eo(p(t, tHours + i * .1, .7)));
    $('ok' + i).style.opacity = eo(p(t, tOk + i * .15, .3));
    const pc = h / 4;                                       // of 400 approved hours
    const q = eo(p(t, tPct + i * .12, .7));
    $('pc' + i).textContent = q > 0 ? Math.round(pc * q) + '%' : '–';
    $('bar' + i).style.width = pc * q + '%';
  });
  const sq = fadeIn($('sum'), t, tPct + .9, .4, 20);
  $('sumv').style.transform = `scale(${1 + .18 * Math.sin(Math.PI * p(t, tPct + 1.2, .5))})`;

  // punchline: the idea guy reads his 5%
  const bp = B.punch; shot($('sPunch'), t, bp);
  talk($('h3b'), t, bp);
  $('f3b').textContent = t > bp.vs + (bp.ve - bp.vs) * .5 ? '😤' : '🤨';
  $('phone2').style.transform = `rotate(${-12 + Math.sin(t * 2) * 4}deg)`;
  words($('sub3b'), t, bp);

  // end card
  const be = B.end; shot($('sEnd'), t, be, .25);
  R.endCard(t, be, ['l1', 'l2', 'mark', 'cta']);
});
