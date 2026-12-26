// What the golden-meetings reels share on top of kit.js: the real site's screens on a phone, with a
// camera, taps and rings placed by the boxes shoot.mjs measured (assets/screen/<lang>/screens.js).
(function () {
  const R = window.Reel, { $, p, eo, eio, back, LANG } = R, S = window.SCREENS || {};
  const box = (shot, key) => (S[shot] || {})[key];

  // markup of a phone: w = the screen's width in the video, h = its height, top = its place
  const phone = (id, shots, { w = 800, h = 1200, top = 330, left = 50, bar = true } = {}) => {
    const css = S[shots[0]].size[0], k = w / css;
    return `<div class="gphone" id="${id}" data-k="${k}" data-w="${w}" data-h="${h - (bar ? 74 : 0)}" style="width:${w + 28}px;height:${h + 28}px;margin-left:${-(w + 28) / 2}px;top:${top}px;left:${left}%">
      ${bar ? '<div class="gbar"><span class="gclock"></span><span class="sig">▂▄▆ 🔋</span></div>' : ''}<div class="gview"${bar ? '' : ' style="top:0"'}><div class="gworld">
      ${shots.map(s => `<img data-shot="${s}" src="assets/screen/${LANG}/${s}.jpg" style="width:${S[s].size[0] * k}px">`).join('')}<i class="gring"></i><i class="gtap"></i></div></div></div>`;
  };

  // cues: [{ at, shot, cam: [x, y, zoom] | [shot, key, zoom], clock }], in order; the camera glides between cues
  function play(id, t, cues, { taps = [], rings = [] } = {}) {
    const el = $(id), k = +el.dataset.k, w = +el.dataset.w, h = +el.dataset.h, world = el.querySelector('.gworld');
    let i = 0; while (i + 1 < cues.length && t >= cues[i + 1].at) i++;
    const cur = cues[i], prev = cues[Math.max(0, i - 1)];
    const cam = c => { const m = c.cam || [0, 0, 1]; if (typeof m[0] === 'string') { const b = box(m[0], m[1]); return [b[0] + b[2] / 2, b[1] + b[3] / 2, m[2] || 1]; } return m[2] ? m : [m[0], m[1], 1]; };
    const place = c => { const [cx, cy, z] = cam(c), [sw, sh] = S[c.shot].size, W = sw * k * z, H = sh * k * z;
      return [Math.min(0, Math.max(w - W, w / 2 - cx * k * z)), Math.min(0, Math.max(h - H, h / 2 - cy * k * z)), z]; };
    const a = place(prev), b = place(cur), q = i ? eio(p(t, cur.at, cur.glide || .5)) : 1, m = a.map((v, j) => v + (b[j] - v) * q);
    world.style.transform = `translate(${m[0]}px, ${m[1]}px) scale(${m[2]})`;
    const f = i ? eo(p(t, cur.at, .2)) : 1;
    el.querySelectorAll('img[data-shot]').forEach(g => { const n = g.dataset.shot; g.style.zIndex = n === cur.shot ? 2 : 1; g.style.opacity = n === cur.shot ? f : n === prev.shot ? 1 : 0; });
    const clock = el.querySelector('.gclock'); if (clock) clock.textContent = cur.clock || '';
    const tap = el.querySelector('.gtap'), now = taps.find(x => t >= x.at - .35 && t < x.at + .4);
    // (a tap ends with the screen it was on, unless the camera stayed where it was)
    if (now && (cur.shot === now.on[0] || (cur.cam && prev.cam && cur.cam[1] === prev.cam[1]))) { const o = box(now.on[0], now.on[1]), on = t >= now.at, r = on ? p(t, now.at, .4) : 0;
      tap.style.left = (o[0] + o[2] / 2) * k + 'px'; tap.style.top = (o[1] + o[3] / 2) * k + 'px'; tap.style.opacity = on ? 1 - r : p(t, now.at - .35, .2); tap.style.transform = `scale(${(on ? .8 + r * .9 : 1.25 - .45 * p(t, now.at - .35, .35)) / m[2]})`; } else tap.style.opacity = 0;
    const ring = el.querySelector('.gring'), rg = rings.find(x => t >= x.s && t < x.e);
    if (rg) { const o = box(rg.on[0], rg.on[1]), d = 6; Object.assign(ring.style, { left: o[0] * k - d - 6 + 'px', top: o[1] * k - d - 6 + 'px', width: o[2] * k + 2 * d + 12 + 'px', height: o[3] * k + 2 * d + 12 + 'px', opacity: Math.min(p(t, rg.s, .2), 1 - p(t, rg.e - .2, .2)) * (.75 + .25 * Math.sin(t * 9)) }); } else ring.style.opacity = 0;
    return cur;
  }

  // a sound effect; call after Reel.plan
  const sfx = (name, at, vol = .5, dur = 1.6, more = {}) => window.AUDIO.push({ src: `../_reel/gm/sfx/${name}.mp3`, in: 0, dur, at: Math.max(0, at), vol, ...more });

  const push = (id, style = '') => `<div class="push" id="${id}" style="${style}"><img src="../_reel/gm/img/logo.png"><div><b data-t="push"></b><span data-t="pushb"></span></div></div>`;
  const drop = (el, t, s) => { const q = p(t, s, .5); el.style.opacity = Math.min(1, q * 4); el.style.transform = `translateY(${(1 - (q ? back(q) : 0)) * -160}px)`; };

  const endHtml = () => `<div class="shot center end" id="sEnd"><div class="l1" id="l1" data-t="l1"></div><div class="l2" id="l2" data-t="l2"></div>
    <div class="mark" id="mark"><img src="../_reel/gm/img/logo.png"></div><div class="cta" id="cta" data-t="cta"></div><div class="note" id="note" data-t="note"></div></div>`;
  const end = (t, b) => { R.shot($('sEnd'), t, b, .25); R.endCard(t, b, ['l1', 'l2', 'mark', 'cta', 'note']); const q = p(t, b.s + 1.9, .1); if (q) $('mark').style.transform = `scale(${1 + .06 * Math.max(0, Math.sin((t - b.s - 1.9) * Math.PI * 1.6)) ** 6})`; };

  // narration caption, revealed word by word
  const vo = (el, t, b) => { R.words(el, t, b, 14); el.style.opacity = t > b.vs - .1 ? 1 : 0; };
  // a moment inside a spoken line, by its share of the voice (0..1)
  const at = (b, q) => b.vs + (b.ve - b.vs) * q;
  const head = (id, ring, face, extra = '') => `<div class="head ${ring}" id="${id}"><span class="face emo">${face}</span>${extra}</div>`;
  const face = (id, f) => { const e = $(id).querySelector('.face'); if (e.textContent !== f) e.textContent = f; };

  window.GM = { S, box, phone, play, sfx, push, drop, endHtml, end, vo, at, head, face };
})();
