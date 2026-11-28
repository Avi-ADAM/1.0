// Shared engine of the comic reels. A reel is a list of beats; a beat that carries a spoken line lasts
// as long as its voice (from assets/voice/<lang>/timing.js, written by _reel/voice.py), so the
// picture re-times itself whenever a line is regenerated, in either language.
//
//   index.html     <html lang="he" dir="rtl">  + lines.js + assets/voice/he/timing.js + kit.js + scene.js
//   index.en.html  <html lang="en" dir="ltr">  + lines.js + assets/voice/en/timing.js + kit.js + scene.js
//
// scene.js calls Reel.plan([...beats]) and Reel.run(render). Until a line has audio its length is
// estimated from the text, so the page can be reviewed silent.
(function () {
  const LANG = document.documentElement.lang || 'he';
  const LINES = (window.LINES && window.LINES.lines) || {};
  const TIMING = window.TIMING || {};
  const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const p = (t, s, d) => cl((t - s) / d);
  const eo = x => 1 - Math.pow(1 - x, 3);
  const eio = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  const back = x => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
  const $ = id => document.getElementById(id);

  const text = id => { const l = LINES[id]; return l ? (l[LANG] ?? l.he) : ''; };

  // beats: [{ id, line?, min = 1.2, pad = .35, gap = 0, vol = 1 }]
  // -> B[id] = { s, e, vs, ve } (beat start/end, voice start/end)
  function plan(beats) {
    const B = {}; const audio = []; let cur = 0;
    for (const b of beats) {
      const s = cur + (b.gap || 0);
      let vs = s, ve = s;
      if (b.line) {
        const tm = TIMING[b.line];
        const speech = tm ? tm.speech : Math.max(.9, text(b.line).length * (LANG === 'he' ? .072 : .062));
        vs = s + (b.lead ?? .12); ve = vs + speech;
        if (tm) audio.push({ src: `assets/voice/${LANG}/${b.line}.mp3`, in: Math.max(0, tm.lead - .04), dur: speech + .2, at: vs - .04, vol: b.vol ?? 1 });
      }
      const e = Math.max(s + (b.min ?? 1.2), ve + (b.pad ?? .35));
      B[b.id] = { s, e, vs, ve, d: e - s };
      cur = e;
    }
    window.DURATION = Math.round(cur * 100) / 100;
    window.AUDIO = (window.EXTRA_AUDIO || []).concat(audio);
    return B;
  }

  // reveal an element's words across the voice window (karaoke-style burned caption)
  function split(el) {
    if (!el || el.dataset.split) return;
    el.dataset.split = 1;
    el.innerHTML = el.textContent.split(/(\s+)/).filter(Boolean)
      .map(s => /^\s+$/.test(s) ? s : `<span class="w">${s}</span>`).join('');
  }
  function words(el, t, b, dy = 26) {
    split(el);
    const ws = el.querySelectorAll('.w'); const n = ws.length || 1;
    const span = Math.max(.3, (b.ve - b.vs) * .82);
    ws.forEach((w, i) => {
      const q = eo(p(t, b.vs + span * i / n, .22));
      w.style.opacity = q; w.style.transform = `translateY(${(1 - q) * dy}px)`;
    });
  }
  const fadeIn = (el, t, s, d = .4, dy = 30) => { const q = eo(p(t, s, d)); el.style.opacity = q; el.style.transform = `translateY(${(1 - q) * dy}px)`; return q; };
  const popIn = (el, t, s, d = .45, base = '') => { const q = p(t, s, d); el.style.opacity = Math.min(1, q * 3); el.style.transform = `${base} scale(${q === 0 ? .4 : back(q)})`; return q; };
  // shot visibility: hard cut by default (reels cut), soft with f > 0
  const shot = (el, t, b, f = 0) => { el.style.opacity = f ? Math.min(eo(p(t, b.s, f)), 1 - p(t, b.e - f, f)) : (t >= b.s && t < b.e ? 1 : 0); };
  const shotSpan = (el, t, s, e, f = 0) => { el.style.opacity = f ? Math.min(eo(p(t, s, f)), 1 - p(t, e - f, f)) : (t >= s && t < e ? 1 : 0); };
  // a face that "talks" while its line plays
  const talk = (el, t, b, base = '') => {
    const on = t > b.vs && t < b.ve;
    const k = on ? Math.abs(Math.sin((t - b.vs) * 17)) : 0;
    el.style.transform = `${base} scale(${1 + .035 * k}, ${1 - .05 * k}) rotate(${on ? Math.sin(t * 6) * 2 : 0}deg)`;
  };
  // the closing logo heartbeat
  function endCard(t, b, ids) {
    const [l1, l2, mark, cta, note] = ids.map($);
    if (l1) words(l1, t, { vs: b.s + .1, ve: b.s + .9 });
    if (l2) fadeIn(l2, t, b.s + .7, .45, 40);
    const mq = p(t, b.s + 1.4, .45);
    mark.style.opacity = mq; mark.style.transform = `scale(${mq === 0 ? .5 : back(mq)})`;
    const h = mark.querySelector('.h');
    if (h) h.style.transform = `scale(${t > b.s + 1.9 ? 1 + .12 * Math.max(0, Math.sin((t - b.s - 1.9) * Math.PI * 1.6)) ** 6 : 1})`;
    const cq = fadeIn(cta, t, b.s + 2.1, .4);
    if (cq >= 1) cta.style.transform = `scale(${1 + .035 * Math.sin((t - b.s - 2.5) * 6)})`;
    if (note) fadeIn(note, t, b.s + 2.5, .4, 14);
  }

  function run(render) {
    window.seek = render;
    const qs = new URLSearchParams(location.search);
    if (qs.has('render')) return;
    document.fonts.ready.then(() => {
      if (qs.has('t')) return render(+qs.get('t'));
      const t0 = performance.now();
      const loop = () => { render(((performance.now() - t0) / 1000) % window.DURATION); requestAnimationFrame(loop); };
      loop();
    });
  }

  // build the stage from scene markup, then fill every [data-line] with its line and every [data-t]
  // with its STR string in the page's language
  function mount(html) {
    $('stage').innerHTML = html;
    document.querySelectorAll('[data-line]').forEach(el => { el.textContent = text(el.dataset.line); });
    document.querySelectorAll('[data-t]').forEach(el => { const v = (window.STR || {})[el.dataset.t]; if (v != null) el.innerHTML = v[LANG] ?? v.he; });
  }
  const str = k => { const v = (window.STR || {})[k]; return v ? (v[LANG] ?? v.he) : ''; };
  const MARK = LANG === 'he' ? '1<span class="h">lev</span>1' : '1<span class="h">💗</span>1';

  window.Reel = { LANG, MARK, cl, p, eo, eio, back, $, text, str, mount, plan, split, words, fadeIn, popIn, shot, shotSpan, talk, endCard, run };
})();
