// C4 "המחיר הוא המחיר" — one immovable sentence, then a counter-proposal that comes back signed.
const R = Reel, { $, p, eo, back, fadeIn, popIn, words, shot, shotSpan, talk, str } = R;
const PRO = id => `<div class="pro" id="${id}"><span class="emo pf">😐</span><span class="pencil emo">✏️</span></div>`;
const QA = [['q1', 'her'], ['a1', 'pro'], ['q2', 'her'], ['a2', 'pro'], ['q3', 'her'], ['up', 'pro']];

R.mount(`
  <div class="shot site" id="sHook">
    ${PRO('pro1')}
    <div class="hook" data-t="hook"></div>
    <div class="sub" id="s0" style="top:1280px"><span class="spk" data-t="pro"></span><span id="t0" data-line="price"></span></div>
  </div>
  <div class="shot site" id="sQ">
    ${PRO('pro2')}
    <div class="her" id="her"><span class="emo" id="hf">🙂</span></div>
    <div id="cal" class="emo">📅</div>
    <div class="sub">${QA.map(([id, who]) => `<div id="w_${id}" style="opacity:0;position:absolute;left:0;right:0"><span class="spk" data-t="${who}"></span><span id="t_${id}" data-line="${id.startsWith('a') ? 'price' : id}"></span></div>`).join('')}</div>
  </div>
  <div class="shot" id="sApp">
    <div id="inC" data-t="inC"></div>
    <div class="prop" id="card">
      <span class="ver"><span data-t="ver"></span> <span id="vn" class="mono">1</span></span>
      <h3 data-t="title"></h3><div class="from" data-t="from"></div>
      <div class="row"><span data-t="r1"></span><b>✓</b></div>
      <div class="row" id="rIsl"><span data-t="r2"></span><b>✓</b><i class="strike" id="stIsl"></i></div>
      <div class="row"><span data-t="r3"></span><b id="date"></b></div>
      <div class="row tot"><span data-t="tot"></span><b id="total"></b></div>
      <div class="btns"><span class="c" id="bC" data-t="counter"></span><span class="a" id="bA" data-t="approve"></span></div>
    </div>
    <div id="both"><span class="av emo" style="background:#f9a8d4">🙂</span><span data-t="both"></span><span class="av emo" style="background:#facc15">😐</span></div>
    <div id="cursor" class="emo">👆</div>
    <div class="vo" id="vo" data-line="vo"></div>
  </div>
  <div class="shot site" id="sHuh">
    ${PRO('pro3')}
    <div class="phone2 emo">📱</div>
    <div class="sub"><span class="spk" data-t="pro"></span><span id="th" data-line="huh"></span></div>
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
  { id: 'hook', min: 2.4 },
  { id: 'a0', line: 'price', min: 1.4, pad: .5 },
  { id: 'q1', line: 'q1', min: 1.2, pad: .2 }, { id: 'a1', line: 'price', min: 1.2, pad: .35 },
  { id: 'q2', line: 'q2', min: 1.2, pad: .2 }, { id: 'a2', line: 'price', min: 1.2, pad: .35 },
  { id: 'q3', line: 'q3', min: 1.2, pad: .3 }, { id: 'up', line: 'up', min: 1.6, pad: .7 },
  { id: 'inC', min: 1.3 },
  { id: 'app', line: 'vo', min: 6.0, pad: .3, lead: .1 },
  { id: 'sign', min: 2.2 },
  { id: 'huh', line: 'huh', min: 2.4, pad: 1.0 },
  { id: 'end', line: 'end', min: 5.2, pad: 1.8, lead: .2 },
]);

R.run(t => {
  // the line
  const bh = B.hook, b0 = B.a0; shotSpan($('sHook'), t, bh.s, b0.e);
  fadeIn(document.querySelector('#sHook .hook'), t, bh.s + .1, .35, 20);
  popIn($('pro1'), t, bh.s + .2, .45);
  talk($('pro1'), t, b0);
  $('s0').style.opacity = t >= b0.s ? 1 : 0; words($('t0'), t, b0);

  // three tries
  shotSpan($('sQ'), t, B.q1.s, B.up.e);
  QA.forEach(([id, who]) => {
    const b = B[id];
    $('w_' + id).style.opacity = t >= b.s && t < b.e ? 1 : 0;
    words($('t_' + id), t, b);
    talk(who === 'her' ? $('her') : $('pro2'), t, b);
  });
  $('hf').textContent = t < B.q2.s ? '🙂' : t < B.q3.s ? '😅' : t < B.up.s ? '🥺' : '😱';
  document.querySelector('#pro2 .pf').textContent = t >= B.up.vs ? '😬' : '😐';
  $('cal').style.opacity = t >= B.q3.s ? 1 : 0;

  // in the concierge: counter, change two terms, both sign
  const bi = B.inC, ba = B.app, bs = B.sign;
  shotSpan($('sApp'), t, bi.s, bs.e);
  popIn($('inC'), t, bi.s + .05, .4);
  fadeIn($('card'), t, bi.s + .4, .45, 60);
  words($('vo'), t, ba, 14); $('vo').style.opacity = t > ba.vs - .1 && t < ba.e ? 1 : 0;
  const sp = ba.ve - ba.vs, tC = ba.vs + sp * .18, tI = ba.vs + sp * .38, tD = ba.vs + sp * .52, tT = ba.vs + sp * .64, tV = ba.vs + sp * .74;
  // the cursor taps the counter button, then each term
  const cur = $('cursor'), r = $('card').getBoundingClientRect(), st = $('stage').getBoundingClientRect();
  const at = el => { const b = el.getBoundingClientRect(); return [b.left - st.left + b.width / 2 - 20, b.top - st.top + b.height / 2 - 10]; };
  const path = [[tC - .5, $('bC')], [tI - .3, $('rIsl')], [tD - .3, $('date')], [bs.s + .2, $('bA')]];
  let pos = null;
  for (let i = path.length - 1; i >= 0; i--) if (t >= path[i][0]) { const nx = path[i + 1]; pos = at(path[i][1]);
    if (nx && t > nx[0] - .4) { const q = eo(p(t, nx[0] - .4, .4)), b = at(nx[1]); pos = [pos[0] + (b[0] - pos[0]) * q, pos[1] + (b[1] - pos[1]) * q]; } break; }
  cur.style.opacity = pos && t < bs.s + 1.0 ? 1 : 0;
  if (pos) { cur.style.left = pos[0] + 'px'; cur.style.top = pos[1] + 'px'; }
  $('bC').classList.toggle('hit', t > tC - .1 && t < tC + .15);
  $('bA').classList.toggle('hit', t > bs.s + .55 && t < bs.s + .8);
  $('stIsl').style.width = 100 * eo(p(t, tI, .35)) + '%';
  $('rIsl').style.opacity = 1 - .5 * p(t, tI + .3, .3);
  $('date').textContent = t < tD ? str('d1') : str('d2');
  $('date').style.color = t >= tD ? '#2563eb' : '';
  $('total').textContent = t < tT ? str('p1') : str('p2');
  $('total').style.transform = `scale(${1 + .2 * Math.sin(Math.PI * p(t, tT, .4))})`;
  $('vn').textContent = t < tV ? '1' : '2';
  document.querySelector('#card .ver').style.background = t >= tV ? '#dbeafe' : '';
  popIn($('both'), t, bs.s + .7, .45);

  // the contractor, slightly lost
  const bu = B.huh; shot($('sHuh'), t, bu);
  talk($('pro3'), t, bu);
  document.querySelector('#pro3 .pf').textContent = '🤔';
  document.querySelector('#sHuh .phone2').style.transform = `rotate(${-10 + Math.sin(t * 2) * 5}deg)`;
  words($('th'), t, bu);

  const be = B.end; shot($('sEnd'), t, be, .25);
  R.endCard(t, be, ['l1', 'l2', 'mark', 'cta', 'note']);
});
