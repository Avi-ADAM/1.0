// R3 "נראה 14:02" — the blue ticks, thirty days of waiting, and the same proposal on a rikma clock.
const R = Reel, { $, p, eo, back, fadeIn, popIn, words, shot, shotSpan, talk, str } = R;
const LOGO = (cls = '') => `<div class="logo ${cls}"><span class="emo">☕</span><span data-t="rk2"></span></div>`;
window.STR.rk2 = { he: 'קפה פינה', en: 'Corner Café' };

R.mount(`
  <div class="shot" id="sHook">
    <div class="chat">
      <div class="bar"><div class="av emo">😎</div><div><b data-t="dan"></b><small data-t="seen"></small></div></div>
      <div class="me"><span data-t="msg"></span>${LOGO()}<span class="tick">14:01 <b>✓✓</b></span></div>
    </div>
    <div class="hook" style="top:1180px" data-t="hook"></div>
  </div>
  <div class="shot" id="sWait">
    <div class="shot" id="wait" style="opacity:1">
      <div id="win"><div class="sky" id="sky"></div><div id="rain"></div><span id="sun" class="emo">☀️</span></div>
      <div id="table"></div>
      <div id="plant" class="emo">🌱</div>
      <div id="cob" class="emo">🕸️</div>
      <div id="her"><span class="emo" id="herf">🙂</span><span class="scarf emo" id="scarf">🧣</span></div>
      <div id="myphone" class="emo">📱</div>
      <div id="day"></div>
    </div>
  </div>
  <div class="shot" id="sStory">
    <div class="shot" id="story" style="opacity:1">
      <div class="bars"><i><b id="sbar"></b></i><i></i><i></i></div>
      <div class="who"><div class="av emo">😎</div><span data-t="dan"></span></div>
      <div id="palm" class="emo">🌴</div><div id="sunS" class="emo">🌞</div>
      <div id="coco" class="emo">🥥</div>
      <div id="feet" class="emo">🦶🦶</div>
      <div id="act" data-t="active"></div>
    </div>
  </div>
  <div class="shot center" id="sSame" style="background:radial-gradient(90% 60% at 50% 45%, #3a1257, var(--night))">
    <div class="card-cap" style="position:static;font-size:110px" data-t="same"></div>
  </div>
  <div class="shot" id="sApp" style="background:radial-gradient(90% 60% at 50% 40%, #2a1050, var(--night))">
    <div class="phone" id="ph"><div class="notch"></div><div class="scr">
      <div class="top" data-t="rk"></div>
      <div class="vcard">
        <h3 data-t="prop"></h3><div class="by" data-t="by"></div>
        ${LOGO()}
        <div class="clock">
          <svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="42" fill="none" stroke="#e4dcfa" stroke-width="12"/>
            <circle id="ring" cx="50" cy="50" r="42" fill="none" stroke="#ff0092" stroke-width="12" stroke-linecap="round" stroke-dasharray="264" stroke-dashoffset="0"/></svg>
          <div><div class="k" data-t="left"></div><div class="v" id="cd">48:00:00</div></div>
        </div>
        <div class="votes"><span class="ok">✓ <span data-t="signed"></span>: Noa</span><span data-t="waiting"></span></div>
        <div id="done"><span data-t="approved"></span><small data-t="silent"></small></div>
      </div>
    </div></div>
    <div id="calm" class="emo">😌💻</div>
    <div class="vo" id="vo" data-line="vo"></div>
  </div>
  <div class="shot" id="sBack">
    <div class="shot" id="office" style="opacity:1">
      <div id="wall">${LOGO()}</div>
      <div id="dan"><span class="emo" id="danf">🤨</span></div>
      <div id="bag" class="emo">🧳</div>
      <div id="noa"><span class="emo" id="noaf">😐</span></div>
      <div id="lap" class="emo">💻</div>
      <div class="sub sm" id="sd1"><span class="spk" data-t="dan"></span><span data-line="d1" id="td1"></span></div>
      <div class="sub sm" id="sn1"><span class="spk">Noa</span><span data-line="n1" id="tn1"></span></div>
      <div class="sub sm" id="sd2"><span class="spk" data-t="dan"></span><span data-line="d2" id="td2"></span></div>
    </div>
  </div>
  <div class="shot center end" id="sEnd">
    <div class="l1" id="l1" data-t="l1"></div>
    <div class="l2" id="l2" data-t="l2"></div>
    <div class="mark" id="mark">${R.MARK}</div>
    <div class="cta" id="cta" data-t="cta"></div>
  </div>
`);
if (R.LANG === 'he') document.querySelectorAll('.spk').forEach(s => { if (s.textContent === 'Noa') s.textContent = 'נועה'; });
if (R.LANG === 'he') document.querySelector('.votes .ok').innerHTML = '✓ חתמה: נועה';

const B = R.plan([
  { id: 'hook', min: 3.6 },
  { id: 'w1', min: 1.7 }, { id: 'w4', min: 1.7 }, { id: 'w12', min: 1.8 }, { id: 'w30', min: 2.0 },
  { id: 'story', min: 2.8 },
  { id: 'same', min: 1.6 },
  { id: 'app', line: 'vo', min: 5.6, pad: .5, lead: .3 },
  { id: 'done', min: 2.4 },
  { id: 'd1', line: 'd1', min: 1.6, pad: .3 },
  { id: 'n1', line: 'n1', min: 1.3, pad: .5 },
  { id: 'd2', line: 'd2', min: 2.2, pad: .9 },
  { id: 'end', line: 'end', min: 4.8, pad: 1.6, lead: .2 },
]);

