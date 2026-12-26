/* This Source Code Form is subject to the terms of the Mozilla Public License, v. 2.0. If a copy of the MPL was not
 * distributed with this file, You can obtain one at https://mozilla.org/MPL/2.0/. TangentDeck. Copyright 2026 Matthew Badger */
(() => {
  const $ = (s, r = document) => r.querySelector(s), all = (s, r = document) => [...r.querySelectorAll(s)];
  const still = matchMedia('(prefers-reduced-motion: reduce)'), clamp = (x) => Math.max(0, Math.min(1, x));

  // ---------- the hill and its tangent. The same formula drew the hill on the card
  const W = 183, H = 112, hill = (x) => (-0.72 + 0.86 * Math.exp(-((x - 0.12) ** 2) / 0.24) + 0.44 / (1 + Math.exp(-6 * (x - 0.42)))) * 0.86 - 0.10;
  const line = $('#tan'), dot = $('#dot'), front = $('#front');
  function touch(x) {
    const e = 1e-3, slope = -(hill(x + e) - hill(x - e)) / (2 * e) * H / W, a = Math.atan(slope), px = x * W, py = -hill(x) * H, off = 5;
    line.setAttribute('transform', `translate(${px + off * Math.sin(a)} ${py - off * Math.cos(a)}) rotate(${a * 180 / Math.PI})`);
    dot.setAttribute('cx', px); dot.setAttribute('cy', py);
  }
  let at = 0.05, held = false; touch(at);
  front.addEventListener('pointermove', (ev) => {
    const m = $('#touch').getScreenCTM(); if (!m) return;
    const p = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(m.inverse());
    held = true; at = Math.max(-0.93, Math.min(0.93, p.x / W)); touch(at);
  });
  if (!still.matches) { // the line walks up the hill once, and stops where the logo has it
    const t0 = performance.now(), go = (t) => { if (held) return; const u = clamp((t - t0 - 400) / 2200), s = u * u * (3 - 2 * u); touch(-0.9 + 0.95 * s); if (u < 1) requestAnimationFrame(go); };
    requestAnimationFrame(go);
  }

  // ---------- a slide you can use
  const frame = $('#live'), say = $('#live-say'), picks = all('.picks button');
  picks.forEach((b) => b.addEventListener('click', () => {
    picks.forEach((o) => o.setAttribute('aria-pressed', o === b)); say.textContent = b.dataset.say; frame.src = b.dataset.src;
  }));

  // ---------- a slide you can write. play.html shows the source it is sent
  const ta = $('#source'), pre = ta.previousElementSibling, result = $('#result'), warn = $('#warn'), start = ta.value, figure = $('#figure');
  const paint = () => { // commands and formulas in color, behind the letters being typed
    pre.innerHTML = ta.value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/(%.*)|(\\\[[\s\S]*?\\\]|\$[^$\n]*\$)|(\\(?:begin|end)\{[^}\n]*\}|\\[a-zA-Z]+)|\\[^a-zA-Z]/g,
      (m, note, math, word) => note ? `<s>${m}</s>` : math ? `<u>${m}</u>` : word ? `<i>${m}</i>` : m) + '\n';
    pre.scrollLeft = ta.scrollLeft; pre.scrollTop = ta.scrollTop;
  };
  const lineAt = () => ta.value.slice(0, ta.selectionStart).split('\n').length - 1;
  let row = 99, timer = 0;                           // it opens on the last slide
  const send = () => { row = lineAt(); result.contentWindow.postMessage({ source: ta.value, line: row }, '*'); };
  const soon = () => { clearTimeout(timer); timer = setTimeout(send, 200); };
  ta.addEventListener('input', () => { paint(); soon(); });
  ta.addEventListener('scroll', () => { pre.scrollLeft = ta.scrollLeft; pre.scrollTop = ta.scrollTop; });
  ta.addEventListener('keyup', () => { if (lineAt() !== row) soon(); }); ta.addEventListener('click', () => { if (lineAt() !== row) soon(); });
  $('#over').addEventListener('click', () => { ta.value = start; ta.scrollTop = ta.scrollLeft = 0; paint(); result.contentWindow.postMessage({ source: start, line: 99 }, '*'); });
  addEventListener('message', (e) => {
    if (e.source === figure.contentWindow && e.data.ready) figure.contentWindow.postMessage({ source: $('#figure-deck').textContent.trim(), line: 99 }, '*');
    if (e.source !== result.contentWindow) return;
    if (e.data.ready) result.contentWindow.postMessage({ source: ta.value, line: row }, '*');
    if (e.data.warnings) warn.textContent = e.data.warnings[0] || '';
  });
  ta.parentNode.classList.add('on'); paint();

  // ---------- blocks that cover one another, cards that are dealt, tiles that drift
  const blocks = all('.block'), deck = $('#deck'), cards = $('#cards'), li = all('li', cards), tiles = all('[data-drift]');
  let spots = [];
  function measure() {
    document.body.classList.toggle('moving', !still.matches);
    const vh = innerHeight;
    blocks.forEach((b) => b.style.setProperty('--stick', Math.min(0, vh - b.offsetHeight) + 'px'));
    const w = cards.clientWidth;
    spots = li.map((c) => ({ x: (w - c.offsetWidth) / 2 - c.offsetLeft, y: 40 - c.offsetTop }));
    draw();
  }
  function draw() {
    waiting = false;
    const vh = innerHeight, off = still.matches, wide = innerWidth > 1000;
    deck.style.setProperty('--s', off ? 0 : clamp(scrollY / vh).toFixed(4));
    const p = off ? 1 : clamp((vh * 0.92 - cards.getBoundingClientRect().top) / (vh * 0.72));
    li.forEach((c, i) => {
      const q = clamp(p * 1.7 - i * 0.055), k = 1 - q * q * (3 - 2 * q);
      c.style.transform = k > 0.001 ? `translate(${spots[i].x * k}px, ${spots[i].y * k}px) rotate(${((i * 7) % 5 - 2) * 4 * k}deg)` : '';
      c.style.zIndex = k > 0.001 ? 20 - i : '';
    });
    tiles.forEach((t) => { const r = t.parentNode.getBoundingClientRect(); t.style.setProperty('--d', off || !wide ? 0 : ((r.top + r.height / 2 - vh / 2) * t.dataset.drift).toFixed(1)); });
  }
  let waiting = false; const later = () => { if (!waiting) { waiting = true; requestAnimationFrame(draw); } };
  addEventListener('scroll', later, { passive: true }); addEventListener('resize', measure); addEventListener('load', measure); still.addEventListener('change', measure);
  if (document.fonts) document.fonts.ready.then(measure);
  measure();
})();
