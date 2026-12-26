/* This Source Code Form is subject to the terms of the Mozilla Public License, v. 2.0. If a copy of the MPL was not
 * distributed with this file, You can obtain one at https://mozilla.org/MPL/2.0/. TangentDeck. Copyright 2026 Matthew Badger */
// play.html is a published deck with this script in place of its last one. It shows the source that the front page sends,
// and answers with the warnings. A deck can hold code, so it takes source from this site alone
(() => {
  const L = window.Lecture, stage = document.getElementById('stage');
  L.setScale(window.LECTURE_SCALE || 1);
  const first = L.parse(window.LECTURE_SOURCE);
  L.loadFonts(first.meta).then(() => document.fonts.ready).then(() => {
    const P = L.player(stage, { readonly: true });
    P.setDeck(first, 0, 0); L.thumbs(P, stage);
    if (parent === window) return;
    addEventListener('message', (e) => {
      if (e.source !== parent || (e.origin !== location.origin && location.protocol !== 'file:') || typeof e.data.source !== 'string') return;
      const deck = L.parse(e.data.source); if (!deck.slides.length) return;
      // the slide at the cursor, with everything on it. A change to the theme or the scale stays on the slide in view
      const at = e.data.line, words = /^\\(title|author)\{/.test(e.data.source.split('\n')[at]);
      let k = words || at >= deck.slides[0].line ? 0 : Math.min(P.si, deck.slides.length - 1);
      deck.slides.forEach((s, i) => { if (s.line <= at) k = i; });
      document.documentElement.style.background = document.body.style.background = deck.meta.themeColors.background;
      P.setDeck(deck, k, deck.slides[k].steps);
      parent.postMessage({ warnings: deck.warnings }, '*');
    });
    parent.postMessage({ ready: true }, '*');
  });
})();
