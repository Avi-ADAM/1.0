// C5 "האותיות הקטנות" — a contract that shrinks to "and your cat", then a proposal in normal-size type.
const R = Reel, { $, p, eo, back, fadeIn, popIn, words, shot, shotSpan, talk, str } = R;
const SIZES = [44, 32, 22, 14, 8, 4.2];

R.mount(`
  <div class="shot desk" id="sRead">
    <div id="doc"><h4 data-t="c1"></h4>
      ${['c2', 'c3', 'c4', 'c5', 'c6'].map((k, i) => `<p style="font-size:${SIZES[i]}px" data-t="${k}"></p>`).join('')}
      <p class="tiny" style="font-size:${SIZES[5]}px" data-t="c7"></p></div>
    <div id="loupe" class="emo">🔍</div>
    <div class="she" id="she1"><span class="emo" id="sf">🧐</span></div>
    <div id="cat" class="emo">🐈</div>
    <div class="hook" data-t="hook"></div>
    <div class="sub" id="sc" style="top:1700px;opacity:0" ><span id="tc" data-line="cat"></span></div>
  </div>
  <div class="shot desk" id="sTools">
    <div id="tools" class="emo">🔍</div>
    <div class="she"><span class="emo">😤</span></div>
  </div>
  <div class="shot" id="sApp">
    <div id="inC" data-t="inC"></div>
    <div class="prop" id="card">
      <h3 data-t="title"></h3><div class="from" data-t="from"></div>
      <div class="row"><span data-t="r1"></span><b data-t="v1"></b></div>
      <div class="row"><span data-t="r2"></span><b data-t="v2"></b></div>
      <div class="row"><span data-t="r3"></span><b data-t="v3"></b></div>
      <div class="row tot"><span data-t="tot"></span><b data-t="p"></b></div>
      <div class="btn" id="btn" data-t="approve"></div>
    </div>
    <div id="cursor" class="emo">👆</div>
    <div class="vo" id="vo" data-line="vo"></div>
  </div>
  <div class="shot desk" id="sOrange">
    <div class="she"><span class="emo">😌</span></div>
    <div id="orange" class="emo">🍊</div>
    <div id="loupe2" class="emo">🔍</div>
    <div id="peel" class="emo">🟠</div>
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
  { id: 'hook', min: 2.6 },
  { id: 'zoom', min: 3.0 },
  { id: 'cat', line: 'cat', min: 2.0, pad: .6 },
  { id: 'tools', min: 2.6 },
  { id: 'inC', min: 1.3 },
  { id: 'app', line: 'vo', min: 5.0, pad: .3, lead: .2 },
  { id: 'yes', min: 1.8 },
  { id: 'orange', min: 2.6 },
  { id: 'end', line: 'end', min: 5.2, pad: 1.8, lead: .2 },
]);

R.run(t => {
  // the contract, and a zoom into the small print
  const bh = B.hook, bz = B.zoom, bc = B.cat;
  shotSpan($('sRead'), t, bh.s, bc.e);
  const hk = document.querySelector('#sRead .hook');
  fadeIn(hk, t, bh.s + .1, .35, 20); if (t > bz.s) hk.style.opacity = 1 - p(t, bz.s, .3);
  fadeIn($('doc'), t, bh.s, .4, 40);
  // zoom onto the tiny line itself (its position depends on the language's wrapping)
  const tiny = document.querySelector('#doc .tiny');
  const tw = tiny.firstChild && tiny.firstChild.nodeType === 3 ? (() => { const r = document.createRange(); r.selectNodeContents(tiny); return r.getBoundingClientRect().width; })() : 40;
  const ox = R.LANG === 'he' ? tiny.offsetLeft + tiny.offsetWidth - tw / 2 : tiny.offsetLeft + tw / 2;
  const oy = tiny.offsetTop + tiny.offsetHeight / 2, doc = $('doc');
  doc.style.transformOrigin = `${ox}px ${oy}px`;
  const z = eio(p(t, bz.s, bz.d - .2));
  // the line stays put under the scale; slide it to the middle of the frame as we go in
  const tx = (540 - (doc.offsetLeft + ox)) * z, ty = (900 - (doc.offsetTop + oy)) * z;
  doc.style.transform = `translate(${tx}px, ${ty}px) scale(${1 + 21 * z})`;
  $('loupe').style.opacity = 1 - p(t, bz.s, .3);
  $('loupe').style.transform = `translate(${Math.sin(t * 2) * 30}px, ${Math.cos(t * 1.7) * 20}px)`;
  $('she1').style.opacity = t < bz.s ? 1 : t >= bc.s ? 1 : 0;
  $('sf').textContent = t >= bc.vs ? '😱' : '🧐';
  talk($('she1'), t, bc);
  if (t >= bc.s) $('doc').style.opacity = .25;
  popIn($('cat'), t, bc.vs + .4, .4);
  $('sc').style.opacity = t >= bc.s ? 1 : 0; words($('tc'), t, bc);

  // bigger and bigger lenses
  const bt = B.tools; shot($('sTools'), t, bt);
  const k = p(t, bt.s, bt.d);
  $('tools').textContent = k < .33 ? '🔍' : k < .66 ? '🔍🔍' : '🔍🔍🔭';
  $('tools').style.transform = `scale(${1 + .15 * Math.sin(Math.PI * ((k * 3) % 1))})`;

  // the whole proposal, in normal-size type
  const bi = B.inC, ba = B.app, by = B.yes;
  shotSpan($('sApp'), t, bi.s, by.e);
  popIn($('inC'), t, bi.s + .05, .4);
  fadeIn($('card'), t, bi.s + .4, .45, 60);
  words($('vo'), t, ba, 14); $('vo').style.opacity = t > ba.vs - .1 && t < ba.e ? 1 : 0;
  document.querySelectorAll('#card .row').forEach((r, i) => fadeIn(r, t, ba.vs + (ba.ve - ba.vs) * .08 + i * .35, .35, 16));
  fadeIn($('btn'), t, ba.vs + (ba.ve - ba.vs) * .5, .35, 16);
  const bb = $('btn').getBoundingClientRect(), st = $('stage').getBoundingClientRect();
  const cq = eo(p(t, by.s, .45));
  $('cursor').style.opacity = t > by.s && t < by.e - .2 ? 1 : 0;
  $('cursor').style.left = (bb.left - st.left + bb.width / 2 - 20) + 'px';
  $('cursor').style.top = (bb.top - st.top + bb.height / 2 + 160 * (1 - cq)) + 'px';
  $('btn').classList.toggle('hit', t > by.s + .45 && t < by.s + .7);
  const done = t > by.s + .6;
  $('btn').classList.toggle('done', done);
  $('btn').textContent = done ? str('done') : str('approve');

  // she puts the lens to a better use
  const bo = B.orange; shot($('sOrange'), t, bo);
  const sw = Math.sin((t - bo.s) * 8);
  $('loupe2').style.transform = `rotate(${-30 + sw * 25}deg)`;
  $('peel').style.transform = `translate(${80 * p(t, bo.s + .3, 1.6)}px, ${200 * p(t, bo.s + .3, 1.6) ** 2}px) rotate(${t * 300}deg)`;
  $('peel').style.opacity = t > bo.s + .3 ? 1 : 0;

  const be = B.end; shot($('sEnd'), t, be, .25);
  R.endCard(t, be, ['l1', 'l2', 'mark', 'cta', 'note']);
});
const eio = R.eio;
