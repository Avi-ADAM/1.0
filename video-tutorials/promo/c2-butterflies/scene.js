// C2 "רק פרפרים" — a sea cake nobody sells, three friendly no's, and the real /made-for-you card.
const R = Reel, { $, p, eo, back, fadeIn, popIn, words, shot, shotSpan, talk, str } = R;
const CALLS = [
  { id: 'b1', baker: '👨‍🍳', boxes: '🦋🎂🦋' },
  { id: 'b2', baker: '👩‍🍳', boxes: '💒🎂🎂🎂' },
  { id: 'b3', baker: '🧑‍🍳', boxes: '📅❓' },
];
const CONF = Array.from({ length: 46 }, (_, i) => ({ x: (i * 197) % 1080, d: 2 + (i % 7) * .4, r: (i * 53) % 360, c: ['#fbbf24', '#ff0092', '#34d399', '#60a5fa', '#fff'][i % 5] }));

R.mount(`
  <div class="shot" id="sHook">
    <div id="waves"></div>
    <div class="kid" id="kid1"><span class="emo">🧐</span></div>
    <div id="draw"><div class="c emo">🎂</div><div class="o emo">🐙</div><div class="w emo">🌊🌊🌊</div></div>
    <div class="hook" data-t="hook"></div>
  </div>
  ${CALLS.map((c, i) => `
  <div class="shot call" id="s${c.id}">
    <div class="mom"><span class="emo" id="mf${i}">🙂</span><span class="ph emo">📱</span></div>
    <div class="wire"></div>
    <div class="baker" id="bk${i}"><span class="emo">${c.baker}</span></div>
    <div class="boxes emo">${c.boxes}</div>
    <div class="sub"><span class="spk">📞 <span data-t="shop1"></span></span><span id="t${c.id}" data-line="${c.id}"></span></div>
  </div>`).join('')}
  <div class="shot" id="sDiy">
    <div id="cake" class="emo">🎂</div>
    <div id="brocc" class="emo">🥦</div>
    <div id="brush" class="emo">🖌️</div>
    <div id="q2">🐙 ?</div>
  </div>
  <div class="shot" id="sApp">
    <div id="orTag" data-t="or"></div>
    <div class="mfy" id="card">
      <div class="mhead"><i></i><span data-t="label"></span></div>
      <div class="txt"><span id="typed"></span><span class="caret" id="caret"></span></div>
      <div class="tags"><span class="tag" data-t="tag1"></span><span class="tag" data-t="tag2"></span><span class="tag" data-t="tag3"></span></div>
      <div class="found"><span class="av"><i></i><i></i><i></i></span><span data-t="found"></span></div>
      <div class="seal" data-t="approved"></div>
    </div>
    <div class="vo" id="vo" data-line="vo"></div>
  </div>
  <div class="shot" id="sParty">
    <div id="conf">${CONF.map(c => `<i style="left:${c.x}px;background:${c.c}"></i>`).join('')}</div>
    <div id="cake2" class="emo">🎂</div>
    <div id="octo" class="emo">🐙</div>
    <div class="kid" id="kid2"><span class="emo" id="kf">🧐</span></div>
    <div id="mono" class="emo">🔎</div>
    <div class="sub" id="skid" data-line="kid"></div>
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
  { id: 'hook', min: 3.2 },
  { id: 'b1', line: 'b1', min: 2.2, pad: .45 },
  { id: 'b2', line: 'b2', min: 2.2, pad: .45 },
  { id: 'b3', line: 'b3', min: 2.4, pad: .55 },
  { id: 'diy', min: 3.0 },
  { id: 'type', min: 2.6 },
  { id: 'app', line: 'vo', min: 4.2, pad: .4, lead: .1 },
  { id: 'seal', min: 1.8 },
  { id: 'kid', line: 'kid', min: 3.2, pad: 1.0, lead: 1.0 },
  { id: 'end', line: 'end', min: 5.4, pad: 1.8, lead: .2 },
]);
const TEXT = str('text');

R.run(t => {
  // hook: the serious client and her drawing
  const bh = B.hook; shot($('sHook'), t, bh);
  fadeIn(document.querySelector('#sHook .hook'), t, bh.s + .1, .35, 20);
  popIn($('kid1'), t, bh.s + .3, .45);
  popIn($('draw'), t, bh.s + .8, .45, 'rotate(6deg)');
  $('waves').style.backgroundPosition = `${Math.sin(t) * 40}px 0`;

  // three calls, three friendly no's
  CALLS.forEach((c, i) => {
    const b = B[c.id]; shot($('s' + c.id), t, b);
    talk($('bk' + i), t, b);
    words($('t' + c.id), t, b);
    $('mf' + i).textContent = t > b.ve ? ['😕', '😟', '😩'][i] : '🙂';
  });

  // she paints the octopus herself; it comes out a broccoli
  const bd = B.diy; shot($('sDiy'), t, bd);
  const stroke = p(t, bd.s + .2, 1.4);
  $('brush').style.transform = `translate(${-140 + Math.sin(stroke * Math.PI * 4) * 120}px, ${Math.cos(stroke * Math.PI * 4) * 40}px) rotate(${-20 + stroke * 30}deg)`;
  $('brush').style.opacity = stroke < 1 ? 1 : 0;
  $('brocc').style.opacity = eo(p(t, bd.s + .6, 1.0));
  popIn($('q2'), t, bd.s + 1.9, .4);

  // or: the real /made-for-you card, written like a message to a friend
  const bt = B.type, ba = B.app, bs = B.seal;
  shotSpan($('sApp'), t, bt.s, bs.e);
  popIn($('orTag'), t, bt.s + .05, .35);
  fadeIn($('card'), t, bt.s + .2, .45, 60);
  const n = Math.round(TEXT.length * p(t, bt.s + .55, bt.e - bt.s - .5));
  $('typed').textContent = TEXT.slice(0, n);
  $('caret').style.opacity = n < TEXT.length && Math.floor(t * 3) % 2 === 0 ? 1 : n < TEXT.length ? .3 : 0;
  words($('vo'), t, ba, 14); $('vo').style.opacity = t > ba.vs - .1 && t < ba.e ? 1 : 0;
  const span = ba.ve - ba.vs;
  document.querySelectorAll('#card .tag').forEach((g, i) => popIn(g, t, ba.vs + span * (.3 + i * .12), .4));
  fadeIn(document.querySelector('#card .found'), t, ba.vs + span * .78, .45, 16);
  popIn(document.querySelector('#card .seal'), t, bs.s + .1, .45, 'rotate(4deg)');

  // the party: an octopus cake, and one strict critic
  const bk = B.kid; shot($('sParty'), t, bk);
  document.querySelectorAll('#conf i').forEach((el, i) => {
    const c = CONF[i], y = ((t - bk.s) / c.d * 1920 + i * 137) % 2100 - 120;
    el.style.transform = `translateY(${y}px) rotate(${c.r + t * 200}deg)`;
  });
  popIn($('cake2'), t, bk.s, .45);
  $('octo').style.transform = `rotate(${Math.sin(t * 2) * 8}deg)`;
  const lean = eo(p(t, bk.s + .3, .6));
  $('mono').style.transform = `translate(${-60 * lean}px, ${-80 * lean}px) rotate(${-20 * lean}deg)`;
  talk($('kid2'), t, bk);
  words($('skid'), t, bk);

  // end card: the page's own promise
  const be = B.end; shot($('sEnd'), t, be, .25);
  R.endCard(t, be, ['l1', 'l2', 'mark', 'cta', 'note']);
});
