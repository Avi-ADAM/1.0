// C6 "לאבא שלי יש הכול" — four ties' worth of politeness, then a gift no shop sells.
const R = Reel, { $, p, eo, back, fadeIn, popIn, words, shot, shotSpan, talk, str } = R;
const GIFTS = [['👔', 'g1'], ['🧦', 'g2'], ['👔', 'g3'], ['🗄️', 'g4']];
const NOTES = Array.from({ length: 8 }, (_, i) => ({ x: 180 + (i * 233) % 720, d: 1.6 + (i % 3) * .4, c: ['🎵', '🎶'][i % 2] }));

R.mount(`
  <div class="shot home" id="sHook">
    <div id="couch"></div>
    <div class="kid" id="k1"><span class="emo">🧔</span><span class="bag emo">🛍️</span></div>
    <div class="kid" id="k2"><span class="emo">👩</span><span class="bag emo">🛍️</span></div>
    <div class="kid" id="k3"><span class="emo">👧</span><span class="bag emo">🛍️</span></div>
    <div class="hook" data-t="hook"></div>
  </div>
  <div class="shot home" id="sGifts">
    <div id="dad"><span class="emo" id="df">🙂</span></div>
    <div id="gift" class="emo">🎁</div>
    <div id="gname"></div>
    <div id="pile" class="emo"></div>
    <div class="sub" id="sth" style="opacity:0"><span class="spk" data-t="dad"></span><span id="tth" data-line="thanks"></span></div>
  </div>
  <div class="shot home" id="sSis">
    <div id="memory" class="emo">🎸🪖</div>
    <div id="sis"><span class="emo">🤔</span></div>
    <div id="sisPh" class="emo">📱</div>
    <div class="sub"><span class="spk" data-t="sis"></span><span id="tsis" data-line="sis"></span></div>
  </div>
  <div class="shot" id="sApp">
    <div class="mfy" id="card">
      <div class="mhead"><i></i><span data-t="label"></span></div>
      <div class="txt"><span id="typed"></span><span class="caret" id="caret"></span></div>
      <div class="tags"><span class="tag" data-t="tag1"></span><span class="tag" data-t="tag2"></span><span class="tag" data-t="tag3"></span></div>
    </div>
    <div class="vo" id="vo" data-line="vo"></div>
  </div>
  <div class="shot" id="sStage">
    <div id="spot"></div>
    <div id="stageFloor"></div>
    ${NOTES.map((n, i) => `<span class="mnote emo" id="nt${i}" style="left:${n.x}px">${n.c}</span>`).join('')}
    <div id="dad2"><span class="emo" id="d2f">😁</span></div>
    <div id="mic" class="emo">🎤</div>
    <div id="guitar" class="emo">🎸</div>
    <div id="crowd"><div style="background:#93c5fd"><span class="emo">😂</span></div><div style="background:#a7f3d0"><span class="emo">😭</span></div><div style="background:#fbcfe8"><span class="emo">🥹</span></div></div>
    <div class="sub" id="sties" style="opacity:0"><span class="spk" data-t="dad"></span><span id="tties" data-line="ties"></span></div>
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
  { id: 'gifts', min: 4.0 },
  { id: 'thanks', line: 'thanks', min: 1.4, pad: .6, lead: .3 },
  { id: 'sis', line: 'sis', min: 2.6, pad: .5, lead: .3 },
  { id: 'type', min: 3.2 },
  { id: 'vo', line: 'vo', min: 2.8, pad: .5, lead: .1 },
  { id: 'stage', min: 2.6 },
  { id: 'ties', line: 'ties', min: 2.0, pad: 1.0, lead: .1 },
  { id: 'end', line: 'end', min: 5.2, pad: 1.8, lead: .2 },
]);
const TEXT = str('text');

R.run(t => {
  // three siblings, three bags
  const bh = B.hook; shot($('sHook'), t, bh);
  fadeIn(document.querySelector('#sHook .hook'), t, bh.s + .1, .35, 20);
  ['k1', 'k2', 'k3'].forEach((k, i) => popIn($(k), t, bh.s + .4 + i * .25, .4));

  // dad opens: a tie, socks, another tie, a tie organizer
  const bg = B.gifts, bt = B.thanks;
  shotSpan($('sGifts'), t, bg.s, bt.e);
  const slot = bg.d / 4, gi = Math.max(0, Math.min(3, Math.floor((t - bg.s) / slot)));
  const local = (t - bg.s) - gi * slot;
  if (t < bt.s) {
    const open = local > slot * .35;
    $('gift').textContent = open ? GIFTS[gi][0] : '🎁';
    $('gift').style.transform = open ? `scale(${back(p(local, slot * .35, .3)) || .4})` : `rotate(${Math.sin(t * 20) * 6}deg)`;
    $('gname').textContent = open ? str(GIFTS[gi][1]) : '';
    $('pile').textContent = GIFTS.slice(0, gi).map(g => g[0]).join('');
    $('df').textContent = ['🙂', '😐', '🫤', '😶'][gi];
  } else {
    $('gift').textContent = GIFTS[3][0]; $('gname').textContent = str('g4');
    $('pile').textContent = GIFTS.slice(0, 3).map(g => g[0]).join('');
    $('df').textContent = '🙂';                        // the polite smile
  }
  talk($('dad'), t, bt);
  $('sth').style.opacity = t >= bt.s ? 1 : 0; words($('tth'), t, bt);

  // the youngest remembers something
  const bs = B.sis; shot($('sSis'), t, bs);
  talk($('sis'), t, bs);
  popIn($('memory'), t, bs.vs + (bs.ve - bs.vs) * .5, .45, 'rotate(-6deg)');
  words($('tsis'), t, bs);

  // the request, in her words
  const by = B.type, bv = B.vo;
  shotSpan($('sApp'), t, by.s, bv.e);
  fadeIn($('card'), t, by.s + .1, .45, 60);
  const n = Math.round(TEXT.length * p(t, by.s + .4, by.d - .4));
  $('typed').textContent = TEXT.slice(0, n);
  $('caret').style.opacity = n < TEXT.length ? (Math.floor(t * 3) % 2 ? .3 : 1) : 0;
  words($('vo'), t, bv, 14); $('vo').style.opacity = t > bv.vs - .1 ? 1 : 0;
  document.querySelectorAll('#card .tag').forEach((g, i) => popIn(g, t, bv.s + .1 + i * .3, .4));

  // dad on stage, confidently off-key
  const bst = B.stage, bti = B.ties;
  shotSpan($('sStage'), t, bst.s, bti.e);
  $('dad2').style.transform = `rotate(${Math.sin(t * 5) * 7}deg) translateY(${Math.abs(Math.sin(t * 5)) * -16}px)`;
  $('guitar').style.transform = `rotate(${-25 + Math.sin(t * 10) * 5}deg)`;
  NOTES.forEach((nt, i) => {
    const k = ((t - bst.s) / nt.d + i * .37) % 1;
    const el = $('nt' + i);
    el.style.top = (900 - k * 700) + 'px';
    el.style.opacity = t > bst.s ? Math.sin(Math.PI * k) : 0;
    el.style.transform = `translateX(${Math.sin(k * 9 + i) * 40}px) rotate(${Math.sin(k * 7) * 30}deg)`;
  });
  document.querySelectorAll('#crowd div').forEach((c, i) => c.style.transform = `translateY(${Math.abs(Math.sin(t * 7 + i)) * -18}px)`);
  if (t >= bti.s) talk($('dad2'), t, bti);
  $('d2f').textContent = t >= bti.vs ? '😄' : '😁';
  $('sties').style.opacity = t >= bti.s ? 1 : 0; words($('tties'), t, bti);

  const be = B.end; shot($('sEnd'), t, be, .25);
  R.endCard(t, be, ['l1', 'l2', 'mark', 'cta', 'note']);
});
