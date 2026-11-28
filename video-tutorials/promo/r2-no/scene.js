// R2 "איפה הכפתור של הלא" — the partner who says no to everything, and a proposal card with no "no" on it.
const R = Reel, { $, p, eo, back, fadeIn, popIn, words, shot, shotSpan, talk, str } = R;
const QA = [['q1', 'a'], ['n1', 'nay'], ['q2', 'b'], ['n2', 'nay'], ['q3', 'c'], ['n3', 'nay'], ['q4', 'a'], ['n4', 'nay']];
const LINE = id => id[0] === 'n' ? 'no' : id;
const HEAD = { a: 'pa', b: 'pb', c: 'pc', nay: 'pn' };

R.mount(`
  <div class="shot meet" id="meet">
    <div id="table"></div>
    <div class="pp" id="pa"><span class="emo">🙂</span></div>
    <div class="pp" id="pb"><span class="emo">🙂</span></div>
    <div class="pp" id="pc"><span class="emo">🙂</span></div>
    <div class="pp" id="pn"><span class="emo">😑</span></div>
    <div id="noBig"></div>
    <div class="hook" data-t="hook"></div>
    <div class="sub">${QA.map(([id, who]) => `<div id="w_${id}" style="opacity:0;position:absolute;left:0;right:0"><span class="spk" data-t="${who}"></span><span id="t_${id}" data-line="${LINE(id)}"></span></div>`).join('')}</div>
  </div>
  <div class="shot center" id="sThen" style="background:radial-gradient(90% 60% at 50% 45%, #3a1257, var(--night))">
    <div class="card-cap" style="position:static;font-size:110px" data-t="then"></div>
  </div>
  <div class="shot" id="sPhone">
    <div class="phone" id="ph"><div class="notch"></div><div class="scr">
      <div class="top" data-t="rk"></div>
      <div class="pcard"><div class="in">
        <span class="k" data-t="kind"></span>
        <h3 data-t="res"></h3>
        <div class="pz emo">🍕</div>
        <div class="by" data-t="by"></div><div class="amt" data-t="amt"></div>
        <div class="v2" id="v2"><small data-t="ver2"></small><span data-t="counter"></span></div>
      </div>
      <div class="foot">
        <div class="b chat" id="bChat"><span class="emo">💬</span><span data-t="bChat"></span></div>
        <div class="b nego" id="bNego"><span class="emo">⚖️</span><span data-t="bNego"></span></div>
        <div class="b ok" id="bOk"><span class="emo">💗</span><span data-t="bOk"></span></div>
      </div></div>
    </div></div>
    <div id="face"><span class="emo" id="ff">😑</span></div>
    <div id="typer"><span id="typed"></span><span class="caret"></span></div>
    <div id="finger" class="emo">☝️</div>
    <div class="sub" id="sw" style="top:1660px"><span id="tw" data-line="where"></span></div>
    <div class="vo" id="vo" data-line="vo"></div>
  </div>
  <div class="shot" id="sYes">
    <div id="phones">${[0, 1, 2].map(i => `<div class="emo" id="phn${i}">📱<b>✓</b></div>`).join('')}</div>
    <div id="yesTag" data-t="signed"></div>
    <div id="clap" class="emo">👏👏👏</div>
  </div>
  <div class="shot" id="sPizza">
    <div class="pp" id="pz"><span class="emo" id="pzf">😋</span></div>
    <div id="slice" class="emo">🍕</div>
    <div class="sub" id="sh" data-line="huh"></div>
  </div>
  <div class="shot center end" id="sEnd">
    <div class="l1" id="l1" data-t="l1"></div>
    <div class="l2" id="l2" data-t="l2"></div>
    <div class="mark" id="mark">${R.MARK}</div>
    <div class="cta" id="cta" data-t="cta"></div>
  </div>
`);

const B = R.plan([
  { id: 'hook', min: 2.4 },
  ...QA.map(([id]) => id[0] === 'n' ? { id, line: 'no', min: .8, pad: .25 } : { id, line: id, min: 1.0, pad: .15 }),
  { id: 'then', min: 1.7, gap: .3 },
  { id: 'where', line: 'where', min: 3.2, pad: .5, lead: .6 },
  { id: 'vo', line: 'vo', min: 4.6, pad: .3, lead: .1 },
  { id: 'type', min: 2.9 },
  { id: 'yes', min: 2.6 },
  { id: 'huh', line: 'huh', min: 2.4, pad: 1.0, lead: .6 },
  { id: 'end', line: 'end', min: 5.0, pad: 1.8, lead: .2 },
]);
const COUNTER = str('counter');