const DAYS = [['w1', 'd1', '🙂'], ['w4', 'd4', '😟'], ['w12', 'd12', '😩'], ['w30', 'd30', '🥶']];
const hms = s => [Math.floor(s / 3600), Math.floor(s / 60) % 60, Math.floor(s % 60)].map(v => String(v).padStart(2, '0')).join(':');

R.run(t => {
  // the blue ticks
  const bh = B.hook; shot($('sHook'), t, bh);
  popIn(document.querySelector('#sHook .me'), t, bh.s + .1, .4);
  const tk = document.querySelector('#sHook .tick b');
  tk.style.color = t > bh.s + .9 ? '#53bdeb' : '#8696a0';
  tk.style.transform = `scale(${1 + .4 * Math.sin(Math.PI * p(t, bh.s + .9, .4))})`;
  fadeIn(document.querySelector('#sHook .hook'), t, bh.s + 1.2, .35, 20);

  // thirty days, in four cuts
  shotSpan($('sWait'), t, B.w1.s, B.w30.e);
  const cur = DAYS.findIndex(([id]) => t >= B[id].s && t < B[id].e);
  if (cur >= 0) {
    const [id, key, face] = DAYS[cur], b = B[id];
    $('day').textContent = str(key);
    $('day').style.transform = `scale(${back(p(t, b.s, .3)) || .4})`;
    $('herf').textContent = face;
    $('scarf').style.opacity = cur === 3 ? 1 : 0;
    $('cob').style.opacity = cur >= 2 ? 1 : 0;
    $('plant').textContent = cur >= 2 ? '🥀' : '🌱';
    $('plant').style.transform = `rotate(${cur >= 2 ? 18 : 0}deg)`;
    $('sky').style.opacity = cur === 3 ? 1 : cur === 2 ? .5 : 0;
    $('rain').style.opacity = cur === 3 ? 1 : 0;
    $('rain').style.backgroundPosition = `${-t * 60}px ${t * 400}px`;
    $('sun').style.opacity = cur >= 2 ? 0 : 1;
    // day 4: she checks the phone again
    const lift = cur === 1 ? Math.sin(Math.PI * p(t, b.s + .3, 1.0)) : 0;
    $('myphone').style.transform = `rotate(${-14 + 30 * lift}deg) translateY(${-160 * lift}px)`;
    $('her').style.transform = `rotate(${Math.sin(t * 1.2) * 2}deg)`;
  }

  // meanwhile, his story
  const bs = B.story; shot($('sStory'), t, bs);
  $('sbar').style.width = 100 * p(t, bs.s, bs.d) + '%';
  $('feet').style.transform = `rotate(${-8 + Math.sin(t * 3) * 4}deg)`;
  $('coco').style.transform = `rotate(${Math.sin(t * 2) * 6}deg)`;
  popIn($('act'), t, bs.s + .9, .4, 'translateX(-50%)');

  // "the same thing, in a rikma"
  const bm = B.same; shot($('sSame'), t, bm);
  popIn(document.querySelector('#sSame .card-cap'), t, bm.s + .05, .4);

  // the rikma clock runs; she goes back to work
  const ba = B.app, bd = B.done;
  shotSpan($('sApp'), t, ba.s, bd.e);
  fadeIn($('ph'), t, ba.s, .45, 80);
  words($('vo'), t, ba, 14); $('vo').style.opacity = t > ba.vs - .1 && t < ba.e ? 1 : 0;
  const run = p(t, ba.s + .6, bd.s + .3 - (ba.s + .6));
  const left = 48 * 3600 * (1 - Math.pow(run, 1.4));
  $('cd').textContent = hms(Math.max(0, left));
  $('ring').setAttribute('stroke-dashoffset', String(264 * (1 - left / (48 * 3600))));
  fadeIn($('calm'), t, ba.vs + (ba.ve - ba.vs) * .35, .5, 30);
  const dq = popIn($('done'), t, bd.s + .3, .45);
  $('calm').style.opacity = t > bd.s + .3 ? 0 : $('calm').style.opacity;

  // back from vacation
  shotSpan($('sBack'), t, B.d1.s, B.d2.e);
  [['d1', 'sd1', 'td1'], ['n1', 'sn1', 'tn1'], ['d2', 'sd2', 'td2']].forEach(([id, box, txt]) => {
    const b = B[id];
    $(box).style.opacity = t >= b.s && t < b.e ? 1 : 0;
    words($(txt), t, b);
  });
  talk($('dan'), t, B.d1); if (t >= B.d2.s) talk($('dan'), t, B.d2);
  talk($('noa'), t, B.n1);
  $('danf').textContent = t < B.d2.vs + .4 ? '🤨' : '😏';
  $('noaf').textContent = t >= B.n1.vs ? '🙂' : '😐';
  $('bag').style.transform = `rotate(${Math.sin(t * 2) * 3}deg)`;
  // he looks at the wall again on his last line
  const look = eo(p(t, B.d2.s, .4));
  $('wall').style.transform = `scale(${1 + .06 * look})`;

  // end card
  const be = B.end; shot($('sEnd'), t, be, .25);
  R.endCard(t, be, ['l1', 'l2', 'mark', 'cta']);
});
