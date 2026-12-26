/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/.
 *
 * TangentDeck. Copyright 2026 Matthew Badger
 * SPDX-License-Identifier: MPL-2.0 */
// Folders of images, and the Insert, Theme, Image, Save PDF, Publish, and Problems pop-ups
const IMAGE = /\.(svg|png|jpe?g|gif|webp|avif)$/i, DECK = /\.(tex|txt|html)$|(^|\/)themes\/[^/]+\.js$/i, FONT = /\.(woff2?|ttf|otf)$/i;
const html = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const size = (n) => (n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB');
const words = (s) => String(s || '').replace(/\\\\/g, ' ').replace(/\$([^$]*)\$/g, '$1').replace(/\\([a-zA-Z]+)\*?/g, '$1').replace(/[{}]/g, '');
const bare = (p) => p.replace(/^\.\//, '');
const onWeb = (p) => /^(https?:|data:|blob:)/.test(p);

// Insert groups: [snippet key, name, what it is for, sample drawn in the preview]
const P2 = '\\begin{plot}\nf = x^2\ndomain = -1:2.5\nrange = -1:5\na = 1\ntangent = true\nsize = 1100x700\n\\end{plot}';
const thm = (k, n, d) => [k, n, d, '\\begin{' + k + '}{Name}\nThe statement, with $a^2+b^2=c^2$\n\\end{' + k + '}'];
// a small landscape, so that picture slides can be shown before there is a picture
const SCENE = 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxNjAwIDkwMCI+PHJlY3Qgd2lkdGg9IjE2MDAiIGhlaWdodD0iOTAwIiBmaWxsPSIjRjBCMjdBIi8+PGNpcmNsZSBjeD0iMTEyMCIgY3k9IjMzMCIgcj0iMTEwIiBmaWxsPSIjRkRGMkQwIi8+PHBhdGggZD0iTTAgNTYwTDMzMCAzMDBMNjIwIDUyMEw5MDAgMjYwTDE2MDAgNjQwVjkwMEgwWiIgZmlsbD0iIzhFNUE2QiIvPjxwYXRoIGQ9Ik0wIDcwMEw0MjAgNTIwTDgwMCA2OTBMMTI1MCA1NDBMMTYwMCA3MDBWOTAwSDBaIiBmaWxsPSIjM0YzQTU2Ii8+PC9zdmc+';
const INSERT = [
  ['Common', ['slide', 'pause', 'itemize', 'twocol', 'align', 'theorem', 'example', 'plot', 'image', 'youtry']],
  ['Slides', [['slide', 'Slide', 'A new slide with a title', '\\slide{A new slide}\nText goes here'], ['slideopts', 'Slide with options', 'Type size and alignment for one slide', '\\slide[valign=center, align=center]{A new slide}\nCentered text'], ['picslide', 'Slide with an image', 'The picture on one side, words on the other', '\\slide[image="' + SCENE + '", panel=left, alt=""]{Evening}\nWords beside the image'], ['fullslide', 'Image over the whole slide', 'A picture with a line of credit in the corner', '\\slide[image="' + SCENE + '", alt="", credit="Credit for the image"]{}'], ['section', 'Section', 'A divider slide; the name also shows in the footer', '\\section{Limits}'], ['sectionstar', 'Section, no divider slide', 'Changes the footer only', ''], ['titleslide', 'Title slide', 'Built from the title, author, and date', '\\title{Title}\n\\course{Course or event}\n\\author{Your name}\n\\titleslide'], ['appendix', 'Appendix', 'Backup slides after the end, reached by links', '']]],
  ['Layout', [['twocol', 'Two columns', 'Side by side, in any ratio', '\\begin{columns}[1 1]\nText on the left\n\\columnbreak\n' + P2.replace('1100x700', '760x700') + '\n\\end{columns}'], ['threecol', 'Three columns', '', '\\begin{columns}[4 4 4]\nLeft\n\\columnbreak\nMiddle\n\\columnbreak\nRight\n\\end{columns}'], ['parallel', 'Columns with separate steps', 'Each column reveals on its own', '\\begin{columns}[5 7, parallel]\nLeft\n\\columnbreak\nRight\n\\end{columns}'], ['heading', 'Heading', 'A smaller title inside the slide', '\\heading{A heading}\nText below it'], ['center', 'Centered', '', '\\begin{center}\nCentered text\n\\end{center}'], ['flushright', 'Right aligned', '', '\\begin{flushright}\nText on the right\n\\end{flushright}'], ['vspace', 'Vertical space', 'A gap of a chosen size', 'Above\n\\vspace{3em}\nBelow']]],
  ['Steps', [['pause', 'Pause', 'What follows waits for the next advance: \u2192 or space', 'Shown first\n\\pause\n\nShown on the next advance'], ['uncover', 'Show from a step on', 'Words inside a line; their space is kept', 'The answer is \\uncover<0->{\\alert{42}}'], ['only', 'Show at one step', 'Words that come and go', 'Now you see it'], ['uncoverenv', 'Block shown from a step on', '', ''], ['onlyenv', 'Block shown at one step', '', '']]],
  ['Text', [['textbf', 'Bold', '', 'A \\textbf{bold} word'], ['emph', 'Italic', '', 'An \\emph{italic} word'], ['alert', 'Alert', 'The warning color', 'An \\alert{important} word'], ['accent', 'Accent', 'The main color', 'An \\accent{accented} word'], ['textcolor', 'Color', 'c1 to c9 follow terms through a computation', '$\\textcolor{c1}{(x+1)}\\,\\textcolor{c2}{(x-1)}$'], ['alertstep', 'Color at one step', 'Also \\accent<2>{...} and \\textcolor<2>{c1}{...}', 'Look at \\alert{this} word now'], ['small', 'Smaller', '', 'Some \\small{smaller} text'], ['large', 'Larger', '', 'Some \\large{larger} text'], ['quote', 'Quotation', 'With its author and source', '\\begin{quote}[by="Galileo Galilei", source="The Assayer"]\nPhilosophy is written in this grand book, the universe\n\\end{quote}'], ['verse', 'Verse', 'Every line as you break it; numbers=5 counts them', '\\begin{verse}[numbers=2]\nTyger Tyger, burning bright,\nIn the forests of the night;\n\\end{verse}'], ['code', 'Code', 'Colors for Python, Java, C, JavaScript, R, and others', '\\begin{code}[python, numbers]\nfor k in range(3):\n    print(k)\n\\end{code}'], ['codesteps', 'Code, step by step', 'Each step points to some of the lines', '\\begin{code}[python, numbers, highlight="2-3"]\ntotal = 0\nfor k in range(10):\n    total += k\nprint(total)\n\\end{code}'], ['texttt', 'Typewriter', '', 'Some \\texttt{code}'], ['linebreak', 'Line break', '', 'One line\\\\ and the next'], ['href', 'Web link', '', 'See \\href{https://arxiv.org}{the arXiv}'], ['goto', 'Link to a slide', 'With a button to come back', 'The proof \\goto{x}{details}']]],
  ['Lists & math', [['itemize', 'Bulleted list', '', '\\begin{itemize}\n\\item First point\n\\item Second point\n\\end{itemize}'], ['enumerate', 'Numbered list', '', '\\begin{enumerate}\n\\item First\n\\item Second\n\\end{enumerate}'], ['align', 'Derivation', 'Lines aligned at the equals signs', '\\begin{align}\n(x+1)^2 &= (x+1)(x+1) \\\\\n&= x^2+2x+1\n\\end{align}'], ['matrix', 'Matrix', 'Brackets; pmatrix gives parentheses', '\\begin{equation}\nA = \\begin{bmatrix} 1 & 2 \\\\ 3 & 4 \\end{bmatrix}\n\\end{equation}'], ['rowops', 'Row reduction', 'Augmented matrices with the row operation between', '\\begin{equation}\n\\left[\\begin{array}{cc|c} 1 & 2 & 3 \\\\ 3 & 4 & 5 \\end{array}\\right] \\xrightarrow{R_2-3R_1} \\left[\\begin{array}{cc|c} 1 & 2 & 3 \\\\ 0 & -2 & -4 \\end{array}\\right]\n\\end{equation}'], ['equation', 'Equation', 'One displayed formula', '\\begin{equation}\n\\int_0^1 x^2\\,dx = \\frac{1}{3}\n\\end{equation}'], ['table', 'Table', '', '\\begin{table}\n$x$ & $x^2$\n1 & 1\n2 & 4\n\\end{table}']]],
  ['Boxes', [thm('theorem', 'Theorem', ''), thm('lemma', 'Lemma', ''), thm('corollary', 'Corollary', ''), thm('definition', 'Definition', ''), thm('example', 'Example', ''), ['proof', 'Proof', '', '\\begin{proof}\nThe argument\n\\end{proof}'], ['note', 'Note', '', '\\begin{note}\nSomething to remember\n\\end{note}'], ['question', 'Question', 'For the audience', '\\begin{question}\nWhat happens as $h\\to 0$?\n\\end{question}'], ['youtry', 'You Try', 'A problem with a countdown that the next advance starts', '\\begin{youtry}[time=off]\nFind $f\'(1)$\n\\end{youtry}'], ['box', 'Box of your own', 'Your title and color', '\\begin{box}[color=c3]{Key idea}\nText set apart, with $a^2+b^2=c^2$\n\\end{box}'], ['plainbox', 'Plain box', 'An outline with no label', '\\begin{box}\nText set apart\n\\end{box}']]],
  ['Figures', [['image', 'Image', 'A picture from a file, placed by dragging', ''], ['mark', 'Ring on an image', 'At a place on the picture behind the slide, with a label', '\\slide[image="' + SCENE + '", alt=""]{}\n\\mark[at=0.7:0.37, size=0.2]{The sun}'], ['view', 'Move in on an image', 'Zooms to a place on the picture at a step', '\\slide[image="' + SCENE + '", alt="", zoom=2.4, focus=0.7:0.4]{}'], ['plot', 'Graph', 'Curves from formulas, with tangent and secant lines or rectangles', P2.replace('tangent = true\n', '')], ['js', 'JavaScript figure', 'Describe it, paste code, or start from an example', ''], ['timer', 'Timer', 'A countdown on its own', '\\timer{60}'], ['stopwatch', 'Stopwatch', 'Counts up from zero', '\\timer[up]{}']]],
  ['Deck', [['topmatter', 'Title lines', 'Title, course, author, date, and theme', ''], ['copyright', 'Copyright line', 'At the foot of every slide and in the PDF', ''], ['fonts', 'Fonts', 'For text, titles, and code', ''], ['tray', 'Footer and progress bar', '', ''], ['chevron', 'Turn off the chevron', 'The \u203a at the right edge, which shows when the next advance changes the slide', ''], ['theme', 'Theme by name', '', ''], ['timers', 'Timers start by themselves', 'Without this they wait for the next advance', ''], ['newcommand', 'Command of your own', 'Words you use often, in text and in formulas; [1] takes words in braces', '\\newcommand{\\dept}{Department of History}\n\\newcommand{\\key}[1]{\\textcolor{c2}{#1}}\nThe \\dept\n\nA \\key{key} word, and $\\key{x}+1$'], ['newmathcommand', 'Math command of your own', 'Works only in formulas', '\\newmathcommand{\\N}{\\mathbb{N}}\nEvery $n\\in\\N$'], ['version', 'TangentDeck version', 'The oldest version that can show this deck', '']]]
];
INSERT[0][1] = INSERT[0][1].map((k) => INSERT.slice(1).reduce((a, g) => a.concat(g[1]), []).find((it) => it[0] === k));
const THEME_DEMO = '\\slide[scale=1.5]{The derivative}\n\\begin{columns}[1 1]\nText with an \\alert{alert} and $\\textcolor{c1}{f}\\cdot\\textcolor{c2}{g}$\n\\begin{definition}{Derivative}\n$f\'(a)=\\displaystyle\\lim_{h\\to 0}\\tfrac{f(a+h)-f(a)}{h}$\n\\end{definition}\n\\begin{example}{}\nTake $f(x)=x^2$\n\\end{example}\n\\columnbreak\n' + P2.replace('1100x700', '780x760') + '\n\\end{columns}';

Object.assign(Editor.prototype, {
  live() { return this.taRef.current ? this.taRef.current.value || this.state.source : this.state.source; },

  /* ---------- the open folder ---------- */
  // assets: path -> { file, handle }. Paths start at the folder, which is where published files go.
  pickFiles(done) {
    const i = document.createElement('input'); i.type = 'file'; i.webkitdirectory = true; i.id = 'td-dir'; i.style.display = 'none';
    i.onchange = () => { const l = i.files; i.remove(); if (l.length) done(l); };
    const old = document.getElementById('td-dir'); if (old) old.remove();
    document.body.appendChild(i); i.click();
  },
  async scan() {
    const out = {};
    const walk = async (d, pre, depth) => {
      for await (const h of d.values()) {
        if (/^\.|^node_modules$/.test(h.name)) continue;
        if (h.kind === 'directory') { if (depth < 3) await walk(h, pre + h.name + '/', depth + 1); }
        else if (IMAGE.test(h.name) || DECK.test(pre + h.name) || FONT.test(h.name)) out[pre + h.name] = { file: await h.getFile(), handle: h };
      }
    };
    await walk(this.folder, '', 0);
    return out;
  },
  setAssets(map) {
    const old = this.assets || {};
    let changed = Object.keys(old).length !== Object.keys(map).length;
    Object.keys(this.urls).forEach((p) => {
      const a = old[p], b = map[p];
      if (!a || !b || a.file.lastModified !== b.file.lastModified || a.file.size !== b.file.size) { URL.revokeObjectURL(this.urls[p]); delete this.urls[p]; delete this.dims[p]; changed = true; }
    });
    this.assets = map; this.lost = {};
    return changed;
  },
  // Decks sit in the folder itself or in lectures/ or decks/; color themes in themes/.
  async readDecks() {
    const files = {}, paths = {}, rank = (p) => (/\.txt$/i.test(p) ? 0 : /\.html$/i.test(p) ? 2 : 1), list = Object.keys(this.assets).filter((p) => DECK.test(p)).sort((a, b) => rank(a) - rank(b) || a.localeCompare(b, undefined, { numeric: true }));
    const stems = {};
    for (const p of list) {
      if (/\//.test(p.replace(/^(lectures|decks)\//, '')) && !/^themes\/[^/]+\.js$/.test(p)) continue;
      const text = await this.assets[p].file.text();
      if (/^themes\//.test(p)) { this.addTheme(text); continue; }
      const stem = p.split('/').pop().replace(/\.\w+$/, '');
      if (rank(p) && stems[stem.toLowerCase()]) continue;   // a published copy, or one with another ending, of a deck already listed
      const d = this.deckFrom(p, text);
      if (!d) continue;
      const name = files[d.name] === undefined ? d.name : p;
      files[name] = this.clean(name, d.source); paths[name] = p; stems[stem.toLowerCase()] = 1; stems[name.replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, '-').toLowerCase()] = 1;
    }
    return { files: files, paths: paths };
  },
  addTheme(text) {
    const m = text.match(/\[\s*"([^"]+)"\s*\]\s*=\s*String\.raw`([\s\S]*)`\s*;?\s*$/);
    if (m) (window.LECTURE_THEMES = window.LECTURE_THEMES || {})[m[1]] = m[2];
  },
  // A text file with slides in it, or the source inside a published page
  deckFrom(path, text) {
    const stem = path.split('/').pop().replace(/\.\w+$/, '');
    let m;
    try {
      if (/\.html$/i.test(path)) {
        if (!(m = text.match(/window\.LECTURE_SOURCE=("(?:[^"\\]|\\[\s\S])*")/))) return null;
        if (!/content="TangentDeck/.test(text)) return null;
        const src = JSON.parse(m[1].replace(/<\\\//g, '</')), k = +(text.match(/window\.LECTURE_SCALE=([\d.]+)/) || [])[1];
        return { name: stem, source: k && k !== 1 && !/^\s*\\scale\{/m.test(src) ? this.withScale(src, k) : src };
      }
    } catch (e) { return null; }
    // other notes and papers in the folder are not decks
    if (!/^[ \t]*\\(slide|titleslide|section)\b/m.test(text) || /^[ \t]*\\documentclass/m.test(text)) return null;
    return { name: stem, source: text };
  },
  // Figures are often exported again while a deck is open. Look for changes on coming back.
  watchFolder() {
    const p = this.playerRef.current;
    p.addEventListener('mouseover', (e) => { const g = e.target.closest('[data-graphic], .lec-canvas'); if (g) { g.title = 'Double-click to edit'; } });
    p.addEventListener('dblclick', (e) => {
      const j = e.target.closest('canvas') && e.target.closest('[data-js], [data-plot]');
      if (j) {
        e.preventDefault(); if (this.pending) this.refresh();
        const plot = j.hasAttribute('data-plot'), n = [].indexOf.call(p.querySelectorAll(plot ? '[data-plot]' : '[data-js]'), j), at = this.jsLines(this.live(), plot ? 'plot' : 'js').find((x) => x.slide === this.si && x.n === n); if (!at) return;
        const shut = !this.state.editor, go = () => { this.caretToLine(at.line); if (plot) this.openGraph(at.line); else this.openFigure(at.line); if (shut && this.dlg) this.dlg.shut = true; };
        if (shut) { this.toggleEditor(); setTimeout(go, 30); } else go();
        return;
      }
      const g = e.target.closest('[data-graphic]'); if (!g) return;
      e.preventDefault(); if (this.pending) this.refresh();
      const at = this.imageLines(this.live()).find((x) => x.g.index === +g.dataset.graphic); if (!at) return;
      const shut = !this.state.editor;
      const go = () => { this.caretToLine(at.line); this.openImage(); if (shut && this.dlg) this.dlg.shut = true; };
      if (shut) { this.toggleEditor(); setTimeout(go, 30); } else go();
    });
    window.addEventListener('dragover', (e) => e.preventDefault());
    window.addEventListener('drop', async (e) => {
      e.preventDefault();
      const f = e.dataTransfer.files[0];
      if (f && /\.(zip|txt)$/i.test(f.name)) { this.openDeck(f); return; }
      if (f && FONT.test(f.name)) { this.addFonts(e.dataTransfer.files); return; }
      if (!f || !IMAGE.test(f.name)) return;
      if (!this.folder) { this.say('Images are linked, so ' + f.name + ' has to be in the deck\u2019s folder. ' + (window.showDirectoryPicker ? 'Open the folder, then drop it again.' : 'Copy it there, then open the folder again.')); return; }
      const path = 'figures/' + f.name;
      if (this.assets[path] && !window.confirm('Replace ' + path + '?')) return;
      await this.writeFile(path, f); this.setAssets(await this.scan());
      if (!this.state.editor) this.toggleEditor();
      setTimeout(() => this.openImage(path), 50);
    });
  },
  async writeFile(path, data) {
    const parts = path.split('/'); let d = this.folder;
    for (const p of parts.slice(0, -1)) d = await d.getDirectoryHandle(p, { create: true });
    const h = await d.getFileHandle(parts[parts.length - 1], { create: true }), w = await h.createWritable();
    await w.write(data); await w.close();
  },
  fileURL(p) {
    if (onWeb(p)) return p;
    if (!this.assets) return p.split('/').map(encodeURIComponent).join('/');
    const k = bare(p), a = this.assets[k];
    return a ? this.urls[k] || (this.urls[k] = URL.createObjectURL(a.file)) : 'data:,';
  },
  sawImage(f, ok, w, h) {
    const was = !!this.lost[f];
    if (ok) { this.dims[bare(f)] = [w, h]; delete this.lost[f]; } else this.lost[f] = 1;
    if (was === ok) this.setState({ status: this.baseStatus((this.slides || []).length) });
  },
  sawFont(f, ok) { const was = !!this.lost[f]; if (ok) delete this.lost[f]; else this.lost[f] = 1; if (was === ok) this.setState({ status: this.baseStatus((this.slides || []).length) }); },
  images() {
    const seen = {}, out = [];
    if (!this.parsed) return out;
    window.Lecture.graphics(this.parsed, true).concat(Object.values(this.parsed.meta.fonts).flatMap((f) => f.faces.map((x) => ({ slide: 0, file: x.file, font: true })))).forEach((g) => {
      const e = seen[g.file] || (out.push(seen[g.file] = { file: g.file, slides: [], size: 0, font: !!g.font }), seen[g.file]);
      if (e.slides.indexOf(g.slide + 1) < 0) e.slides.push(g.slide + 1);
    });
    out.forEach((e) => {
      const a = this.assets && this.assets[bare(e.file)];
      e.size = a ? a.file.size : 0; e.missing = this.assets && !onWeb(e.file) ? !a : !!this.lost[e.file];
    });
    return out;
  },
  missing() { return this.images().filter((e) => e.missing); },
  why(f) {
    if (!this.assets) return 'not found beside this editor';
    const all = Object.keys(this.assets), low = bare(f).toLowerCase(), last = low.split('/').pop();
    let hit = all.find((p) => p.toLowerCase() === low);
    if (hit) return 'the file is named ' + hit + ', and web sites treat capitals as different letters';
    hit = all.find((p) => p.split('/').pop().toLowerCase() === last);
    return hit ? 'not in the folder; did you mean ' + hit + '?' : 'not in the folder';
  },

  /* ---------- source ---------- */
  // the slide that holds the cursor
  slideAt(src) {
    const ta = this.taRef.current, n = ta.value.slice(0, ta.selectionStart).split('\n').length - 1;
    return Math.max(0, (src === undefined ? this.slides : window.Lecture.parse(src).slides).reduce((a, s, i) => (s.line <= n ? i : a), 0));
  },
  say(t) { this.setState({ status: t }); },
  replaceText(ta, value) {
    const old = ta.value;
    let a = 0, b = 0;
    while (a < old.length && a < value.length && old[a] === value[a]) a++;
    while (b < old.length - a && b < value.length - a && old[old.length - 1 - b] === value[value.length - 1 - b]) b++;
    if (old === value) return;
    const top = ta.scrollTop, text = value.slice(a, value.length - b), at = ta.selectionStart, keep = at <= a ? at : at >= old.length - b ? at + value.length - old.length : a;
    this.replacing = true;
    ta.focus({ preventScroll: true }); ta.setSelectionRange(a, old.length - b);
    document.execCommand(text ? 'insertText' : 'delete', false, text);
    if (ta.value !== value) ta.value = value;
    ta.setSelectionRange(keep, keep);
    ta.scrollTop = top; this.replacing = false;
  },
  withScale(src, k) {
    const line = '\\scale{' + k + '}', own = /^[ \t]*\\scale\{[^}]*\}/m, top = /^[ \t]*\\tangentdeck\{[^}]*\}/m;
    if (own.test(src)) return src.replace(own, () => line);
    return top.test(src) ? src.replace(top, (m) => m + '\n' + line) : line + '\n' + src;
  },
  // Change options in \cmd<..>[..]{..} and leave the rest of the line as written; null removes one.
  setOptions(text, change) {
    const m = text.match(/^(\s*\\[A-Za-z]+\*?\s*(?:<[^>]*>)?\s*)(?:\[((?:"[^"]*"|[^\]])*)\])?([\s\S]*)$/);
    if (!m) return text;
    const left = Object.assign({}, change), out = [];
    ((m[2] || '').match(/(?:"[^"]*"|[^,"])+/g) || []).forEach((p) => {
      const k = ((p.match(/^\s*(\w+)\s*=/) || [])[1] || '').toLowerCase();
      if (!(k in left)) { if (p.trim()) out.push(p.trim()); return; }
      if (left[k] !== null) out.push(k + '=' + left[k]);
      delete left[k];
    });
    const all = Object.keys(left).filter((k) => left[k] !== null).map((k) => k + '=' + left[k]).concat(out);
    return m[1] + (all.length ? '[' + all.join(', ') + ']' : '') + m[3];
  },
  setLine(n, text) { const l = this.live().split('\n'); l[n] = text; this.applyEdit(l.join('\n'), null); },

  /* ---------- pop-ups ---------- */
  // Head with a title and buttons, then the body.
  openDialog(o) {
    if (this.td) this.closeTheme();
    this.closeDialog();
    const d = this.dlg = Object.assign({ back: this.drawerHeight() }, o), host = this.dlgRef.current;
    if (d.back < 1000) this.setDrawer(true, 1080);
    host.innerHTML = '<div class="td" role="dialog" aria-label="' + html(o.title) + '" style="width:' + (o.width || 1760) + 'px"><div class="td-head"><span class="td-title">' + html(o.title) + '</span><span class="td-msg" role="status"></span><span class="td-sp"></span>' +
      (o.ok ? '<button type="button" class="td-btn td-btn--primary" data-act="ok">' + html(o.ok) + '</button>' : '') + '<button type="button" class="td-btn" data-act="close">' + (o.no || (o.ok ? 'Cancel' : 'Close')) + '</button></div>' + o.body + '</div>';
    const box = d.box = host.firstElementChild;
    box.style.maxHeight = (1080 - 168 - 24) + 'px';
    box.addEventListener('click', (e) => { const b = e.target.closest('[data-act]'); if (!b) return; if (b.dataset.act === 'close') this.closeDialog(); else if (!b.disabled) o.done(); });
    box.addEventListener('keydown', (e) => {
      if (e.key !== 'Tab') return;
      const f = Array.prototype.filter.call(box.querySelectorAll('button,input,select,textarea'), (x) => !x.disabled && x.offsetParent && x.tabIndex >= 0), a = f[0], z = f[f.length - 1];
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
    });
    return box;
  },
  closeDialog() {
    const d = this.dlg; if (!d) return;
    this.dlg = null;
    if (d.close) d.close();
    this.dlgRef.current.innerHTML = '';
    if (d.shut && this.state.editor) { this.toggleEditor(); return; }
    if (d.back < 1000 && this.state.editor) this.setDrawer(true, d.back);
    if (this.state.editor) this.taRef.current.focus({ preventScroll: true });
  },
  tell(text, bad) { const m = this.dlg && this.dlg.box.querySelector('.td-msg'); if (m) { m.textContent = text || ''; m.classList.toggle('td-err', !!bad); } },
  refresh() { clearTimeout(this.timer); const s = this.si; this.load(this.live(), s); },

  openProblems() {
    if (this.pending) this.refresh();
    const list = this.missing().map((e) => ({ s: e.slides[0] - 1, t: (e.font ? 'font: ' : 'slide ' + e.slides.join(', ') + ': ') + e.file + ' is missing (' + this.why(e.file) + ')' }))
      .concat((this.parsed ? this.parsed.warnings : []).map((w) => { const m = w.match(/^slide (\d+)/); return { s: m ? m[1] - 1 : 0, t: w }; }));
    const box = this.openDialog({ title: list.length ? 'Problems' : 'No problems found', width: 1300, body: '<div class="td-body"><ul class="td-list">' + list.map((p) => '<li><button type="button" data-s="' + p.s + '">' + html(p.t) + '</button></li>').join('') + '</ul>' + (list.length ? '<div class="td-ctl" style="margin-top:18px"><button type="button" class="td-btn" data-do="copyall">Copy all</button><span class="td-say">To keep, or to give to the assistant that wrote the deck</span></div>' : '<p>Every slide reads cleanly and every image was found.</p>') + '</div>' });
    box.addEventListener('click', (e) => {
      const b = e.target.closest('[data-s]'); if (b) { this.closeDialog(); this.navTo(+b.dataset.s); return; }
      if (e.target.closest('[data-do=copyall]')) this.copyOut('Problems that TangentDeck ' + window.Lecture.version + ' found in the deck “' + this.lectureName + '”:\n' + list.map((p) => '- ' + p.t).join('\n') + '\n', 'Copied ' + (list.length > 1 ? 'all ' + list.length + '.' : 'it.'), '.td-list');
    });
  },

  /* ---------- Insert ----------
     One group at a time, a search over all of them, and a picture of what each one makes. */
  openInsert() {
    const box = this.openDialog({ title: 'Insert', width: 1500, body: '<div class="td-ins"><div class="td-groupsel" role="group" aria-label="Kind"></div><div class="td-items" role="listbox" aria-label="Commands"></div><div class="td-demo"><div class="td-view td-mini"><div></div></div><pre class="td-code"></pre></div></div>', close: () => { if (this.demo) this.demo.destroy(); this.demo = null; } });
    const head = box.querySelector('.td-title'), q = document.createElement('input');
    q.className = 'td-find'; q.placeholder = 'Search: columns, theorem, link\u2026'; q.setAttribute('aria-label', 'Search commands'); q.spellcheck = false;
    head.after(q);
    const groups = INSERT.map((g) => g[0]), gs = box.querySelector('.td-groupsel'), list = box.querySelector('.td-items'), snip = this.snippets();
    let group = this.lastGroup || groups[0], items = [], at = 0;
    const show = (k) => {
      at = Math.max(0, Math.min(k, items.length - 1));
      list.querySelectorAll('[data-k]').forEach((b, i) => { b.setAttribute('aria-selected', i === at); if (i === at) b.scrollIntoView({ block: 'nearest' }); });
      const it = items[at], view = box.querySelector('.td-mini'), code = box.querySelector('.td-demo .td-code');
      if (this.demo) this.demo.destroy(); this.demo = null;
      code.textContent = it ? ((/^new(math)?command$/.test(it[0]) ? it[3] : snip[it[0]]) || '\\includegraphics[width=900, alt="\u2026"]{figures/name.svg}').replace('@', '').trim() : '';
      view.style.visibility = it && it[3] ? 'visible' : 'hidden';
      if (!it || !it[3]) return;
      const L = window.Lecture, p = L.parse('\\theme{' + (this.parsed.themes[this.parsed.theme.name] ? 'tangent' : this.parsed.theme.name) + '}\n' + (/^\\(titleslide|title|section)/.test(it[3]) ? it[3] : it[3].indexOf('\\slide[image') === 0 ? it[3] : it[3].indexOf('\\slide') === 0 ? it[3].replace('\\slide{', '\\slide[scale=1.7]{').replace('\\slide[valign', '\\slide[scale=1.7, valign') : '\\slide[scale=1.7]{}\n' + it[3])), s = p.slides[p.slides.length > 1 && /^\\title\{/.test(it[3]) ? 0 : 0];
      p.meta.themeColors = this.parsed.meta.themeColors;
      this.demo = L.mountSlide(view.firstElementChild, s, p.meta, { minFit: 0.4 }); this.demo.setStep(s.steps);
    };
    const fill = () => {
      const t = q.value.trim().toLowerCase();
      items = t ? INSERT.reduce((a, g) => a.concat(g[1]), []).filter((it, i, a) => a.findIndex((x) => x[0] === it[0]) === i && t.split(/\s+/).every((w) => (it[1] + ' ' + it[2] + ' ' + it[0] + ' ' + (snip[it[0]] || '')).toLowerCase().indexOf(w) >= 0))
        .map((it) => [it, (INSERT[0][1].indexOf(it) >= 0 ? 2 : 0) + (it[1].toLowerCase().indexOf(t) === 0 ? 3 : (' ' + it[1].toLowerCase()).indexOf(' ' + t) >= 0 ? 2 : 0)]).sort((a, b) => b[1] - a[1]).map((x) => x[0]) : INSERT[groups.indexOf(group)][1];
      gs.innerHTML = groups.map((g) => '<button type="button" class="td-gb" data-g="' + html(g) + '" aria-pressed="' + (!t && g === group) + '">' + html(g) + '</button>').join('');
      list.innerHTML = items.length ? items.map((it, i) => '<div class="td-it" role="option" data-k="' + i + '"><b>' + html(it[1]) + '</b><span>' + html(it[2]) + '</span></div>').join('') : '<p style="color:var(--td-soft);padding:0 12px">Nothing matches.</p>';
      show(0);
    };
    const take = () => { const it = items[at]; if (!it) return; this.closeDialog(); this.insertSnippet(it[0]); };
    q.addEventListener('input', fill);
    box.addEventListener('click', (e) => {
      const g = e.target.closest('[data-g]'), k = e.target.closest('[data-k]');
      if (g) { group = this.lastGroup = g.dataset.g; q.value = ''; fill(); q.focus(); }
      if (k) { at = +k.dataset.k; take(); }
    });
    list.addEventListener('mousemove', (e) => { const k = e.target.closest('[data-k]'); if (k && +k.dataset.k !== at) show(+k.dataset.k); });
    q.addEventListener('keydown', (e) => {
      const d = { ArrowDown: 1, ArrowUp: -1 }[e.key];
      if (d) { e.preventDefault(); show(at + d); }
      if (e.key === 'Enter') { e.preventDefault(); take(); }
      if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && !q.value) { e.preventDefault(); const n = groups.length; group = this.lastGroup = groups[(groups.indexOf(group) + (e.key === 'ArrowRight' ? 1 : n - 1)) % n]; fill(); }
    });
    fill(); q.focus();
  },

  /* ---------- Theme gallery ---------- */
  openThemes() {
    if (this.pending) this.refresh();
    const L = window.Lecture, T = L.themes, list = T.available(this.live()), ctrls = [], now = this.parsed.theme.name;
    const box = this.openDialog({ title: 'Theme', body: '<div class="td-body"><div class="td-themes">' + list.map((t) => '<button type="button" class="td-theme" data-t="' + html(t.name) + '" aria-pressed="' + (t.name === now) + '"><span class="td-view td-mini"><span></span></span><b>' + html(t.name) + '</b><span>' + html(t.about || (t.from === 'this lecture' ? 'Made in this deck' : 'From the themes folder')) + '</span></button>').join('') + '</div></div>', close: () => ctrls.forEach((c) => c.destroy()) });
    const b = document.createElement('button'); b.type = 'button'; b.className = 'td-btn'; b.textContent = 'Edit colors\u2026'; b.onclick = () => { this.closeDialog(); this.openTheme(); };
    const fb = document.createElement('button'); fb.type = 'button'; fb.className = 'td-btn'; fb.textContent = 'Fonts\u2026'; fb.onclick = () => this.openFonts();
    box.querySelector('[data-act=close]').before(fb, b);
    const demo = L.parse(THEME_DEMO);
    list.forEach((t, i) => {
      const meta = Object.assign({}, demo.meta, { themeColors: T.resolve(t.name, this.parsed.themes).colors });
      ctrls.push(L.mountSlide(box.querySelectorAll('.td-mini')[i].firstElementChild, demo.slides[0], meta, {}));
    });
    box.addEventListener('click', (e) => {
      const c = e.target.closest('[data-t]'); if (!c) return;
      this.applyEdit(this.withTheme(this.live(), c.dataset.t), null); this.refresh();
      box.querySelectorAll('[data-t]').forEach((x) => x.setAttribute('aria-pressed', x === c));
      this.tell('This deck now uses ' + c.dataset.t + '.');
    });
    (box.querySelector('[aria-pressed=true]') || b).focus();
  },
  withTheme(src, name) {
    return this.withLine(src, 'theme', name);
  },
  // Set a line of the preamble, such as \theme{...}, or add it after the others
  withLine(src, key, value) {
    const own = new RegExp('^[ \\t]*\\\\' + key + '\\{[^}]*\\}', 'm'), line = '\\' + key + '{' + value + '}';
    if (own.test(src)) return src.replace(own, () => line);
    const l = src.split('\n'); let at = -1;
    for (let i = 0; i < l.length; i++) {
      const t = l[i].trim();
      if (/^\\(titleslide|slide|frame|frametitle|section)\b/.test(t)) break;
      if (/^\\(tangentdeck|title|course|subtitle|author|date|copyright|footer|slidenumbers|progressbar|chevron|scale|timers|fonts|theme)\{/.test(t) || /^\\end\{(theme|font)\}/.test(t)) at = i;
    }
    l.splice(at + 1, 0, line); return l.join('\n');
  },
  // A new deck starts with the look and the standing lines of the one that is open.
  freshDeck() {
    let src = window.Lecture.starter;
    const own = this.live(), now = this.parsed && this.parsed.theme.name, T = window.Lecture.themes;
    ['course', 'author', 'copyright', 'footer', 'slidenumbers', 'progressbar', 'chevron', 'scale', 'timers', 'fonts'].forEach((k) => {
      const re = new RegExp('^[ \\t]*\\\\' + k + '\\{.*\\}[ \\t]*$', 'm'), m = own.match(re); if (!m) return;
      src = re.test(src) ? src.replace(re, () => m[0].trim()) : src.replace(/^\\theme\{/m, () => m[0].trim() + '\n\\theme{');
    });
    const faces = own.match(/^[ \t]*\\begin\{font\}[\s\S]*?^[ \t]*\\end\{font\}[ \t]*$/gm);
    if (faces) src = src.replace(/^\\theme\{/m, () => faces.join('\n') + '\n\\theme{');
    if (now && this.parsed.themes[now]) { const b = this.parsed.themes[now]; src = src.replace(/^\\theme\{[^}]*\}/m, () => T.blockText(now, b.base, T.resolve(now, this.parsed.themes).colors) + '\n\\theme{' + now + '}'); }
    else if (now) src = this.withTheme(src, now);
    return src;
  },

  /* ---------- Fonts ----------
     Three choices, kept in one line: \\fonts{text=Lato, title=Lato, code=Fira Code}. A font of the deck's own is a file in its
     folder, named in a font block, and travels inside the published page. */
  async readFonts() {
    const out = {};
    for (const e of this.images()) {
      const a = e.font && this.assets && this.assets[bare(e.file)]; if (!a) continue;
      out[e.file] = await new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(String(r.result).replace(/^data:[^;,]*/, 'data:font/' + e.file.split('.').pop().toLowerCase())); r.onerror = () => ok(''); r.readAsDataURL(a.file); });
    }
    return this.fontData = out;
  },
  // Font files in the open folder, sorted into families by their names: Lato-BoldItalic.woff2 is Lato, bold italic
  fontFamilies() {
    const fams = {};
    Object.keys(this.assets || {}).filter((p) => FONT.test(p)).sort().forEach((p) => {
      const b = p.split('/').pop().replace(/\.\w+$/, ''), m = b.match(/^([^-_[]+)[-_[]?(.*)$/), tail = m ? m[2].toLowerCase() : '', it = /ital|obliq/.test(tail) ? 'italic' : '';
      const face = /variable|wght|\]/.test(tail) ? 'variable' + it : /bold/.test(tail) && !/extra|ultra/.test(tail) ? 'bold' + it : !tail || /regular|book|roman/.test(tail) || /^(italic|oblique)$/.test(tail) ? it || 'regular' : '';
      if (!face) return;
      const name = m[1].replace(/([a-z])([A-Z0-9])/g, '$1 $2').trim(), f = fams[name] = fams[name] || {};
      if (!f[face] || /woff2$/i.test(p) && !/woff2$/i.test(f[face]) || /[-_]bold/i.test(b) && /semi|demi/i.test(f[face])) f[face] = p;
    });
    return fams;
  },
  // Is this font on the computer? Its letters would then differ in width from at least one plain font.
  onComputer(n) {
    const c = document.createElement('canvas').getContext('2d'), t = 'mmmMWWliIQ@#1234567890'; n = n.replace(/["'\\]/g, '');
    return ['serif', 'sans-serif', 'monospace'].some((g) => { c.font = '80px ' + g; const a = c.measureText(t).width; c.font = '80px "' + n + '", ' + g; return Math.abs(c.measureText(t).width - a) > 0.5; });
  },
  withFonts(src, pick, fams) {
    const have = window.Lecture.parse(src).meta.fonts;
    const parts = ['text', 'title', 'code'].filter((k) => pick[k]).map((k) => k + '=' + pick[k].replace(/[{},="]/g, ' ').trim());
    if (parts.length) src = this.withLine(src, 'fonts', parts.join(', ')); else src = src.replace(/^[ \t]*\\fonts\{[^}]*\}[ \t]*\n?/m, '');
    const add = ['text', 'title', 'code'].map((k) => pick[k]).filter((n, i, a) => n && fams[n] && !have[n] && a.indexOf(n) === i);
    if (add.length) src = src.replace(/^[ \t]*\\fonts\{/m, (m) => add.map((n) => '\\begin{font}{' + n + '}\n' + Object.keys(fams[n]).map((f) => f + ' = ' + fams[n][f]).join('\n') + '\n\\end{font}\n').join('') + m);
    return src;
  },
  async addFonts(files) {
    const list = Array.prototype.filter.call(files, (f) => FONT.test(f.name)); if (!list.length) return;
    if (!this.folder) { this.say('A font file has to be in the deck\u2019s folder. ' + (window.showDirectoryPicker ? 'Open the folder under Files, then add the font again.' : 'Put it there, then open the folder again.')); return; }
    for (const f of list) await this.writeFile('fonts/' + f.name, f);
    this.setAssets(await this.scan()); if (!this.state.editor) this.toggleEditor();
    this.openFonts(); this.tell('Copied ' + list.map((f) => f.name).join(', ') + ' into the fonts folder. Choose it below.');
  },
  openFonts() {
    if (this.pending) this.refresh();
    const L = window.Lecture, start = this.live(), have = this.parsed.meta.fonts, fams = this.fontFamilies(), own = Object.keys(fams).concat(Object.keys(have)).filter((n, i, a) => a.indexOf(n) === i);
    const line = L.options((start.match(/^[ \t]*\\fonts\{([^}]*)\}/m) || [])[1] || '').kv, pick = { text: line.text || '', title: line.title || '', code: line.code || '' };
    const known = (n) => !n || L.ownFonts.indexOf(n) >= 0 || own.indexOf(n) >= 0;
    const names = { text: ['Text', 'Everything you read'], title: ['Titles', 'Slide titles, sections, and headings'], code: ['Code and labels', 'Code, small labels, and figures'] };
    const field = (k) => '<div class="td-fld" data-f="' + k + '"><span>' + names[k][0] + '</span><div class="td-ctl"><select aria-label="' + names[k][0] + '"><option value="">' + (k === 'title' ? 'Same as the text, or the theme\u2019s' : 'The theme\u2019s own') + '</option><optgroup label="Comes with TangentDeck">' + L.ownFonts.map((n) => '<option>' + html(n) + '</option>').join('') + '</optgroup>' +
      (own.length ? '<optgroup label="In this deck\u2019s folder">' + own.map((n) => '<option>' + html(n) + '</option>').join('') + '</optgroup>' : '') + '<option value="?">On this computer\u2026</option></select><input hidden spellcheck="false" placeholder="Name of the font" aria-label="Name of the font for ' + names[k][0].toLowerCase() + '" style="height:42px;flex:1;min-width:0"></div><p class="td-note" style="margin-top:6px">' + names[k][1] + '</p></div>';
    const box = this.openDialog({
      title: 'Fonts', ok: 'Use these', width: 1500, close: () => { if (this.demo) this.demo.destroy(); this.demo = null; },
      done: () => { const src = this.withFonts(this.live(), pick, fams); this.closeDialog(); this.applyEdit(src, null); this.refresh(); },
      body: '<div class="td-img"><div class="td-l">' + field('text') + field('title') + field('code') + '<p id="ft-say" class="td-note" role="status" style="font-size:16px"></p>' +
        '<div class="td-ctl"><button type="button" class="td-btn" id="ft-add">Add font files\u2026</button></div><p class="td-note" style="font-size:16px">A font in the deck\u2019s folder goes inside the published page, so every reader sees it. A font on this computer shows only where it is installed; elsewhere the built-in font takes its place. Formulas keep their own fonts.</p></div>' +
        '<div style="flex:0 0 760px"><div class="td-view" id="ft-view" style="width:760px;height:428px"><div style="transform:scale(.39583)"></div></div></div></div>'
    });
    const draw = () => {
      if (this.demo) this.demo.destroy(); this.demo = null;
      const p = L.parse(this.withFonts(start, pick, fams).split(/^[ \t]*\\(?:titleslide|slide|section|frame)\b/m)[0] + '\n\\slide[scale=1.5]{A Title for the Slide}\n\\begin{columns}[1 1]\nText in the \\textbf{bold} and \\emph{italic} styles, with a formula $f(x)=x^2+1$\n\\heading{A heading}\n\\begin{itemize}\n\\item Quick wafting zephyrs vex bold Jim\n\\end{itemize}\n\\columnbreak\n\\begin{code}[python, numbers]\nfor k in range(3):\n    print(k, "O0 l1")\n\\end{code}\n\\begin{definition}{A box}\nIts label is in the second font\n\\end{definition}\n\\end{columns}');
      this.demo = L.mountSlide(box.querySelector('#ft-view').firstElementChild, p.slides[p.slides.length - 1], p.meta, { minFit: 0.4 });
      const gone = ['text', 'title', 'code'].map((k) => pick[k]).filter((n) => n && !known(n)), no = gone.filter((n) => !this.onComputer(n)), say = box.querySelector('#ft-say');
      say.textContent = no.length ? no.join(' and ') + (no.length > 1 ? ' are' : ' is') + ' not on this computer.' : gone.length ? gone.join(' and ') + ' found on this computer.' : ''; say.style.color = no.length ? '#A00000' : '#125A56';
    };
    box.querySelectorAll('[data-f]').forEach((f) => {
      const k = f.dataset.f, s = f.querySelector('select'), i = f.querySelector('input'), show = () => { i.hidden = s.value !== '?'; };
      s.value = known(pick[k]) ? pick[k] : '?'; if (s.value === '?') i.value = pick[k]; show();
      s.addEventListener('change', () => { show(); pick[k] = s.value === '?' ? i.value.trim() : s.value; if (s.value === '?') i.focus(); draw(); });
      i.addEventListener('input', () => { pick[k] = i.value.trim(); clearTimeout(this.ftWait); this.ftWait = setTimeout(draw, 250); });
    });
    box.querySelector('#ft-add').onclick = () => {
      if (!this.folder) { this.tell(window.showDirectoryPicker ? 'First open the deck\u2019s folder under Files. The font is kept there.' : 'Put the font files in the deck\u2019s folder, then open the folder under Files.', true); return; }
      const i = document.createElement('input'); i.type = 'file'; i.multiple = true; i.accept = '.woff2,.woff,.ttf,.otf'; i.onchange = () => this.addFonts(i.files); i.click();
    };
    draw(); box.querySelector('select').focus();
  },

  /* ---------- Image ----------
     Works on a copy of the source, and shows the whole slide: click any image on it to edit that one. */
  imageLines(src) { // every image and the source line it is written on
    const l = src.split('\n').map((t, i) => (/^\s*\\includegraphics\b.*\}\s*$/.test(t) ? t.replace(/\{([^{}]*)\}\s*$/, '{$1#line' + i + '}') : t)), L = window.Lecture;
    const real = L.graphics(L.parse(src));
    return L.graphics(L.parse(l.join('\n'))).map((g, k) => ({ line: +(g.file.match(/#line(\d+)$/) || [0, -1])[1], g: real[k] }));
  },
  graphicAt(src, line) { const e = this.imageLines(src).find((x) => x.line === line); return e ? e.g : null; },
  openImage(file, fresh) {
    if (this.pending) this.refresh();
    const ta = this.taRef.current, src = this.live(), line = src.slice(0, ta.selectionStart).split('\n').length - 1;
    const have = this.imageLines(src), here = have.find((e) => e.line === line), on = have.filter((e) => e.g.slide === this.si);
    const I = this.im = { src: src, start: src, si: here ? here.g.slide : this.si, line0: line, ctrl: null };
    const list = this.assets ? Object.keys(this.assets).filter((p) => IMAGE.test(p)).sort((a, c) => a.localeCompare(c, undefined, { numeric: true })) : this.images().filter((e) => !e.font).map((e) => e.file).filter((p, i, a) => a.indexOf(p) === i);
    const used = {}; this.images().forEach((e) => { used[bare(e.file)] = 1; });
    const box = this.openDialog({
      title: 'Images on this slide', ok: 'Done', done: () => this.finishImages(), close: () => { if (I.ctrl) I.ctrl.destroy(); this.im = null; },
      body: '<div class="td-img"><div class="td-l"><div class="td-pics">' + list.map((p) => '<button type="button" class="td-pic" data-f="' + html(p) + '"><img src="' + html(this.fileURL(p)) + '" alt="" loading="lazy">' + html(p) + ' <small>' + (this.assets ? size(this.assets[p].file.size) : '') + (used[p] ? ' in use' : '') + '</small></button>').join('') + '</div>' +
        (this.assets ? (list.length ? '' : '<span style="color:var(--td-soft)">No SVG, PNG, JPEG, GIF, or WebP files in this folder.</span>') : '<div class="td-ctl"><button type="button" class="td-btn" data-folder>Open folder</button><span style="color:var(--td-soft)">to pick from its images</span></div>') +
        '<label class="td-fld"><span>File</span><input id="im-file" spellcheck="false" autocomplete="off" placeholder="figures/name.svg"></label>' +
        '<label class="td-fld"><span>Description, for screen readers and the PDF</span><textarea id="im-alt" rows="3"></textarea></label><label class="td-check"><input type="checkbox" id="im-deco"> Decoration only, no description needed</label>' +
        '<label class="td-fld"><span>Caption (optional)</span><input id="im-cap" spellcheck="false"></label><pre class="td-code" id="im-code" style="white-space:pre-wrap;"></pre></div>' +
        '<div class="td-r"><div class="td-ctl td-tabs" id="im-tabs"></div><div class="td-view td-edit"><div></div><div class="td-line" id="im-v" style="width:1px;top:0;bottom:0;left:500px"></div><div class="td-line" id="im-h" style="height:1px;left:0;right:0;top:281px"></div><div class="td-sel"><span class="td-size"></span><button type="button" class="td-grip" tabindex="-1" aria-label="Drag to resize"></button></div></div>' +
        '<div class="td-ctl" id="im-ctl"><div class="td-seg" role="group" aria-label="Position">' + [['left', 'Left'], ['center', 'Center'], ['right', 'Right'], ['free', 'Anywhere']].map((p) => '<button type="button" class="td-btn" data-pos="' + p[0] + '">' + p[1] + '</button>').join('') + '</div><label class="td-ctl">Width <input type="number" id="im-w" min="40" max="1920" step="10"></label><button type="button" class="td-btn" data-remove>Remove</button><span id="im-note" style="color:var(--td-soft)"></span></div>' +
        '<div class="td-ctl" id="im-steps"><label class="td-ctl">Appears <select id="im-from"></select></label><label class="td-ctl">Disappears <select id="im-to"></select></label></div>' +
        '<div class="td-ctl" id="im-look"><span>Preview at</span><div class="td-seg" role="group" aria-label="Preview at step"></div></div></div></div>'
    });
    const q = (s) => box.querySelector(s);
    box.addEventListener('click', (e) => {
      const f = e.target.closest('[data-f]'), p = e.target.closest('[data-pos]'), t = e.target.closest('[data-tab]'), g = e.target.closest('.td-edit [data-graphic]');
      if (f) { I.file = q('#im-file').value = f.dataset.f; I.dirty = true; this.sizeImage(true); }
      if (p && I.file) { I.dirty = true; this.placeImage(p.dataset.pos); }
      if (t && t.dataset.tab !== String(this.imageNow())) this.pickImage(t.dataset.tab === 'new' ? null : +t.dataset.tab);
      if (g) { const e2 = this.imageLines(this.imageSource()).find((x) => x.g.index === +g.dataset.graphic); if (e2 && e2.line !== this.imageNow()) this.pickImage(e2.line); }
      const lk = e.target.closest('[data-look]'); if (lk) { I.look = +lk.dataset.look; this.lookImage(); }
      if (e.target.closest('[data-remove]')) this.removeImage();
      if (e.target.closest('[data-folder]')) { this.closeDialog(); this.openFolder(); }
    });
    box.addEventListener('input', (e) => {
      const el = e.target; I.dirty = true;
      if (el.id === 'im-from' || el.id === 'im-to') this.stepImage(q('#im-from').value, q('#im-to').value, el.id === 'im-to');
      if (el.id === 'im-file') { I.file = el.value.trim(); this.sizeImage(true); }
      if (el.id === 'im-alt') { I.alt = el.value; this.tell(''); this.imageCode(); }
      if (el.id === 'im-cap') { I.cap = el.value; this.drawImage(); }
      if (el.id === 'im-deco') { I.deco = el.checked; q('#im-alt').disabled = I.deco; this.tell(''); this.imageCode(); }
      if (el.id === 'im-w' && +el.value >= 40) { I.width = String(Math.min(1920, Math.round(+el.value))); this.drawImage(); }
    });
    const sel = q('.td-sel'), S = 1000 / 1920;
    const drag = (el, begin) => el.addEventListener('pointerdown', (e) => {
      const im = this.imageEl(); if (!im) return;
      const go = begin(e, im); if (!go) return;
      e.preventDefault(); e.stopPropagation(); el.setPointerCapture(e.pointerId);
      const k = q('.td-edit').getBoundingClientRect().width / 1002, x = e.clientX, y = e.clientY; // on-screen size of one pop-up pixel
      const mv = (ev) => { I.dirty = true; go((ev.clientX - x) / k / S, (ev.clientY - y) / k / S); this.boxImage(); };
      const up = () => { ['pointermove', 'pointerup', 'pointercancel'].forEach((n) => el.removeEventListener(n, n === 'pointermove' ? mv : up)); q('#im-v').style.display = q('#im-h').style.display = 'none'; this.drawImage(); };
      el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    });
    drag(q('.td-grip'), (e, im) => {
      const w0 = im.offsetWidth, r = I.pos === 'center' ? 2 : I.pos === 'right' ? -1 : 1, fit = this.imageBox().w / (w0 || 1);
      return (dx) => { I.width = String(Math.max(40, Math.min(1920, Math.round((w0 + r * dx / fit) / 10) * 10))); im.style.width = I.width + 'px'; im.style.height = ''; };
    });
    // Dragging an image that sits in the text lifts it out: it becomes placed "Anywhere".
    drag(sel, (e, im) => {
      if (e.target.classList.contains('td-grip')) return null;
      const b0 = this.imageBox(); let at = I.at, lifted = I.pos === 'free';
      return (dx, dy) => {
        if (!lifted) { if (Math.abs(dx) + Math.abs(dy) < 16) return; lifted = true; this.placeImage('free'); at = I.at; }
        const cx = Math.abs(at[0] + dx + b0.w / 2 - 960) < 14, cy = Math.abs(at[1] + dy + b0.h / 2 - 540) < 14;
        I.at = [cx ? Math.round(960 - b0.w / 2) : Math.round((at[0] + dx) / 10) * 10, cy ? Math.round(540 - b0.h / 2) : Math.round((at[1] + dy) / 10) * 10];
        q('#im-v').style.display = cx ? 'block' : 'none'; q('#im-h').style.display = cy ? 'block' : 'none';
        const f = this.imageEl().parentNode; f.style.left = I.at[0] + 'px'; f.style.top = I.at[1] + 'px';
      };
    });
    this.pickImage(typeof file === 'string' || fresh ? null : here ? here.line : on.length ? on[0].line : null, typeof file === 'string' ? file : '');
  },
  // Start working on the image written on a line, or on a new one (line null).
  pickImage(line, file) {
    const I = this.im, box = this.dlg.box, q = (s) => box.querySelector(s);
    if (I.ready && !this.commitImage()) return;
    I.ready = true;
    const g = line === null ? null : this.graphicAt(I.src, line), b = g && g.block;
    Object.assign(I, { edit: !!g, dirty: !!file, file: b ? b.file : file || '', alt: b ? b.alt || '' : '', deco: !!b && b.alt === '', cap: b ? b.caption : '', spec: g ? this.specOf(I.src.split('\n')[line]) : '', look: null, pos: b ? (b.at ? 'free' : b.align) : 'center', at: b && b.at, width: b ? b.width.replace('px', '') : '' });
    I.line = g ? line : this.imageSpot(I.src, I.line0, I.si);
    q('#im-file').value = I.file; q('#im-alt').value = I.alt; q('#im-deco').checked = I.deco; q('#im-cap').value = I.cap; q('#im-alt').disabled = I.deco;
    this.tell(g ? '' : 'New image: choose a file.');
    this.sizeImage(!g && !!I.file);
    (g || I.file ? q('#im-alt') : q('.td-pic') || q('#im-file')).focus({ preventScroll: true });
  },
  // its line in the source being drawn, which is also its line once written; or 'new' before a file is chosen
  imageNow() { const I = this.im; return I.edit ? I.line : I.file ? I.line + 1 : 'new'; },
  readyImage() { const I = this.im; return !!I.file && (I.deco || !!I.alt.trim()); },
  // Write the current image into the working copy. False when something is missing.
  commitImage() {
    const I = this.im, q = (s) => this.dlg.box.querySelector(s);
    if (!I.dirty || !I.edit && !I.file) return true;
    if (!I.file) { this.tell('Choose an image, or type its path.', true); q('#im-file').focus(); return false; }
    if (!this.readyImage()) { this.tell('Describe the image, or mark it as decoration.', true); q('#im-alt').focus(); return false; }
    I.src = this.imageSource(); if (!I.edit) { I.edit = true; I.line++; I.line0 = I.line; }
    I.dirty = false; return true;
  },
  removeImage() {
    const I = this.im;
    if (I.edit) { const l = I.src.split('\n'); l.splice(I.line, 1); I.src = l.join('\n'); }
    I.ready = false;
    const left = this.imageLines(I.src).filter((e) => e.g.slide === I.si);
    this.pickImage(left.length ? left[0].line : null);
  },
  finishImages() {
    const I = this.im;
    if (!this.commitImage()) return;
    const src = I.src, line = I.edit ? I.line : I.line0, si = I.si, same = src === I.start;
    this.closeDialog(); if (same) return;
    this.applyEdit(src, src.split('\n').slice(0, line + 1).join('\n').length); this.si = si; this.refresh();
  },
  // A new image goes below the line with the cursor, or below the list, table, or formula around it.
  imageSpot(src, line, si) {
    const lines = src.split('\n'), sl = this.parsed.slides, a = sl[si] ? sl[si].line : 0, end = sl[si + 1] ? sl[si + 1].line : lines.length;
    let at = line > a && line < end ? line : end - 1;
    const IN = /^\\begin\{(itemize|enumerate|align\*?|equation|gather|table|tabular|plot|js)\}/, stack = [];
    for (let i = a; i <= at; i++) { const t = lines[i].trim(); if (IN.test(t)) stack.push(i); else if (/^\\end\{(itemize|enumerate|align\*?|equation|gather|table|tabular|plot|js)\}/.test(t) && i < at) stack.pop(); }
    if (stack.length) { while (at < end - 1 && !/^\\end\{(itemize|enumerate|align\*?|equation|gather|table|tabular|plot|js)\}/.test(lines[at].trim())) at++; }
    while (at > a && !lines[at].trim()) at--;
    return at;
  },
  imageLine() {
    const I = this.im, quote = (s) => '"' + s.replace(/(^|[\s([])"/g, '$1\u201c').replace(/"/g, '\u201d').replace(/\s*\n\s*/g, ' ').trim() + '"';
    const was = I.edit ? I.src.split('\n')[I.line].replace(/\{[^{}]*\}\s*$/, () => '{' + I.file + '}') : '\\includegraphics{' + I.file + '}';
    const base = this.specOf(was) === I.spec ? was : was.replace(/^(\s*\\includegraphics)\s*(?:<[^>]*>)?/, (m, c) => c + (I.spec ? '<' + I.spec + '>' : ''));
    return this.setOptions(base, Object.assign(I.width ? { width: I.width, height: null } : {}, { align: /left|right/.test(I.pos) ? I.pos : null, at: I.pos === 'free' && I.at ? I.at.map(Math.round).join(':') : null, alt: quote(I.deco ? '' : I.alt), caption: I.cap.trim() ? quote(I.cap) : null }));
  },
  imageSource() {
    const I = this.im, l = I.src.split('\n');
    if (!I.file || I.edit && !I.dirty) return I.src;
    if (I.edit) l[I.line] = this.imageLine(); else l.splice(I.line + 1, 0, this.imageLine());
    return l.join('\n');
  },
  /* When it shows. No range: it comes with the text above it. <2-> from step 2 on, <1-3> for steps 1 to 3. */
  specOf(line) { return ((line.match(/^\s*\\includegraphics\s*<([^>]*)>/) || [])[1] || '').trim(); },
  // The slide's steps without this image's own range: where unmarked content is by now, and the last step
  imageSteps() {
    const I = this.im, keep = I.spec, L = window.Lecture, dirty = I.dirty;
    I.spec = ''; I.dirty = true; const src = this.imageSource(); I.spec = keep; I.dirty = dirty;
    const g = this.graphicAt(src, I.edit ? I.line : I.line + 1), p = L.parse(src), sl = p.slides[Math.min(I.si, p.slides.length - 1)];
    return { own: g ? g.block.from : 0, last: sl.steps };
  },
  stepImage(from, to, chosenTo) {
    const I = this.im, own = this.imageSteps().own, a = from === '' ? own : +from;
    let b = to === '' ? Infinity : +to - 1;
    if (b < a) b = Infinity;
    I.spec = b < Infinity ? (a === b ? String(a) : a + '-' + b) : from === '' ? '' : a + '-';
    I.look = chosenTo && b < Infinity ? b + 1 : a; this.drawImage();
  },
  // The two menus and the row of steps, redrawn with the slide
  stepMenus() {
    const I = this.im, box = this.dlg.box, q = (s) => box.querySelector(s), on = !!I.node;
    q('#im-steps').style.visibility = q('#im-look').style.visibility = on ? '' : 'hidden';
    if (!on) return;
    const S = this.imageSteps(), b = I.node.block, a = b.from, z = b.to, top = S.last + 1, opt = (v, t, sel) => '<option value="' + v + '"' + (sel ? ' selected' : '') + '>' + t + '</option>';
    const name = (k) => (k === 0 ? 'when the slide opens' : 'at step ' + k + (k > S.last ? ', a new one' : '')), F = [], T = [opt('', 'never', z === Infinity)];
    F.push(opt('', 'with the text above it (' + (S.own ? 'step ' + S.own : 'start') + ')', !I.spec));
    for (let k = 0; k <= Math.max(top, I.spec ? a : 0); k++) F.push(opt(k, name(k), I.spec && k === a));
    for (let k = a + 1; k <= Math.max(top, isFinite(z) ? z + 1 : 0); k++) T.push(opt(k, name(k), k === z + 1));
    q('#im-from').innerHTML = F.join(''); q('#im-to').innerHTML = T.join('');
    const n = I.steps, row = []; for (let k = 0; k <= n; k++) row.push('<button type="button" class="td-btn' + (k >= a && k <= z ? ' td-seen' : '') + '" data-look="' + k + '" aria-label="' + (k ? 'Step ' + k : 'Start') + (k >= a && k <= z ? ', image shown' : ', image hidden') + '">' + (k || 'start') + '</button>');
    q('#im-look .td-seg').innerHTML = row.join('');
  },
  lookImage() {
    const I = this.im, box = this.dlg.box, b = I.node && I.node.block;
    if (I.look === null || I.look > I.steps) I.look = b ? Math.max(b.from, Math.min(I.steps, b.to)) : I.steps;
    I.ctrl.setStep(I.look); I.gone = !!b && (I.look < b.from || I.look > b.to);
    box.querySelectorAll('[data-look]').forEach((x) => x.setAttribute('aria-pressed', +x.dataset.look === I.look));
    this.boxImage();
  },
  imageCode() { const c = this.dlg.box.querySelector('#im-code'); c.textContent = this.im.file ? this.imageLine().trim() : ''; },
  // Learn the file's shape, then start at a size that fits the slide
  sizeImage(fresh) {
    const I = this.im, key = bare(I.file), box = this.dlg.box;
    box.querySelectorAll('[data-f]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.f === key));
    const go = () => { const d = this.dims[key]; if (this.im !== I || bare(I.file) !== key) return; if (fresh && d && !I.edit) I.width = String(Math.round(Math.min(1100, 600 * d[0] / d[1]) / 10) * 10); if (fresh && I.pos === 'free' && !I.edit) I.at = null; this.drawImage(); };
    if (!key || this.dims[key]) return go();
    const p = new Image(); p.onload = () => { this.dims[key] = [p.naturalWidth || 800, p.naturalHeight || 600]; go(); }; p.onerror = go; p.src = this.fileURL(I.file);
  },
  placeImage(v) {
    const I = this.im, im = this.imageEl();
    if (v === 'free' && I.pos !== 'free' && im) { const b = this.imageBox(); I.at = [Math.round(b.x / 10) * 10, Math.round(b.y / 10) * 10]; I.width = String(Math.round(b.w / 10) * 10); }
    if (v === 'free' && !I.at) I.at = [600, 300];
    I.pos = v; this.drawImage();
  },
  imageEl() { const f = this.im.node && this.dlg.box.querySelector('[data-graphic="' + this.im.node.index + '"]'); return f && (f.querySelector('img') || f.querySelector('.lec-missing')); },
  imageBox() {
    const s = this.dlg.box.querySelector('.td-view').firstElementChild.getBoundingClientRect(), r = this.imageEl().getBoundingClientRect(), k = s.width / 1920;
    return { x: (r.left - s.left) / k, y: (r.top - s.top) / k, w: r.width / k, h: r.height / k };
  },
  drawImage() {
    const I = this.im, L = window.Lecture, box = this.dlg.box, view = box.querySelector('.td-view').firstElementChild;
    if (I.pos === 'free' && !I.at) { const d = this.dims[bare(I.file)] || [4, 3], w = +I.width || 600; I.at = [Math.round(960 - w / 2), Math.round(540 - w * d[1] / d[0] / 2)]; }
    const src = this.imageSource(), p = L.parse(src), slide = p.slides[Math.min(I.si, p.slides.length - 1)];
    I.node = I.file ? this.graphicAt(src, I.edit ? I.line : I.line + 1) : null;
    if (I.ctrl) I.ctrl.destroy();
    I.ctrl = L.mountSlide(view, slide, p.meta, { onFit: (k, scrolls) => { if (this.im !== I) return; box.querySelector('#im-note').textContent = scrolls ? 'Too tall: this slide would scroll' : ''; box.querySelector('#im-note').className = scrolls ? 'td-bad' : ''; this.boxImage(); }, onImage: () => requestAnimationFrame(() => this.im === I && this.boxImage()) });
    I.steps = slide.steps; this.stepMenus();
    box.querySelectorAll('[data-pos]').forEach((b) => b.setAttribute('aria-pressed', !!I.file && b.dataset.pos === I.pos));
    box.querySelector('#im-ctl').style.visibility = I.file ? '' : 'hidden';
    const all = this.imageLines(src).filter((e) => e.g.slide === I.si), now = this.imageNow();
    box.querySelector('#im-tabs').innerHTML = all.map((e) => '<button type="button" class="td-btn" data-tab="' + e.line + '" aria-pressed="' + (e.line === now) + '">' + html(e.g.file.split('/').pop()) + '</button>').join('') + '<button type="button" class="td-btn" data-tab="new" aria-pressed="' + (now === 'new') + '">+ New image</button>';
    this.imageCode(); this.lookImage(); requestAnimationFrame(() => this.im === I && this.boxImage());
  },
  boxImage() {
    const el = this.dlg.box.querySelector('.td-sel'), im = this.imageEl();
    if (!im) { el.style.display = 'none'; return; }
    const b = this.imageBox(), S = 1000 / 1920, w = this.dlg.box.querySelector('#im-w'), tag = el.firstElementChild;
    el.style.display = 'block'; el.style.left = b.x * S - 3 + 'px'; el.style.top = b.y * S - 3 + 'px'; el.style.width = b.w * S + 'px'; el.style.height = b.h * S + 'px';
    el.classList.toggle('td-free', this.im.pos === 'free'); tag.classList.toggle('td-in', b.y * S < 36); el.classList.toggle('td-gone', !!this.im.gone);
    tag.textContent = this.im.gone ? 'hidden at this step' : im.offsetWidth + ' \u00d7 ' + im.offsetHeight + (this.im.pos === 'free' ? ' at ' + this.im.at.map(Math.round).join(':') : '');
    if (document.activeElement !== w) w.value = im.offsetWidth;
  },

  /* ---------- Save PDF ---------- */
  openPdf() {
    if (this.pending) this.refresh();
    const L = window.Lecture, title = (s) => (s.kind === 'title' ? words(this.meta.title) || 'Title slide' : words(s.title) || 'Untitled slide');
    const box = this.openDialog({
      title: 'Save PDF', ok: 'Save PDF', width: 1200, done: () => this.savePdf(),
      body: '<div class="td-body"><label class="td-ctl" style="margin-bottom:14px">Paper <select id="pdf-paper">' + Object.keys(L.papers).map((k) => '<option value="' + k + '"' + (k === this.paper() ? ' selected' : '') + '>' + L.papers[k][0] + '</option>').join('') + '</select></label><p>One page per slide, at its last step. Uncheck a slide to leave it out; the source remembers it as pdf=off.</p><ul class="td-list">' + this.slides.map((s, i) => '<li><label><span class="td-n">' + (i + 1) + '</span><input type="checkbox" data-i="' + i + '"' + (L.inPDF(s) ? ' checked' : '') + '><span class="' + (L.inPDF(s) ? '' : 'td-off') + '">' + html(title(s)) + '</span></label></li>').join('') + '</ul></div>'
    });
    const count = () => {
      const n = this.slides.filter(L.inPDF).length, miss = this.missing().length, ok = box.querySelector('[data-act=ok]');
      ok.textContent = 'Save PDF, ' + n + (n === 1 ? ' page' : ' pages'); ok.disabled = !n;
      this.tell(miss ? miss + (miss > 1 ? ' images are' : ' image is') + ' missing and will print as a box.' : /Chrome|Edg/.test(navigator.userAgent) ? 'Choose \u201cSave as PDF\u201d in the print window.' : 'Use Chrome or Edge for a PDF that screen readers can follow.', miss);
    };
    box.addEventListener('change', (e) => {
      if (e.target.id === 'pdf-paper') { this.paperName = e.target.value; try { localStorage.setItem('td-paper', this.paperName); } catch (err) { } return; }
      const el = e.target, i = +el.dataset.i, n = this.slides[i].line, t = this.live().split('\n')[n];
      if (!/^\s*\\(slide|frame|frametitle|section|titleslide)\b/.test(t)) { el.checked = true; this.tell('That slide has no \\slide line to mark.', true); return; }
      this.setLine(n, this.setOptions(t, { pdf: el.checked ? null : 'off' }));
      this.parsed = L.parse(this.live()); this.slides = this.parsed.slides;
      el.nextElementSibling.className = el.checked ? '' : 'td-off'; el.focus({ preventScroll: true }); count();
    });
    count(); box.querySelector('[data-act=ok]').focus();
  },
  paper() { let k = this.paperName; try { k = k || localStorage.getItem('td-paper'); } catch (e) { } return window.Lecture.papers[k] ? k : 'letter'; },
  // Formulas in words, from Speech Rule Engine, loaded the first time a PDF is made
  speech() {
    if (this.speaker) return this.speaker;
    const text = (id) => { const e = document.getElementById(id); return e ? e.textContent : ''; };
    return this.speaker = new Promise((ok) => {
      if (!text('sre-js')) return ok(null);
      const custom = (loc) => Promise.resolve(text('sre-' + loc));
      window.SREfeature = { custom: custom };
      const s = document.createElement('script'); s.textContent = text('sre-js'); document.head.appendChild(s);
      const R = window.SRE; if (!R) return ok(null);
      R.setupEngine({ locale: 'en', domain: 'clearspeak', modality: 'speech', custom: custom }).then(() => R.engineReady()).then(() => {
        const memo = {};
        ok((mml, tex) => {
          if (tex in memo) return memo[tex];
          let w = '';
          try { w = R.toSpeech(mml.replace(/<annotation[\s\S]*?<\/annotation>/g, '').replace(/<mspace[^>]*>(<\/mspace>)?/g, '').replace(/ mathvariant="normal"/g, '').replace(/&nbsp;/g, '\u00a0')); } catch (e) { }
          return memo[tex] = w.replace(/\bopen paren\b/g, 'open parenthesis').replace(/\bclose paren\b/g, 'close parenthesis');
        });
      }).catch(() => ok(null));
    });
  },
  async buildPdf() {
    const speak = await this.speech();
    let host = document.getElementById('print');
    if (!host) { host = document.createElement('div'); host.id = 'print'; document.body.appendChild(host); }
    document.body.classList.add('printing');
    window.Lecture.setScale(this.scaleValue());
    this.job = window.Lecture.printPages(window.Lecture.parse(this.live()), host, { speak: speak, paper: this.paper() }); await this.job.ready;
    this.pageTitle = document.title; document.title = words(this.meta.title) || this.lectureName;
    return this.job;
  },
  async savePdf() {
    this.dlg.box.querySelector('[data-act=ok]').disabled = true; this.tell('Preparing pages\u2026');
    await new Promise((r) => setTimeout(r, 40));
    await this.buildPdf(); this.closeDialog(); window.print();
  },
  donePdf() { if (!this.job) return; this.job.destroy(); this.job = null; document.body.classList.remove('printing'); document.title = this.pageTitle; },

  /* ---------- Publish and Save to file ---------- */
  // The built-in fonts a deck needs, as a test for one @font-face rule. When in doubt the answer is yes.
  // Every slide is written out, hidden, and each piece of it is asked for its font. Canvases are covered by hand below.
  fontsInUse(src) {
    const L = window.Lecture, deck = L.parse(src), meta = deck.meta, host = document.createElement('div'), need = new Set();
    const css = [...document.querySelectorAll('#font-css, #font-css-sans, #katex-css')].map((e) => e.textContent).join('');
    const read = (r) => { const v = (k) => ((r.match(new RegExp('font-' + k + ':\\s*["\']?([^;"\'}]+)')) || [])[1] || 'normal').trim(); return [v('family'), v('weight') === '600' || v('weight') === '700' ? 'bold' : 'regular', v('style')]; };
    const have = {}; (css.match(/@font-face\s*\{[^}]*\}/g) || []).forEach((r) => { const f = read(r); (have[f[0]] = have[f[0]] || []).push(f.join()); });
    const add = (families, weight, style) => families.split(',').map((n) => n.trim().replace(/["']/g, '')).filter((n) => have[n]).forEach((n) => {
      const w = weight >= 550 ? 'bold' : 'regular', s = /italic|oblique/.test(style) ? 'italic' : 'normal', near = [[n, w, s], [n, w, 'normal']].map((f) => f.join()).find((f) => have[n].includes(f));
      (near ? [near] : have[n]).forEach((f) => need.add(f));
    });
    const ask = (e, part) => { const s = getComputedStyle(e, part); if (!part || !/^(none|normal)$/.test(s.content)) add(s.fontFamily, +s.fontWeight, s.fontStyle); };
    host.hidden = true; host.style.cssText = L.themes.style(meta.themeColors); document.body.appendChild(host);
    try {
      host.innerHTML = deck.slides.map((s) => L.slideHTML(s, meta)).join('').replace(/(<img\b[^>]*?) src=/g, '$1 data-src=');
      new Set(deck.slides.flatMap((s) => [s.title, s.section]).concat(meta.title).filter(Boolean)).forEach((t) => { // any of these can be in the footer
        const d = document.createElement('div'); d.className = 'lec-footer'; d.innerHTML = L.slideHTML({ kind: 'divider', title: t, blocks: [], opts: {} }, meta); host.appendChild(d);
        const h = d.querySelector('.lec-divider-title'); if (h) d.innerHTML = h.innerHTML;
      });
      host.querySelectorAll('*').forEach((e) => { ask(e); ask(e, '::before'); ask(e, '::after'); });
      const f = L.figureColors(meta.themeColors).fonts, code = [...host.querySelectorAll('[data-js] script')].map((e) => e.textContent).join('\n'), all = [f.text, f.title, f.code];
      add(f.text, 400, ''); add(f.code, 400, ''); add(L.fonts.mono, 400, '');                       // the player's own buttons, and errors in figures
      if (host.querySelector('[data-plot], [data-js]')) add(f.text, 400, 'italic');                 // the names of the axes
      if (code) for (const w of /bold|[5-9]\d\d/.test(code) ? [400, 600] : [400]) for (const s of /ital|obliq/.test(code) ? ['', 'italic'] : ['']) all.forEach((n) => add(n, w, s));
    } finally { host.remove(); }
    return (rule) => need.has(read(rule).join());
  },
  // every: keep all the fonts, for a page whose source will change
  publishedHTML(every) {
    const text = (id) => { const e = document.getElementById(id); return e ? e.textContent : ''; }, uses = every ? () => true : this.fontsInUse(this.live());
    const fonts = (css) => css.replace(/@font-face\s*\{[^}]*\}/g, (r) => uses(r) ? r : '');
    return window.Lecture.standalone(this.live(), { scale: this.scaleValue(), assets: { katexJs: text('katex-js'), katexCss: fonts(text('katex-css')), fontCss: fonts(text('font-css') + text('font-css-sans')), fonts: this.fontData || {}, notice: text('deck-notice') } });
  },
  fileName() { return (words(this.lectureName) || 'deck').replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, '-').toLowerCase(); },
  // One click, unless the deck links to images: then show what has to go with it.
  openPublish() {
    if (this.pending) this.refresh();
    const every = this.images(), fonts = every.filter((e) => e.font), im = every.filter((e) => !e.font), name = this.fileName() + '.html', local = im.filter((e) => !onWeb(e.file)), total = im.reduce((a, e) => a + e.size, 0), miss = this.missing();
    if (!im.length && !fonts.some((e) => e.missing)) { this.publishAs(name); return; }
    const box = this.openDialog({
      title: 'Publish', ok: 'Publish', width: 1200, done: () => { const n = box.querySelector('#pub-name').value.trim() || name; this.closeDialog(); this.publishAs(/\.html$/i.test(n) ? n : n + '.html'); },
      body: '<div class="td-body"><label class="td-fld" style="margin-bottom:16px"><span>File name</span><input id="pub-name" spellcheck="false" value="' + html(name) + '"></label><p>' + (local.length ? 'The page links to ' + (local.length > 1 ? 'these ' + local.length + ' images' : 'this image') + (total ? ' (' + size(total) + ')' : '') + '. Upload ' + (local.length > 1 ? 'them' : 'it') + ' with the page and keep the same folders.' : 'Everything is inside the one file.') + '</p><ul class="td-list">' +
        im.map((e) => '<li><span class="' + (e.missing ? 'td-bad">missing' : 'td-good">found') + '</span><span style="flex:1;overflow-wrap:anywhere">' + html(e.file) + '</span><span>' + (e.size ? size(e.size) : '') + '</span></li>').join('') + '</ul></div>'
    });
    if (fonts.length) box.querySelector('ul').insertAdjacentHTML('beforebegin', '<p>' + (fonts.some((e) => e.missing) ? 'Some font files were not found: ' + html(fonts.filter((e) => e.missing).map((e) => e.file).join(', ')) + '. The built-in font takes their place.' : this.assets ? 'The deck\u2019s fonts go inside the page.' : 'Keep the fonts folder beside the page too: this browser can put fonts inside it only when the folder is open.') + '</p>');
    const ok = box.querySelector('[data-act=ok]');
    if (miss.length) this.tell('Readers will see a description in place of each missing image.', true);
    ok.focus();
  },
  output(name, text, type) {
    if (this.folder) return this.writeFile(name, text).then(() => 'saved ' + name + ' in ' + this.folderName);
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: type })); a.download = name;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    return Promise.resolve('downloaded ' + name);
  },
  async publishAs(name) { await this.readFonts(); this.output(name, this.publishedHTML(), 'text/html').then((s) => this.say('published \u00b7 ' + s), (e) => this.say('could not publish: ' + e.message)); }
});