R.run(t => {
  // the meeting: four questions, four no's
  shotSpan($('meet'), t, B.hook.s, B.n4.e);
  const hk = document.querySelector('#meet .hook');
  fadeIn(hk, t, B.hook.s + .1, .35, 20); if (t > B.q1.s) hk.style.opacity = 1 - p(t, B.q1.s, .25);
  QA.forEach(([id, who]) => {
    const b = B[id];
    $('w_' + id).style.opacity = t >= b.s && t < b.e ? 1 : 0;
    words($('t_' + id), t, b);
    talk($(HEAD[who]), t, b);
  });
  const nays = QA.filter(([id]) => id[0] === 'n').filter(([id]) => t >= B[id].vs).length;
  $('noBig').textContent = (R.LANG === 'he' ? 'לא. ' : 'No. ').repeat(nays).trim();
  $('noBig').style.opacity = nays ? 1 : 0;
  ['pa', 'pb', 'pc'].forEach((h, i) => { $(h).firstElementChild.textContent = nays >= 4 ? '😤' : nays >= 2 + (i % 2) ? '😒' : '🙂'; });

  // "then they moved to a rikma"
  const bt = B.then; shot($('sThen'), t, bt);
  popIn(document.querySelector('#sThen .card-cap'), t, bt.s + .05, .4);

  // his phone: a proposal, and no "no" anywhere
  const bw = B.where, bv = B.vo, by = B.type;
  shotSpan($('sPhone'), t, bw.s, by.e);
  fadeIn($('ph'), t, bw.s, .4, 80);
  const shake = t > bw.vs && t < bw.ve ? Math.sin(t * 30) * 6 : 0;
  const turn = Math.sin(Math.PI * p(t, bw.vs + .4, 1.2)) * 12;
  $('ph').style.transform = `rotate(${turn + shake}deg)`;
  talk($('face'), t, bw);
  $('ff').textContent = t < bw.vs ? '😑' : t < bv.s ? '🤨' : t < by.s ? '😩' : '😮‍💨';
  $('sw').style.opacity = t >= bw.s && t < bw.e ? 1 : 0; words($('tw'), t, bw);
  // the narrator names the three doors in order: approve, talk, propose another version
  words($('vo'), t, bv, 14); $('vo').style.opacity = t > bv.vs - .1 && t < bv.e ? 1 : 0;
  const sp = bv.ve - bv.vs;
  [['bOk', .38], ['bChat', .55], ['bNego', .78]].forEach(([id, f]) => $(id).classList.toggle('lit', t > bv.vs + sp * f && t < bv.vs + sp * f + .6));
  $('bNego').classList.toggle('lit', $('bNego').classList.contains('lit') || (t > by.s && t < by.s + .4));
  // one finger, one sentence
  fadeIn($('typer'), t, by.s + .3, .3, 20);
  const n = Math.round(COUNTER.length * p(t, by.s + .5, by.d - .9));
  $('typed').textContent = COUNTER.slice(0, n);
  $('finger').style.opacity = t > by.s + .3 && t < by.e - .2 ? 1 : 0;
  $('finger').style.left = '470px';
  $('finger').style.top = (1500 + (Math.floor(t * 7) % 2) * 30) + 'px';
  $('v2').style.opacity = t > by.e - .5 ? 1 : 0;

  // three phones, three yeses
  const bs = B.yes; shot($('sYes'), t, bs);
  [0, 1, 2].forEach(i => {
    const el = $('phn' + i), ring = t < bs.s + .5 + i * .35;
    el.style.transform = ring ? `rotate(${Math.sin(t * 60) * 10}deg)` : 'none';
    popIn(el.querySelector('b'), t, bs.s + .5 + i * .35, .3);
  });
  popIn($('yesTag'), t, bs.s + 1.6, .4);
  $('clap').style.transform = `scale(${1 + .08 * Math.abs(Math.sin(t * 10))})`;

  // he eats; something happened
  const bh = B.huh; shot($('sPizza'), t, bh);
  talk($('pz'), t, bh);
  $('pzf').textContent = t < bh.vs ? '😋' : '🤔';
  $('slice').style.transform = `rotate(${-20 + Math.sin(t * 3) * 6}deg)`;
  words($('sh'), t, bh);

  const be = B.end; shot($('sEnd'), t, be, .25);
  R.endCard(t, be, ['l1', 'l2', 'mark', 'cta']);
});
