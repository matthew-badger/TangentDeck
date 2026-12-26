/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/.
 *
 * TangentDeck. Copyright 2026 Matthew Badger
 * SPDX-License-Identifier: MPL-2.0 */
// The Graph pop-up: the graphs that \begin{plot} draws from a formula. It changes only the lines that say what was
// changed, so comments and settings that it has no field for stay as they were written.
const PLOT_LINE = /^(\s*([\w.]+)\s*=\s*)((?:\\%|[^%])*?)(\s*%.*)?$/;
const PLOT_SHOWN = /^(f|fn|f2|domain|range|area|points|holes|size|aspect|grid|alt|label|label2|xticks|yticks|xlabel|ylabel|caption|tangent|secant|a|h|riemann|rtype|readout|style2?|tangent\.style|secant\.style)$/;
const CALC = [['at', 'a'], ['step', 'h'], ['n', 'riemann']];   // a field, and the setting that it writes
const INKS = ['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8', 'c9', 'accent', 'alert', 'heading', 'muted'];
Object.assign(Editor.prototype, {
  /* ---------- the lines of a graph ---------- */
  plotGet(k) { for (let i = this.gr.body.length - 1; i >= 0; i--) { const m = this.gr.body[i].match(PLOT_LINE); if (m && (m[2].toLowerCase() === k || k === 'f' && m[2] === 'fn')) return m[3].trim(); } return ''; },
  plotPut(k, v) { // an empty value takes the line out
    const G = this.gr, at = G.body.map((l) => l.match(PLOT_LINE)).reduce((a, m, i) => (m && (m[2].toLowerCase() === k || k === 'f' && m[2] === 'fn') ? i : a), -1);
    v = String(v).replace(/\s*\n\s*/g, ' ').trim().replace(/(^|[^\\])%/g, '$1\\%');
    if (at >= 0) { const m = G.body[at].match(PLOT_LINE); if (m[3].trim() === v) return; if (v) G.body[at] = m[1] + v + (m[4] || ''); else G.body.splice(at, 1); } else if (v) { const pad = (G.body.find((l) => l.trim()) || '').match(/^\s*/)[0]; G.body.push(pad + k + ' = ' + v); }
  },
  plotOther() { return this.gr.body.filter((l) => { const m = l.match(PLOT_LINE); return m && !PLOT_SHOWN.test(m[2].toLowerCase()); }).map((l) => l.trim()).join('\n'); },

  /* ---------- Graph ---------- */
  openGraph(line, fresh) {
    if (this.pending) this.refresh();
    const ta = this.taRef.current, src = this.live(), cur = src.slice(0, ta.selectionStart).split('\n').length - 1;
    const have = this.jsLines(src, 'plot'), here = have.find((e) => (typeof line === 'number' ? e.line === line : cur >= e.line && cur <= e.end)), on = have.filter((e) => e.slide === this.si);
    const G = this.gr = { src: src, start: src, si: here ? here.slide : this.si, line0: here ? here.end : cur };
    const I = (id, label, more) => '<input id="gr-' + id + '" aria-label="' + label + '" spellcheck="false" autocomplete="off"' + (more || '') + '>', two = (name, a, b, la, lb, hint) => '<div class="td-fld"><span>' + name + '</span><div class="td-ctl">' + I(a, la, hint || '') + '<span>to</span>' + I(b, lb, hint || '') + '</div></div>', one = (name, id, hint) => '<label class="td-fld"><span>' + name + '</span>' + I(id, name, hint ? ' placeholder="' + hint + '"' : '') + '</label>';
    const auto = ' placeholder="auto"';
    const box = this.openDialog({
      title: 'Graphs on this slide', ok: 'Done', done: () => this.finishGraphs(), close: () => { clearTimeout(G.timer); if (G.ctrl) G.ctrl.destroy(); this.gr = null; },
      stay: () => { if (G.src === G.start && !G.dirty || G.warned) return false; G.warned = true; this.tell('Press Esc again to drop your changes.', true); return true; },
      body: '<div class="td-img td-fig td-graph"><div class="td-l"><div class="td-two">' + one('y =', 'f') + one('A second curve, y =', 'f2', 'none') + two('x from', 'x0', 'x1', 'Least x', 'Greatest x') + two('y from', 'y0', 'y1', 'Least y', 'Greatest y', auto) +
        two('Shade from x =', 'a0', 'a1', 'Shade from', 'Shade to', ' placeholder="none"') + one('Points at x =', 'points', '0, 1, pi/2') + '</div>' +
        '<p class="td-say">Write formulas as x^2, sin(2x), sqrt(x), e^(-x), or \\frac{1}{x}. Every number can be written as pi/2 or 3/4.</p>' +
        '<div class="td-ctl"><label class="td-check"><input type="checkbox" id="gr-equal"> Same unit on both axes</label><label class="td-check"><input type="checkbox" id="gr-grid"> Grid</label></div>' +
        '<label class="td-fld"><span>Description, for screen readers and the PDF</span><textarea id="gr-alt" rows="3"></textarea></label>' +
        '<details id="gr-lines"><summary>Colors and line styles</summary><div class="td-seg" id="gr-who" role="group" aria-label="Line to style">' + [['style', 'First curve'], ['style2', 'Second curve'], ['tangent.style', 'Tangent line'], ['secant.style', 'Secant line']].map((x) => '<button type="button" class="td-btn" data-line="' + x[0] + '">' + x[1] + '</button>').join('') + '</div>' +
        '<div class="td-ctl td-dots"><button type="button" class="td-btn" data-ink="theme">Theme color</button>' + INKS.map((n) => '<button type="button" data-ink="' + n + '" title="' + n + '" aria-label="' + n + '" style="background:' + this.parsed.meta.themeColors[n] + '"></button>' + (n === 'c9' ? '<i></i>' : '')).join('') + '<label class="td-ctl">Other <input type="color" id="gr-ink" aria-label="Another color"></label></div>' +
        '<div class="td-ctl"><div class="td-seg" role="group" aria-label="Kind of line">' + ['solid', 'dashed', 'dotted'].map((n) => '<button type="button" class="td-btn" data-dash="' + n + '">' + n[0].toUpperCase() + n.slice(1) + '</button>').join('') + '</div><label class="td-ctl">Thickness <input type="number" id="gr-wide" min="1" max="12" step="1"></label></div></details>' +
        '<details id="gr-calc"><summary>Tangent line, secant line, rectangles</summary><div class="td-ctl"><label class="td-check"><input type="checkbox" id="gr-tangent"> Tangent line</label><label class="td-check"><input type="checkbox" id="gr-secant"> Secant line</label><label class="td-check"><input type="checkbox" id="gr-readout"> Show the numbers</label></div><div class="td-two">' + one('Lines at x = a, with a =', 'at', '1') + one('Secant to a + h, h =', 'step', '1.5') + one('Number of rectangles', 'n', 'none') + '<label class="td-fld"><span>Height taken at the</span><select id="gr-rtype"><option value="">left end</option><option value="right">right end</option><option value="mid">midpoint</option></select></label></div>' +
        '<p class="td-say">Rectangles fill the shaded part, or the whole graph. For a graph that moves, start from an example under Figure.</p></details>' +
        '<details><summary>Labels, ticks, and more</summary><div class="td-two">' + one('Label on the first curve', 'label', 'y=x^2') + one('Label on the second curve', 'label2') + one('Name of the x axis', 'xlabel', 'x') + one('Name of the y axis', 'ylabel', 'y') + one('Ticks on the x axis every', 'xticks', 'auto') + one('Ticks on the y axis every', 'yticks', 'auto') + one('Open circles, at x =', 'holes', 'none') + one('Caption', 'caption', 'none') + '</div>' +
        '<label class="td-fld"><span>Other settings, one to a line</span><textarea id="gr-other" class="td-src" rows="4" spellcheck="false" placeholder="holes2 = 1"></textarea></label></details></div>' +
        '<div class="td-r"><div class="td-ctl td-tabs" id="gr-tabs"></div><div class="td-view td-live"><div></div></div><div id="gr-err" class="td-bad" role="status"></div>' +
        '<div class="td-ctl" id="gr-ctl"><label class="td-ctl">Size <input type="number" id="gr-w" min="200" max="1680" step="10" aria-label="Width"></label><label class="td-ctl">by <input type="number" id="gr-h" min="150" max="760" step="10" aria-label="Height"></label><label class="td-ctl">Appears <select id="gr-from"></select></label><button type="button" class="td-btn" data-do="remove">Remove</button></div>' +
        '<div class="td-ctl" id="gr-look"><span>Preview at</span><div class="td-seg" role="group" aria-label="Preview at step"></div></div></div></div>'
    });
    const touched = () => { G.dirty = true; G.warned = G.sure = false; this.tell(''); clearTimeout(G.timer); G.timer = setTimeout(() => this.gr === G && this.drawGraph(), 250); };
    box.addEventListener('click', (e) => {
      const at = (s) => { const x = e.target.closest(s); return x && box.contains(x) ? x : null; }, t = at('[data-tab]'), k = at('[data-look]'), d = at('[data-do]'), f = at('.td-live [data-plot]'), w = at('[data-line]'), ink = at('[data-ink]'), dash = at('[data-dash]');
      if (w) { G.who = w.dataset.line; this.graphLines(); }
      if (ink) { this.graphInk('color', ink.dataset.ink === 'theme' ? '' : ink.dataset.ink); touched(); }
      if (dash) { this.graphInk('dash', dash.dataset.dash); touched(); }
      if (t && t.dataset.tab !== String(this.graphNow())) this.pickGraph(t.dataset.tab === 'new' ? null : +t.dataset.tab);
      if (k) { G.look = +k.dataset.look; this.lookGraph(); }
      if (f) { const i = [].indexOf.call(box.querySelectorAll('.td-live [data-plot]'), f), g = this.jsLines(this.graphSource(), 'plot').find((x) => x.slide === G.si && x.n === i); if (g && g.line !== this.graphNow()) this.pickGraph(g.line); }
      if (d && d.dataset.do === 'remove') this.removeGraph();
    });
    box.addEventListener('input', (e) => {
      const id = e.target.id.replace('gr-', ''); if (e.target.closest('.td-live')) return;
      this.graphRead(id); touched();
    });
    this.pickGraph(here && !fresh ? here.line : on.length && !fresh ? on[0].line : null);
  },
  graphNow() { return this.gr.edit ? this.gr.line : this.gr.line + 1; },
  pickGraph(line) {
    const G = this.gr; if (G.ready && !this.commitGraph()) return; G.ready = true;
    const g = line === null ? null : this.jsBlock(G.src, line, 'plot'), l = G.src.split('\n');
    Object.assign(G, { edit: !!g, dirty: false, sure: false, look: null, half: {}, line: g ? line : this.imageSpot(G.src, G.line0, G.si), end: g ? g.at.end : 0, head: g ? l[line] : '\\begin{plot}', body: g ? l.slice(line + 1, g.at.end) : [] });
    if (g) { // settings in brackets become lines, since a line would not win over them
      const m = G.head.match(/^(\s*\\begin\{plot\}\s*(?:<([^>]*)>)?)\s*(?:\[((?:"[^"]*"|[^\]])*)\])?/); G.spec = (m[2] || '').trim(); G.opts = m[3] || ''; G.lines = G.body.slice();
      if (G.opts) G.body = G.body.concat(G.opts.split(',').reduce((a, x) => { if (/^\s*[\w.]+\s*=/.test(x) || !a.length) a.push(x.trim()); else a[a.length - 1] += ',' + x; return a; }, []));
    } else {
      const t = this.jsBlock(l.slice(0, G.line + 1).concat('\\begin{js}[alt="x"]', '\\end{js}', l.slice(G.line + 1)).join('\n'), G.line + 1), w = Math.min(900, t ? t.block.room : 1680);
      G.spec = ''; G.opts = ''; G.body = ['f = x^2', 'domain = -3:3', 'size = ' + w + 'x' + Math.round(w * 0.62)];
    }
    this.tell(''); this.graphFields(); this.drawGraph(); this.dlg.box.querySelector('#gr-f').focus({ preventScroll: true }); this.dlg.box.querySelector('#gr-f').select();
  },
  graphFields() { // what the lines say, into the form
    const q = (s) => this.dlg.box.querySelector('#gr-' + s), pair = (k) => { const p = this.plotGet(k).split(/\s*[:,]\s*/); return p.length === 2 ? p : ['', '']; };
    ['f', 'f2', 'points', 'alt', 'label', 'label2', 'xlabel', 'ylabel', 'xticks', 'yticks', 'holes', 'caption'].forEach((k) => { q(k).value = this.plotGet(k); });
    [['domain', 'x0', 'x1'], ['range', 'y0', 'y1'], ['area', 'a0', 'a1']].forEach(([k, a, b]) => { const p = pair(k); q(a).value = p[0]; q(b).value = p[1]; });
    q('equal').checked = /^equal$/i.test(this.plotGet('aspect')); q('grid').checked = !this.plotGet('grid') || /^(true|yes|1|on)$/i.test(this.plotGet('grid')); q('other').value = this.plotOther();
    CALC.forEach(([id, k]) => { q(id).value = this.plotGet(k); }); ['tangent', 'secant'].forEach((k) => { q(k).checked = this.plotYes(k); }); q('rtype').value = /^(right|mid)$/i.test(this.plotGet('rtype')) ? this.plotGet('rtype').toLowerCase() : '';
    if (['tangent', 'secant', 'riemann'].some((k) => this.plotGet(k))) q('calc').open = true; this.graphCalc();
    this.gr.who = 'style'; if (Object.keys(window.Lecture.plotLines).some((k) => this.plotGet(k))) q('lines').open = true; this.graphLines();
    const s = this.plotGet('size').split(/[x,\s]+/).filter(Boolean); q('w').value = s[0] || 980; q('h').value = s[1] || 520;
  },
  plotYes(k) { return /^(true|yes|1|on)$/i.test(this.plotGet(k)); },
  graphCalc() { // the numbers show by themselves with a secant line or rectangles
    const q = (s) => this.dlg.box.querySelector('#gr-' + s), own = q('secant').checked || +q('n').value > 0;
    q('readout').checked = this.plotGet('readout') ? this.plotYes('readout') : own; q('readout').disabled = !own && !q('tangent').checked; q('step').disabled = !q('secant').checked; q('rtype').disabled = !(+q('n').value > 0); return own;
  },
  graphStyle() { // the style of the chosen line, as written: a color, a dash, and a width, in any order
    const kind = (p) => (/^(solid|dashed|dotted)$/.test(p) ? 'dash' : /^\d+(\.\d+)?$/.test(p) ? 'width' : window.Lecture.colorOf(p, this.parsed.meta.themeColors) ? 'color' : '');
    return this.plotGet(this.gr.who).split(',').map((p) => p.trim()).filter(Boolean).map((p) => ({ kind: kind(p), v: p }));
  },
  graphInk(kind, v) { // what the line would be anyway is not written
    const d = window.Lecture.plotLines[this.gr.who], rest = this.graphStyle().filter((p) => p.kind !== kind); if (v && v !== { dash: d[2], width: String(d[1]) }[kind]) rest.push({ kind: kind, v: v });
    const order = ['color', 'dash', 'width', '']; this.plotPut(this.gr.who, rest.sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind)).map((p) => p.v).join(', ')); this.graphLines();
  },
  graphLines() { // the controls, for the chosen line; only lines that are on the graph can be chosen
    const G = this.gr, box = this.dlg.box, q = (s) => box.querySelector('#gr-' + s), C = this.parsed.meta.themeColors, on = { 'style': true, 'style2': !!this.plotGet('f2'), 'tangent.style': this.plotYes('tangent'), 'secant.style': this.plotYes('secant') };
    if (!on[G.who]) G.who = 'style'; const d = window.Lecture.plotLines[G.who], has = (k, or) => { const p = this.graphStyle().filter((x) => x.kind === k).pop(); return p ? p.v : or; }, ink = has('color', 'theme'), dash = has('dash', d[2]);
    const press = (k, v) => box.querySelectorAll('#gr-lines [data-' + k + ']').forEach((b) => { b.setAttribute('aria-pressed', b.dataset[k] === v); if (k === 'line') b.hidden = !on[b.dataset.line]; });
    press('line', G.who); press('ink', ink); press('dash', dash); if (document.activeElement !== q('wide')) q('wide').value = has('width', d[1]);
    q('ink').value = window.Lecture.colorOf(ink === 'theme' ? d[0] : ink, C).toLowerCase();
  },
  graphRead(id) { // one field of the form, into the lines
    const G = this.gr, q = (s) => this.dlg.box.querySelector('#gr-' + s), PAIRS = { x0: 'domain', x1: 'domain', y0: 'range', y1: 'range', a0: 'area', a1: 'area' };
    if (PAIRS[id]) {
      const k = PAIRS[id], a = q(id[0] + '0').value.trim(), b = q(id[0] + '1').value.trim();
      G.half[k] = k === 'domain' ? !a || !b : !a !== !b; if (!G.half[k]) this.plotPut(k, a ? a + ':' + b : '');
    } else if (id === 'ink') this.graphInk('color', q('ink').value.toUpperCase()); else if (id === 'wide') { const w = +q('wide').value; if (w >= 1 && w <= 12) this.graphInk('width', String(w)); } else if (id === 'equal') { this.plotPut('aspect', q('equal').checked ? 'equal' : ''); this.graphSize(); } else if (id === 'grid') this.plotPut('grid', q('grid').checked ? '' : 'false');
    else if (id === 'w' || id === 'h') this.graphSize();
    else if (CALC.some((c) => c[0] === id)) { this.plotPut(CALC.find((c) => c[0] === id)[1], q(id).value); this.graphCalc(); }
    else if (id === 'tangent' || id === 'secant') { this.plotPut(id, q(id).checked ? 'true' : ''); this.graphCalc(); }
    else if (id === 'readout') { const on = q(id).checked; this.plotPut('readout', ''); if (this.graphCalc() !== on) this.plotPut('readout', String(on)); q(id).checked = on; }
    else if (id === 'from') { G.spec = q('from').value === '' ? '' : q('from').value + '-'; G.look = null; } else if (id === 'other') {
      G.body = G.body.filter((l) => { const m = l.match(PLOT_LINE); return !m || PLOT_SHOWN.test(m[2].toLowerCase()); }).concat(q('other').value.split('\n').filter((l) => l.trim()));
    } else this.plotPut(id, q(id).value);
  },
  graphSize() { const q = (s) => this.dlg.box.querySelector('#gr-' + s); this.plotPut('size', q('equal').checked ? String(+q('w').value || 900) : (+q('w').value || 900) + 'x' + (+q('h').value || 560)); },
  graphSource() {
    const G = this.gr, l = G.src.split('\n'); if (G.edit && !G.dirty) return G.src;
    // brackets stay as they are until something that they say is changed
    const from = G.opts && G.edit ? G.body.slice(0, G.lines.length) : G.body, keep = G.opts && G.edit && G.body.length === G.lines.length + this.graphOpts().length && this.graphOpts().every((x, i) => G.body[G.lines.length + i] === x);
    const head = (G.head.match(/^\s*/)[0]) + '\\begin{plot}' + (G.spec ? '<' + G.spec + '>' : '') + (keep ? '[' + G.opts + ']' : ''), t = [head].concat(keep ? from : G.body, G.head.match(/^\s*/)[0] + '\\end{plot}');
    if (G.edit) l.splice(G.line, G.end - G.line + 1, ...t); else l.splice(G.line + 1, 0, ...t);
    return l.join('\n');
  },
  graphOpts() { return this.gr.opts.split(',').reduce((a, x) => { if (/^\s*[\w.]+\s*=/.test(x) || !a.length) a.push(x.trim()); else a[a.length - 1] += ',' + x; return a; }, []); },
  graphProblems() { // what is wrong with this graph, in words
    const G = this.gr, L = window.Lecture, out = [], say = (n, v) => { if (!v) return; const c = L.compileExpr(v); if (c.error) out.push(n + ': ' + c.error.message); else (c.warnings || []).forEach((w) => out.push(n + ': ' + w)); };
    if (!this.plotGet('f')) out.push('Write a formula for y'); say('a', this.plotGet('a')); say('h', this.plotGet('h')); if (this.plotYes('secant') && G.node && G.node.block.cfg.hval === 0) out.push('h cannot be 0'); say('y', this.plotGet('f')); say('Second curve', this.plotGet('f2'));
    if (G.half.domain) out.push('x needs both a least and a greatest value'); if (G.half.range) out.push('y needs both ends, or neither'); if (G.half.area) out.push('The shading needs both ends');
    const b = G.node && G.node.block.cfg; if (b) { if (!(b.domain[1] > b.domain[0]) || b.range && !(b.range[1] > b.range[0])) out.push('The first value of an axis has to be less than the second'); b.unknown.forEach((u) => out.push('Unknown setting ' + u)); }
    return out;
  },
  commitGraph() {
    const G = this.gr; if (G.edit && !G.dirty || !G.edit && !G.dirty && !G.leaving) return true;
    clearTimeout(G.timer); this.drawGraph(); const bad = this.graphProblems();
    if (bad.length && !G.sure) { G.sure = true; this.tell('Something is not right yet. Press again to keep it anyway.', true); return false; }
    G.src = this.graphSource(); if (!G.edit) { G.edit = true; G.line++; }
    const g = this.jsLines(G.src, 'plot').find((x) => x.line === G.line); G.end = g.end; G.line0 = g.end; G.dirty = false; return true;
  },
  removeGraph() {
    const G = this.gr;
    if (G.edit) { const l = G.src.split('\n'); l.splice(G.line, G.end - G.line + 1); G.src = l.join('\n'); G.line0 = Math.max(0, G.line - 1); }
    G.ready = false; const left = this.jsLines(G.src, 'plot').filter((e) => e.slide === G.si); G.gone = !left.length;
    if (left.length) this.pickGraph(left[0].line); else this.finishGraphs();
  },
  finishGraphs() {
    const G = this.gr; if (!G.gone) { G.leaving = true; if (!this.commitGraph()) { G.leaving = false; return; } }
    const src = G.src, line = G.gone ? G.line0 : G.line, si = G.si, same = src === G.start;
    this.closeDialog(); if (same) return;
    this.applyEdit(src, src.split('\n').slice(0, line + 1).join('\n').length); this.si = si; this.refresh();
  },

  /* ---------- the preview ---------- */
  drawGraph() {
    const G = this.gr, L = window.Lecture, box = this.dlg.box, q = (s) => box.querySelector(s), view = q('.td-live').firstElementChild; clearTimeout(G.timer);
    const src = this.graphSource(), p = L.parse(src), slide = p.slides[Math.min(G.si, p.slides.length - 1)], now = this.graphNow(), g = this.jsBlock(src, now, 'plot'); G.node = g; G.steps = slide.steps; let scrolls = false;
    const errs = () => { q('#gr-err').textContent = this.graphProblems().concat(scrolls ? 'Too tall: this slide would scroll' : []).join('. '); };
    if (G.ctrl) G.ctrl.destroy();
    G.ctrl = L.mountSlide(view, slide, p.meta, { prepare: safeCode, onFit: (k, s) => { if (this.gr === G) { scrolls = s; errs(); } } });
    const el = g && view.querySelectorAll('[data-plot]')[g.at.n]; if (el) el.classList.add('td-this');
    q('#gr-tabs').innerHTML = this.jsLines(src, 'plot').filter((e) => e.slide === G.si).map((e, i) => '<button type="button" class="td-btn" data-tab="' + e.line + '" aria-pressed="' + (e.line === now) + '">Graph ' + (i + 1) + '</button>').join('') + (G.edit ? '<button type="button" class="td-btn" data-tab="new">+ New graph</button>' : '');
    this.graphLines(); const cfg = g.block.cfg, eq = q('#gr-equal').checked; q('#gr-h').disabled = eq; if (eq) q('#gr-h').value = cfg.h;
    if (el && !cfg.alt) q('#gr-alt').placeholder = 'Left empty, it reads: ' + el.querySelector('canvas').getAttribute('aria-label');
    // when it appears: with the text above it, or at a step
    const keep = G.spec, dirty = G.dirty; G.spec = ''; G.dirty = true; const o = this.jsBlock(this.graphSource(), now, 'plot'); G.spec = keep; G.dirty = dirty;
    const own = o.block.cfg.from, last = o.slide.steps, a = cfg.from, opt = (v, t, s) => '<option value="' + v + '"' + (s ? ' selected' : '') + '>' + t + '</option>', O = [opt('', 'with the text above it (' + (own ? 'step ' + own : 'start') + ')', !G.spec)];
    for (let k = 0; k <= Math.max(last + 1, G.spec ? a : 0); k++) O.push(opt(k, k ? 'at step ' + k + (k > last ? ', a new one' : '') : 'when the slide opens', G.spec && k === a));
    q('#gr-from').innerHTML = O.join('');
    q('#gr-look').style.visibility = slide.steps ? '' : 'hidden'; const row = []; for (let k = 0; k <= slide.steps; k++) row.push('<button type="button" class="td-btn' + (k >= a && k <= (cfg.to === null ? Infinity : cfg.to) ? ' td-seen' : '') + '" data-look="' + k + '" aria-label="' + (k ? 'Step ' + k : 'Start') + '">' + (k || 'start') + '</button>');
    q('#gr-look .td-seg').innerHTML = row.join(''); this.lookGraph(); errs();
  },
  lookGraph() {
    const G = this.gr; if (G.look === null || G.look > G.steps) G.look = Math.min(G.steps, G.node.block.cfg.from); G.ctrl.setStep(G.look);
    this.dlg.box.querySelectorAll('#gr-look [data-look]').forEach((x) => x.setAttribute('aria-pressed', +x.dataset.look === G.look));
  }
});
