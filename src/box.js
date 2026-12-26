/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/.
 *
 * TangentDeck. Copyright 2026 Matthew Badger
 * SPDX-License-Identifier: MPL-2.0 */
// The Box pop-up: a box with a title and color of your own
Object.assign(Editor.prototype, {
  boxAt() { // the box around the cursor: its lines and what they say
    const l = this.live().split('\n'), cur = this.live().slice(0, this.taRef.current.selectionStart).split('\n').length - 1;
    for (let i = cur, d = 0; i >= 0 && !/^\s*\\(slide|section|titleslide|frame)\b/.test(l[i]); i--) {
      if (i < cur && /^\s*\\end\{box\}/.test(l[i])) d++;
      if (/^\s*\\begin\{box\}/.test(l[i]) && !d--) { let j = i, k = 0; for (; j < l.length; j++) { if (/^\s*\\begin\{box\}/.test(l[j])) k++; if (/^\s*\\end\{box\}/.test(l[j]) && !--k) break; } return j < l.length && j >= cur ? { a: i, z: j, l: l } : null; }
    }
    return null;
  },
  openBox() {
    if (this.pending) this.refresh();
    const L = window.Lecture, at = this.boxAt(), head = at && at.l[at.a].match(/^\s*\\begin\{box\}\s*(<[^>]*>)?\s*(?:\[((?:"[^"]*"|[^\]])*)\])?\s*(?:\{([\s\S]*)\})?\s*$/) || [], kv = L.options(head[2] || '').kv, C = this.parsed.meta.themeColors;
    const B = { title: head[3] || kv.title || '', color: at ? kv.color || '' : 'c3', fill: kv.fill || '', text: at ? at.l.slice(at.a + 1, at.z).join('\n').replace(/^ {2}/gm, '') : '' }, names = ['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8', 'c9', 'accent', 'alert', 'heading', 'muted'];
    let demo = null;
    const line = () => { const o = [B.color && 'color=' + B.color, B.fill && 'fill=' + B.fill].filter(Boolean); return '\\begin{box}' + (head[1] || '') + (o.length ? '[' + o.join(', ') + ']' : '') + (B.title.trim() ? '{' + B.title.trim() + '}' : ''); };
    const src = () => line() + '\n' + (B.text.trim() ? B.text.replace(/^(?=.)/gm, '  ') : '  ') + '\n\\end{box}';
    const box = this.openDialog({
      title: at ? 'Change this box' : 'Box', ok: at ? 'Change' : 'Insert', width: 1500, close: () => demo && demo.destroy(),
      done: () => { const l = this.live().split('\n'), ta = this.taRef.current; let i; if (at) { l.splice(at.a, at.z - at.a + 1, ...src().split('\n')); i = at.a; } else { i = this.imageSpot(this.live(), this.live().slice(0, ta.selectionStart).split('\n').length - 1, this.si) + 1; l.splice(i, 0, ...src().split('\n')); } const s = this.si; this.closeDialog(); this.applyEdit(l.join('\n'), l.slice(0, i + 2).join('\n').length); this.si = s; this.refresh(); },
      body: '<div class="td-img"><div class="td-l"><label class="td-fld"><span>Title (leave empty for a plain outline)</span><input id="bx-title"></label><div class="td-fld"><span>Color</span><div class="td-ctl td-dots">' + names.map((n) => '<button type="button" data-c="' + n + '" title="' + n + '" aria-label="' + n + '" style="background:' + C[n] + '"></button>' + (n === 'c9' ? '<i></i>' : '')).join('') + '<label class="td-ctl">Other <input type="color" id="bx-any" value="' + (L.themes.color(B.color) || '#7A2E99').toLowerCase() + '"></label></div></div>' +
        '<div class="td-fld"><span>Background</span><div class="td-seg" role="group" aria-label="Background"><button type="button" class="td-btn" data-f="">Light tint</button><button type="button" class="td-btn" data-f="background">Same as the slide</button></div></div><label class="td-fld"><span>Text</span><textarea id="bx-text" rows="7" spellcheck="false"></textarea></label><p style="margin:0;color:var(--td-soft)">All colors but Other follow the theme. Formulas work in the title and the text.</p></div>' +
        '<div class="td-r" style="flex-basis:760px"><div class="td-view" style="width:760px;height:428px"><div></div></div><pre class="td-code" id="bx-code" style="white-space:pre-wrap;"></pre></div></div>'
    });
    const q = (s) => box.querySelector(s), view = q('.td-view').firstElementChild; view.style.transform = 'scale(.39583)';
    const draw = () => {
      box.querySelectorAll('[data-c]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.c === B.color)); box.querySelectorAll('[data-f]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.f === B.fill));
      const p = L.parse('\\slide[scale=1.5]{}\n' + line() + '\n' + (B.text.trim() || 'The text goes here') + '\n\\end{box}'); p.meta.themeColors = C;
      if (demo) demo.destroy(); demo = L.mountSlide(view, p.slides[0], p.meta, { prepare: safeCode }); demo.setStep(p.slides[0].steps); q('#bx-code').textContent = line();
    };
    q('#bx-title').value = B.title; q('#bx-text').value = B.text;
    box.addEventListener('input', (e) => { const i = e.target.id; if (i === 'bx-title') B.title = e.target.value; if (i === 'bx-text') B.text = e.target.value; if (i === 'bx-any') B.color = e.target.value.toUpperCase(); draw(); });
    box.addEventListener('click', (e) => { const c = e.target.closest('[data-c]'), f = e.target.closest('[data-f]'); if (c) B.color = c.dataset.c; if (f) B.fill = f.dataset.f; if (c || f) draw(); });
    draw(); q('#bx-title').focus();
  }
});
