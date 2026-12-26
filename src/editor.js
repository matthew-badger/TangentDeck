/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/.
 *
 * TangentDeck. Copyright 2026 Matthew Badger
 * SPDX-License-Identifier: MPL-2.0 */
// The editor: the source panel, syntax coloring, snippets, and the color editor
class Editor extends Panel {
  constructor(props) {
    super(props);
    this.stageRef = createRef();
    this.playerRef = createRef();
    this.themeRef = createRef();
    this.td = null;
    this.dlgRef = createRef();
    this.homeRef = createRef();
    this.statusRef = createRef();
    this.filesRef = createRef();
    this.files = window.TD_DECKS || {};   // decks that come from a file: name -> source
    this.paths = {};                       // the same decks: name -> path in the open folder
    this.folder = null; this.assets = null; this.urls = {}; this.dims = {}; this.lost = {};
    this.slideRef = createRef();
    this.barRef = createRef();
    this.trackRef = createRef();
    this.drawerRef = createRef();
    this.taRef = createRef();
    this.prevRef = createRef();
    this.nextRef = createRef();
    this.counterRef = createRef();
    this.sourceBtnRef = createRef();
    this.pickRef = createRef();
    this.hlRef = createRef();
    this.nameRef = createRef();
    this.lectureName = '';
    this.state = {
      source: '', si: 0, step: 0, editor: false, status: 'loading engine…',
      meta: {}, slides: [], ready: false,
      scaleOverride: (function () {
        try { var v = parseFloat(localStorage.getItem('td-scale')); return isNaN(v) ? null : v; } catch (e) { return null; }
      })(),
      edSize: (function () {
        try { var v = parseFloat(localStorage.getItem('td-ed-size')); return isNaN(v) ? 25 : v; } catch (e) { return 25; }
      })()
    };
    this.ctrl = null;
    this.timer = 0;
    this.si = 0;   // authoritative cursor: state lags behind rapid key repeats
    this.step = 0;
  }

  componentDidMount() {
    const boot = () => {
      // helmet scripts land independently, so wait for the registry to fill too
      if (!window.Lecture || !window.katex || !this.playerRef.current) return setTimeout(boot, 60);
      // the engine's player draws the slide, the tray, and the progress bar, exactly as a published file does
      this.player = window.Lecture.player(this.playerRef.current, {
        keysEnabled: () => !this.state.editor,
        arrowOpacity: this.props.arrowOpacity,
        copyright: this.props.copyright,
        extraButtons: [{
          html: '<span style="font-size: 22px;">{&nbsp;}</span><span>source</span>',
          title: 'Source editor (e)', label: 'Source editor', onClick: () => this.toggleEditor()
        }],
        onChange: (si, step) => {
          this.si = si; this.step = step;
          if (si !== this.state.si || step !== this.state.step) this.setState({ si: si, step: step });
        },
        prepare: safeCode,
        onImage: (f, ok, w, h) => this.sawImage(f, ok, w, h),
        onFit: (k) => {
          const n = (this.slides || []).length;
          this.setState({
            status: k < 1 ? 'slide ' + (this.si + 1) + ' too tall — scaled to ' + Math.round(k * 100) + '%' : this.baseStatus(n)
          });
        }
      });
      this.applyChrome();
      let last = '';
      try { last = store.getItem('td-current') || ''; } catch (e) {}
      const names = this.lectureNames();
      if (!names.length) { this.files['New lecture'] = window.Lecture.starter; names.push('New lecture'); }
      const name = names.indexOf(last) >= 0 ? last : names[0];
      this.setState({ ready: true }, () => this.open(name));
    };
    boot();
    // The player handles the arrows, space, Home, End, and f. The editor adds e and / to open
    // the source, and Escape to close it; while it is open, the player ignores keys.
    this.onKey = (e) => {
      if (this.state.editor) {
        if (e.key === 'Escape') { e.preventDefault(); if (this.dlg) { if (!this.dlg.stay || !this.dlg.stay()) this.closeDialog(); } else if (this.td) this.closeTheme(); else this.toggleEditor(); }
        return;
      }
      const tag = e.target && e.target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'e' || e.key === '/') { e.preventDefault(); this.toggleEditor(); }
    };
    this.onResize = () => this.fit();
    window.Lecture.setFileResolver((p) => this.fileURL(p));
    window.Lecture.setFontResolver((p, ok) => (ok === undefined ? this.fileURL(p) : this.sawFont(p, ok)));
    this.watchFolder();
    window.addEventListener('keydown', this.onKey);
    window.addEventListener('resize', this.onResize);
    this.fit();
  }

  fit() {
    const el = this.stageRef.current;
    if (!el) return;
    const s = Math.min(window.innerWidth / 1920, window.innerHeight / 1080);
    el.style.transform = 'scale(' + s + ')';
    el.style.left = ((window.innerWidth - 1920 * s) / 2) + 'px';
    el.style.top = ((window.innerHeight - 1080 * s) / 2) + 'px';
  }

  // ---- decks: those from files, and drafts kept in this browser under the td- prefix ----
  drafts() {
    try { return JSON.parse(store.getItem('td-drafts') || '[]'); } catch (e) { return []; }
  }

  lectureNames() {
    const fromFiles = Object.keys(this.files);
    return fromFiles.concat(this.drafts().filter((n) => fromFiles.indexOf(n) < 0));
  }

  saveCurrent() {
    if (!this.lectureName) return;
    // the textarea is the live value; state lags it by up to one debounce interval
    const live = this.taRef.current ? this.taRef.current.value : this.state.source;
    try { store.setItem('td-src:' + this.lectureName, live || ''); } catch (e) {}
  }

  // New lecture, Make a copy, and Rename all ask for a name first, so nothing lands as "Untitled"
  startNaming(mode) {
    const names = this.lectureNames();
    let suggest;
    if (mode === 'rename') suggest = this.lectureName;
    else if (mode === 'copy') {
      suggest = (this.lectureName || 'Lecture') + ' copy';
      let i = 2;
      while (names.indexOf(suggest) >= 0) suggest = (this.lectureName || 'Lecture') + ' copy ' + i++;
    } else {
      let i = 1;
      while (names.indexOf('Lecture ' + i) >= 0) i++;
      suggest = 'Lecture ' + i;
    }
    this.setState({ naming: mode }, () => {
      const el = this.nameRef.current;
      if (el) { el.value = suggest; el.focus(); el.select(); }
    });
  }

  commitName() {
    const mode = this.state.naming;
    const el = this.nameRef.current;
    const name = (el ? el.value : '').trim();
    if (!name) { this.setState({ status: 'give the deck a name' }); return; }
    if (this.lectureNames().indexOf(name) >= 0) { this.setState({ status: 'that name is already in use' }); return; }
    const src = mode === 'copy'
      ? (this.taRef.current ? this.taRef.current.value : this.state.source)
      : this.freshDeck();
    this.saveCurrent();
    try {
      store.setItem('td-drafts', JSON.stringify(this.drafts().concat([name])));
      store.setItem('td-src:' + name, src);
      store.setItem('td-current', name);
    } catch (e) {}
    this.lectureName = name;
    this.setState({ lecture: name, naming: null }, () => this.load(src, 0));
  }

  load(source, si) {
    this.pending = false;
    let parsed;
    try {
      parsed = window.Lecture.parse(source);
    } catch (e) {
      // Keep the last good render and the typed text; don't lose the editor.
      try { store.setItem('td-src:' + (this.lectureName || 'default'), source); } catch (e2) {}
      this.setState({ source: source, status: 'source error: ' + (e && e.message ? e.message : e) });
      return;
    }
    this.parsed = parsed;
    this.slides = parsed.slides;
    this.meta = parsed.meta;
    this.si = Math.max(0, Math.min(si == null ? this.si : si, parsed.slides.length - 1));
    this.step = 0;
    this.setState({
      source: source, meta: parsed.meta, slides: parsed.slides,
      si: this.si, step: 0,
      status: this.baseStatus(parsed.slides.length, parsed.warnings)
    }, () => {
      this.appliedScale = this.scaleValue();
      window.Lecture.setScale(this.appliedScale);
      if (this.player) this.player.setDeck(parsed, this.si, 0);
      if (this.taRef.current && this.taRef.current.value !== source) { this.taRef.current.value = source; this.syncHl(); }
      if (this.pickRef.current && this.lectureName) this.pickRef.current.value = this.lectureName;
    });
    try { store.setItem('td-src:' + (this.lectureName || 'default'), source); } catch (e) {}
    this.checkFormulas(parsed);
  }

  // Formulas are read one slide at a time while nothing else happens, and only again when a slide changes
  checkFormulas(parsed) {
    clearTimeout(this.formulaTimer);
    const old = this.formulaCache || {}, cache = {}, found = [], macros = JSON.stringify([parsed.meta.macros, parsed.meta.words]);
    let i = 0;
    const next = () => {
      if (this.parsed !== parsed) return;
      const t = Date.now();
      for (; i < parsed.slides.length && Date.now() - t < 8; i++) {
        const key = macros + JSON.stringify(parsed.slides[i]);
        cache[key] = old[key] || window.Lecture.formulaErrors(parsed.slides[i], parsed.meta);
        cache[key].forEach((e) => found.push('slide ' + (i + 1) + ': ' + e));
      }
      if (i < parsed.slides.length) { this.formulaTimer = setTimeout(next, 16); return; }
      this.formulaCache = cache;
      if (found.length) { parsed.warnings = parsed.warnings.concat(found); this.setState({ status: this.baseStatus(parsed.slides.length, parsed.warnings) }); }
    };
    this.formulaTimer = setTimeout(next, 400);
  }

  // Status line: slide count, then the first problem the engine found (a deck for a newer version,
  // a formula that cannot be read). The full list goes to the console when it changes.
  baseStatus(n, warnings) {
    if (warnings) {
      this.warns = warnings;
      const key = warnings.join('\n');
      if (key !== this.warnKey) {
        this.warnKey = key;
        if (warnings.length) console.warn('[lecture ' + (this.lectureName || '') + ']\n  ' + warnings.join('\n  '));
      }
    }
    const w = this.missing().map((e) => 'slide ' + e.slides[0] + ': ' + e.file + ' is missing').concat(this.warns || []);
    let out = n + (n === 1 ? ' slide' : ' slides');
    if (w.length) {
      const first = w[0].length > 110 ? w[0].slice(0, 109) + '\u2026' : w[0];
      out += ' \u00b7 \u26a0 ' + first + (w.length > 1 ? ' (+' + (w.length - 1) + ' more, click to see)' : '');
    }
    return out;
  }

  // ?scale=1.4 in the URL wins over the tweak prop, so a local copy is adjustable without an editor
  scaleValue() {
    let q = null;
    try { q = new URLSearchParams(location.search).get('scale'); } catch (e) {}
    if (q && !isNaN(parseFloat(q))) return parseFloat(q);
    const own = parseFloat((this.meta || {}).scale);
    if (own > 0) return own;
    if (this.state.scaleOverride != null) return this.state.scaleOverride;
    return this.props.textScale == null ? 1.2 : this.props.textScale;
  }

  bumpScale(d) {
    const k = Math.round(Math.max(0.8, Math.min(1.6, this.scaleValue() + d)) * 100) / 100;
    this.applyEdit(this.withScale(this.live(), k), null);
  }

  // re-render the current slide, e.g. after the type scale changes
  mount() {
    this.appliedScale = this.scaleValue();
    window.Lecture.setScale(this.appliedScale);
    if (this.player) this.player.remount();
  }

  componentDidUpdate() {
    if (this.statusRef.current) this.statusRef.current.classList.toggle('ed-bad', !this.vals.allWell);
    if (this.drawerRef.current) this.drawerRef.current.classList.toggle('ed-naming', !!this.state.naming);
    this.applyChrome();
    this.applyEditorSize();
    const k = this.scaleValue();
    if (this.appliedScale !== undefined && k !== this.appliedScale) this.mount();
  }

  // Footer, slide numbers, and the progress bar come from the lecture's preamble
  // (\footer{}, \slidenumbers{}, \progressbar{}, \chevron{}); these are the editor's own settings.
  applyChrome() {
    if (!this.player) return;
    const o = this.props.arrowOpacity == null ? 0.6 : this.props.arrowOpacity;
    const key = o + '|' + this.props.copyright + '|' + this.props.showSourceButton;
    if (key === this.chromeKey) return;
    this.chromeKey = key;
    this.player.setOptions({ arrowOpacity: o, copyright: this.props.copyright });
    const btn = this.playerRef.current && this.playerRef.current.querySelector('.lec-extra');
    if (btn) btn.style.display = this.props.showSourceButton === false ? 'none' : '';
  }

  go(d) { if (this.player) this.player.go(d); }

  jump(i) { if (this.player) this.player.jump(i); }

  drawerHeight() {
    if (!this.dh) {
      let v = NaN;
      try { v = parseFloat(localStorage.getItem('td-drawer-h')); } catch (e) {}
      this.dh = isNaN(v) ? 1080 : Math.max(320, Math.min(v, 1080));
    }
    return this.dh;
  }

  setDrawer(open, h) {
    const d = this.drawerRef.current;
    if (!d) return;
    if (h) this.dh = Math.max(320, Math.min(h, 1080));
    const k = this.drawerHeight();
    d.style.height = k + 'px'; d.classList.toggle('ed-open', open);
    try { localStorage.setItem('td-drawer-h', String(Math.round(k))); } catch (e) {}
    d.style.transform = open ? 'translateY(0)' : 'translateY(' + (k + 8) + 'px)';
  }

  // grip double-click and the ⤡ button snap between full stage and a half-height peek
  snapDrawer() {
    this.setDrawer(true, this.drawerHeight() > 900 ? 620 : 1080);
    this.forceUpdate();
  }

  onGrab(e) {
    e.preventDefault();
    const scale = Math.min(window.innerWidth / 1920, window.innerHeight / 1080);
    const startY = e.clientY, startH = this.drawerHeight();
    const d = this.drawerRef.current;
    if (d) d.style.transition = 'none';
    const move = (ev) => this.setDrawer(true, startH - (ev.clientY - startY) / scale);
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      if (d) d.style.transition = '';
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  }

  toggleEditor() {
    const open = !this.state.editor;
    this.setState({ editor: open }, () => {
      this.setDrawer(open);
      if (!open) { this.closeDialog(); if (this.td) this.closeTheme(); this.taRef.current.blur(); }
      if (open && this.taRef.current) {
        this.taRef.current.value = this.state.source;
        this.taRef.current.focus({ preventScroll: true });   // the panel is on its way up; scrolling to it as well makes it jump
        this.applyEditorSize();
        // land on the slide that was showing
        const marks = this.slideMarks(this.state.source);
        if (marks[this.si]) this.caretToLine(marks[this.si].line);
        else this.syncHl();
      }
    });
  }

  onEdit(e) {
    if (this.replacing) return;
    this.syncHl();
    this.queueEdit(e.target.value);
  }

  // clicking in the source jumps the preview to the slide under the caret
  onCaret() {
    if (this.pending) return;   // the preview moves when the typed text is read
    this.jump(this.slideAt());
  }

  // ---- editor: syntax colouring (a <pre> mirror behind a transparent textarea) ----
  hlHTML(src) {
    const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const CMD = '#0B6B78', BRC = '#6F8E8C', OVL = '#B8470C', MTH = '#B8470C', REM = '#5F7F7D';
    return src.split('\n').map((line, li) => {
      const open = '<span data-ln="' + li + '">';
      if (/^\s*%/.test(line)) return open + '<span style="color:' + REM + ';font-style:italic">' + esc(line) + '</span></span>';
      const re = /\\\\|\\[a-zA-Z]+\*?|<[\d\s,-]*>|\$[^$\n]*\$?|[{}]/g;
      let out = '', last = 0, m;
      while ((m = re.exec(line))) {
        out += esc(line.slice(last, m.index));
        const t = m[0];
        let c = BRC, extra = '';
        if (t === '\\\\') c = OVL;
        else if (t.charAt(0) === '\\') { c = CMD; extra = ';font-weight:600'; }
        else if (t.charAt(0) === '<') c = OVL;
        else if (t.charAt(0) === '$') c = MTH;
        out += '<span style="color:' + c + extra + '">' + esc(t) + '</span>';
        last = m.index + t.length;
      }
      return open + out + esc(line.slice(last)) + '</span>';
    }).join('\n') + '\n';
  }

  syncHl() {
    const ta = this.taRef.current, hl = this.hlRef.current;
    if (!ta || !hl) return;
    hl.innerHTML = this.hlHTML(ta.value);
    hl.scrollTop = ta.scrollTop;
  }

  applyEditorSize() {
    [this.taRef.current, this.hlRef.current].forEach((el) => {
      if (!el) return;
      el.style.fontSize = this.state.edSize + 'px';
    });
  }

  bumpFont(d) {
    const z = Math.max(14, Math.min(48, this.state.edSize + d));
    try { localStorage.setItem('td-ed-size', String(z)); } catch (e) {}
    this.setState({ edSize: z });
  }

  // ---- editor: slide index, one entry per slide the parser emits ----
  slideMarks(src) {
    const marks = [];
    String(src || '').split('\n').forEach((ln, i) => {
      const t = ln.trim();
      let m;
      if (/^\\titleslide\b/.test(t)) marks.push({ line: i, label: 'Title slide' });
      else if ((m = t.match(/^\\section(\*?)\s*(?:\[[^\]]*\])?\{([\s\S]*?)\}?$/))) { if (!m[1]) marks.push({ line: i, label: '\u00a7 ' + (m[2] || 'untitled') }); }
      else if ((m = t.match(/^\\(?:slide|frame|frametitle)\s*(?:\[[^\]]*\])?\s*\{([\s\S]*?)\}?$/))) marks.push({ line: i, label: m[1] || '(untitled)' });
    });
    return marks;
  }

  caretToLine(n) {
    const ta = this.taRef.current;
    if (!ta) return;
    const lines = ta.value.split('\n');
    let off = 0;
    for (let k = 0; k < n && k < lines.length; k++) off += lines[k].length + 1;
    ta.focus({ preventScroll: true });
    ta.setSelectionRange(off, off);
    this.syncHl();
    // the highlight mirror wraps identically, so it can measure the real pixel offset
    const hl = this.hlRef.current;
    const sp = hl && hl.querySelector('[data-ln="' + n + '"]');
    if (sp) { ta.scrollTop = Math.max(0, sp.offsetTop - 70); this.syncHl(); }
  }

  navTo(i) {
    const marks = this.slideMarks(this.taRef.current ? this.taRef.current.value : this.state.source);
    if (!marks.length) return;
    const k = Math.max(0, Math.min(i, marks.length - 1));
    this.caretToLine(marks[k].line);
    this.jump(k);
  }

  navLabel() {
    const marks = this.slideMarks(this.state.source);
    const m = marks[this.si];
    if (!m) return '—';
    const t = m.label.length > 26 ? m.label.slice(0, 25) + '\u2026' : m.label;
    return (this.si + 1) + '/' + marks.length + '  ' + t;
  }

  // ---- editor: writing aids ----
  applyEdit(value, caret) {
    const ta = this.taRef.current;
    if (!ta) return;
    this.replaceText(ta, value);
    if (caret != null) ta.setSelectionRange(caret, caret);
    this.syncHl();
    this.queueEdit(value);
  }

  queueEdit(v) {
    const owner = this.lectureName;
    clearTimeout(this.timer); this.pending = true;
    this.setState({ status: 'typing\u2026' });
    this.timer = setTimeout(() => {
      if (owner !== this.lectureName) return;
      this.load(v, document.activeElement === this.taRef.current ? this.slideAt(v) : this.si);
    }, 380);
  }

  onKeyDown(e) {
    if ((e.ctrlKey || e.metaKey) && !e.altKey) {
      if (e.key.toLowerCase() === 'k') { e.preventDefault(); this.openInsert(); }
      if (e.key.toLowerCase() === 's') { e.preventDefault(); this.saveToFile(); }
      return;
    }
    const ta = e.target;
    const PAIRS = { '{': '}', '[': ']', '(': ')' };
    const s = ta.selectionStart, en = ta.selectionEnd, v = ta.value;
    // Enter at the end of a \begin{env} line closes the environment for you
    if (e.key === 'Enter' && s === en) {
      const lineStart = v.lastIndexOf('\n', s - 1) + 1;
      const m = v.slice(lineStart, s).match(/^\s*\\begin\{(\w+)\}/);
      if (m) {
        const env = m[1], rest = v.slice(s);
        const endAt = rest.indexOf('\\end{' + env + '}');
        const nextAt = rest.indexOf('\\begin{' + env + '}');
        const unclosed = endAt < 0 || (nextAt >= 0 && nextAt < endAt);
        if (unclosed) {
          e.preventDefault();
          const pad = (v.slice(lineStart, s).match(/^\s*/) || [''])[0];
          const ins = '\n' + pad + '  \n' + pad + '\\end{' + env + '}';
          this.applyEdit(v.slice(0, s) + ins + v.slice(s), s + pad.length + 3);
          return;
        }
      }
    }
    if (PAIRS[e.key]) {
      e.preventDefault();
      const sel = v.slice(s, en), ins = e.key + sel + PAIRS[e.key];
      this.applyEdit(v.slice(0, s) + ins + v.slice(en), sel ? s + ins.length : s + 1);
      return;
    }
    // typing a closing character that is already there just steps over it
    if (s === en && (e.key === '}' || e.key === ']' || e.key === ')' || e.key === '$') && v.charAt(s) === e.key) {
      e.preventDefault();
      ta.setSelectionRange(s + 1, s + 1);
      return;
    }
    if (e.key === '$' && s === en) {
      e.preventDefault();
      this.applyEdit(v.slice(0, s) + '$$' + v.slice(s), s + 1);
      return;
    }
    if (e.key === 'Backspace' && s === en && s > 0) {
      const a = v.charAt(s - 1), b = v.charAt(s);
      if (PAIRS[a] === b || (a === '$' && b === '$')) {
        e.preventDefault();
        this.applyEdit(v.slice(0, s - 1) + v.slice(s + 1), s - 1);
      }
    }
  }

  // Insert menu entries. @ marks where the caret lands; for inline commands, a selection is
  // wrapped instead (select a word, choose \alert).
  snippets() {
    return {
      topmatter: '\\title{@}\n\\course{Course or event}\n\\author{Your name}\n\\date{Month D, YYYY}\n\\theme{tangent}\n\n\\titleslide\n',
      tray: '\\footer{section}\n\\slidenumbers{on}\n\\progressbar{on}\n',
      chevron: '\\chevron{off}\n',
      theme: '\\theme{@}\n',
      section: '\\section{@}\n',
      sectionstar: '\\section*{@}\n',
      titleslide: '\\titleslide\n',
      slide: '\\slide{@}\n',
      slideopts: '\\slide[scale=0.9, valign=center, align=left]{@}\n',
      pause: '\\pause\n',
      uncover: '\\uncover<2->{@}',
      only: '\\only<2>{@}',
      uncoverenv: '\\begin{uncover}<2->\n  @\n\\end{uncover}\n',
      onlyenv: '\\begin{only}<2>\n  @\n\\end{only}\n',
      twocol: '\\begin{columns}[1 1]\n  @\n\\columnbreak\n  \n\\end{columns}\n',
      threecol: '\\begin{columns}[4 4 4]\n  @\n\\columnbreak\n  \n\\columnbreak\n  \n\\end{columns}\n',
      parallel: '\\begin{columns}[5 7, parallel]\n  @\n\\columnbreak\n  \n\\end{columns}\n',
      center: '\\begin{center}\n  @\n\\end{center}\n',
      flushright: '\\begin{flushright}\n  @\n\\end{flushright}\n',
      heading: '\\heading{@}\n',
      vspace: '\\vspace{1em}\n',
      medskip: '\\medskip\n',
      vfill: '\\vfill\n',
      alert: '\\alert{@}',
      accent: '\\accent{@}',
      textcolor: '\\textcolor{c1}{@}',
      textbf: '\\textbf{@}',
      emph: '\\emph{@}',
      texttt: '\\texttt{@}',
      small: '\\small{@}',
      large: '\\large{@}',
      linebreak: '\\\\',
      itemize: '\\begin{itemize}\n\\item @\n\\item \n\\end{itemize}\n',
      enumerate: '\\begin{enumerate}\n\\item @\n\\item \n\\end{enumerate}\n',
      align: '\\begin{align}\n  @ &= \\\\\n  &= \n\\end{align}\n',
      equation: '\\begin{equation}\n  @\n\\end{equation}\n',
      table: '\\begin{table}\n  @ & \n  a & b\n\\end{table}\n',
      theorem: '\\begin{theorem}{@}\n  \n\\end{theorem}\n',
      definition: '\\begin{definition}{@}\n  \n\\end{definition}\n',
      example: '\\begin{example}{@}\n  \n\\end{example}\n',
      note: '\\begin{note}\n  @\n\\end{note}\n',
      proof: '\\begin{proof}\n  @\n\\end{proof}\n',
      question: '\\begin{question}\n  @\n\\end{question}\n',
      box: '\\begin{box}[color=c3]{Key idea}\n  @\n\\end{box}\n',
      youtry: '\\begin{youtry}[60]\n  @\n\\end{youtry}\n',
      plot: '\\begin{plot}\nf = @\ndomain = -3:3\nrange = -3:3\naspect = equal\nsize = 700\ncaption = \n\\end{plot}\n',
      js: '\\begin{js}[size=900x500, alt="@"]\n// ctx, w, h, local, state, input, axes, onPointer, onFrame, colors, fonts\n// step 0 is drawn first; each test on local adds a step\nif (local >= 1) {\n  \n}\n\\end{js}\n',
      plainbox: '\\begin{box}\n  @\n\\end{box}\n',
      matrix: '\\begin{equation}\n\\begin{bmatrix} @1 & 0 \\\\ 0 & 1 \\end{bmatrix}\n\\end{equation}\n',
      rowops: '\\begin{equation}\n\\left[\\begin{array}{cc|c} @1 & 2 & 3 \\\\ 3 & 4 & 5 \\end{array}\\right] \\xrightarrow{R_2-3R_1} \\left[\\begin{array}{cc|c} 1 & 2 & 3 \\\\ 0 & -2 & -4 \\end{array}\\right]\n\\end{equation}\n',
      timers: '\\timers{auto}\n',
      version: '\\tangentdeck{' + window.Lecture.deckVersion + '}\n',
      newcommand: '\\newcommand{\\@}{}\n',
      newmathcommand: '\\newmathcommand{\\@}{}\n',
      appendix: '\\appendix\n',
      goto: '\\goto{@}{details}',
      href: '\\href{https://}{@}',
      lemma: '\\begin{lemma}{@}\n  \n\\end{lemma}\n',
      corollary: '\\begin{corollary}{@}\n  \n\\end{corollary}\n',
      timer: '\\timer{60}\n',
      stopwatch: '\\timer[up]{}\n',
      copyright: '\\copyright{\u00a9 ' + new Date().getFullYear() + ' Your name}\n',
      fonts: '\\fonts{text=Source Sans 3, title=Source Sans 3}\n',
      picslide: '\\slide[image=figures/name.jpg, panel=left, alt="@"]{Title}\nWords beside the image\n',
      fullslide: '\\slide[image=figures/name.jpg, alt="@", credit=""]{}\n',
      view: '\\view<1->[zoom=2.5, focus=0.3:0.6]\n',
      mark: '\\mark<1->[at=0.3:0.6, size=0.12]{@}\n',
      code: '\\begin{code}[python, numbers]\n@\n\\end{code}\n',
      codesteps: '\\begin{code}[python, numbers, highlight="1 | 2-3 | 4"]\n@total = 0\nfor k in range(10):\n    total += k\nprint(total)\n\\end{code}\n',
      quote: '\\begin{quote}[by="", source=""]\n@\n\\end{quote}\n',
      verse: '\\begin{verse}\n@\n\\end{verse}\n',
      alertstep: '\\alert<2>{@}'
    };
  }
  insertSnippet(key) {
    if (key === 'image') { this.openImage(null, true); return; }
    if (key === 'box') { this.openBox(); return; }
    if (key === 'js') { this.openFigure(null, true); return; }
    if (key === 'plot') { this.openGraph(null, true); return; }
    if (key === 'fonts') { this.openFonts(); return; }
    if (key === 'copyright') { this.applyEdit(this.withLine(this.live(), 'copyright', '\u00a9 ' + new Date().getFullYear() + ' ' + ((this.parsed && this.parsed.meta.author) || 'Your name')), null); this.refresh(); this.say('The copyright line shows at the foot of every slide and in the PDF. Change its words in the \\copyright line.'); return; }
    if (key === 'version') { // above everything but the comments that a deck may open with
      const l = this.live().split('\n'), at = l.findIndex((x) => x.trim() && !/^\s*%/.test(x)), own = l.some((x) => /^\s*\\tangentdeck\{/.test(x)), v = window.Lecture.deckVersion;
      if (!own) { l.splice(at < 0 ? l.length : at, 0, '\\tangentdeck{' + v + '}'); this.applyEdit(l.join('\n'), null); this.refresh(); }
      this.say(own ? 'This deck already has a \\tangentdeck line.' : 'An older TangentDeck than ' + v + ' will now say that this deck needs a newer one.'); return;
    }
    if (key === 'chevron') { this.applyEdit(this.withLine(this.live(), 'chevron', 'off'), null); this.refresh(); this.say('The chevron is now off. Write on in the \\chevron line to bring it back.'); return; }
    if (key === 'timers') { this.applyEdit(this.withLine(this.live(), 'timers', 'auto'), null); this.refresh(); this.say('Timers now start by themselves. Write advance or click in the \\timers line to change that.'); return; }
    const ta = this.taRef.current, own = this.assets && Object.keys(this.assets).find((p) => /\.(jpe?g|png|webp|avif)$/i.test(p)), snip = (this.snippets()[key] || '').replace('figures/name.jpg', () => own || 'figures/name.jpg');
    if (!ta || !snip) return;
    const s = ta.selectionStart, e = ta.selectionEnd, v = ta.value;
    const INLINE = ['alert', 'accent', 'textcolor', 'textbf', 'emph', 'texttt', 'small', 'large', 'only', 'uncover', 'linebreak', 'goto', 'href', 'alertstep'];
    const inline = INLINE.indexOf(key) >= 0;
    const sel = v.slice(s, e);
    let text = snip;
    if (!inline && s > 0 && v.charAt(s - 1) !== '\n') text = '\n' + text;
    const at = text.indexOf('@');
    if (inline && sel && at >= 0) {
      // wrap the selection and put the caret after the command
      text = text.replace('@', sel);
      this.applyEdit(v.slice(0, s) + text + v.slice(e), s + text.length);
      return;
    }
    text = text.replace('@', '');
    this.applyEdit(v.slice(0, s) + text + v.slice(e), s + (at < 0 ? text.length : at));
  }

  // ---- Theme dialog: one cell per color, a live preview, and Insert into preamble ----
  openTheme() {
    const L = window.Lecture, T = L && L.themes, host = this.themeRef.current;
    if (!T || !host) return;
    this.closeDialog();
    const src = this.taRef.current ? this.taRef.current.value : this.state.source;
    const parsed = L.parse(src);
    const cur = parsed.theme.name;
    const builtin = T.isBuiltin(cur);
    const blockOf = (n) => (parsed.themes[n] || T.blocks((window.LECTURE_THEMES || {})[n] || '')[n] || null);
    const td = this.td = {
      parsed: parsed,
      name: builtin ? 'mytheme' : cur,
      base: builtin ? cur : ((blockOf(cur) || {}).base || 'tangent'),
      colors: Object.assign({}, T.resolve(cur, parsed.themes).colors),
      sug: {}, ctrl: null, timer: 0
    };
    td.baseColors = T.resolve(td.base, parsed.themes).colors;

    const groups = [];
    T.roles.forEach((r) => { let g = groups.find((x) => x.name === r.group); if (!g) groups.push(g = { name: r.group, roles: [] }); g.roles.push(r); });
    const opts = (list, sel) => list.map((t) => '<option value="' + t.name + '"' + (t.name === sel ? ' selected' : '') + '>' + t.name + (t.from ? ' (' + t.from + ')' : '') + '</option>').join('');
    const avail = T.available(src);
    host.innerHTML =
      '<div class="td" role="dialog" aria-label="Theme">' +
      '<div class="td-head"><span class="td-title">Colors</span>' +
      '<label>Name <input class="td-name" spellcheck="false" value="' + td.name + '"></label>' +
      '<label>Base <select class="td-base">' + opts(avail.filter((t) => t.name !== td.name), td.base) + '</select></label>' +
      '<label>Start from <select class="td-from"><option value="">choose…</option>' + opts(avail) + '</select></label>' +
      '<span class="td-msg" role="status"></span><span style="flex:1"></span>' +
      '<button type="button" class="td-btn td-btn--primary" data-act="insert">Insert into preamble</button>' +
      '<button type="button" class="td-btn" data-act="file">Save theme file</button>' +
      '<button type="button" class="td-btn" data-act="close">Cancel</button></div>' +
      '<div class="td-main"><div class="td-groups">' +
      groups.map((g) => '<section class="td-group"><h4>' + g.name + '</h4><div class="td-grid">' + g.roles.map((r) =>
        '<div class="td-cell" data-role="' + r.name + '">' +
        '<div class="td-top"><span>' + r.name + '</span><span class="td-dot" title="changed from the base">●</span></div>' +
        '<div class="td-row"><input type="color" class="td-pick" aria-label="' + r.name + ' color">' +
        '<input class="td-hex" spellcheck="false" aria-label="' + r.name + ' hex value">' +
        '<button type="button" class="td-icon" data-act="next" title="Next suggested color" aria-label="Next suggested color for ' + r.name + '">↻</button>' +
        '<button type="button" class="td-icon" data-act="reset" title="Back to the base color" aria-label="Reset ' + r.name + ' to the base color">↺</button></div>' +
        '<div class="td-ratio"></div></div>').join('') + '</div></section>').join('') +
      '</div><div class="td-side"><div class="td-preview"><div class="td-stage"></div></div>' +
      '<p class="td-note">Preview of this theme. Only colors that differ from the base are written into the block. ' +
      'Contrast is checked against the color each one sits on: 4.5:1 passes everywhere, 3:1 passes for the large text on slides.</p></div></div></div>';

    // keep the dialog inside the stage
    const scale = Math.min(window.innerWidth / 1920, window.innerHeight / 1080) || 1;
    const hostTop = host.getBoundingClientRect().top, stageEl = this.stageRef.current;
    const bottom = stageEl ? stageEl.getBoundingClientRect().bottom : window.innerHeight;
    const maxH = Math.max(360, (bottom - hostTop) / scale - 24);
    const box = host.querySelector('.td');
    box.style.maxHeight = maxH + 'px';
    box.style.left = Math.min(0, 1880 - 1760 - (host.getBoundingClientRect().left - (stageEl ? stageEl.getBoundingClientRect().left : 0)) / scale) + 'px';
    box.style.position = 'relative';

    const msg = (text, bad) => { const m = box.querySelector('.td-msg'); m.textContent = text || ''; m.classList.toggle('td-err', !!bad); };
    this.tdMsg = msg;
    box.addEventListener('input', (e) => {
      const cell = e.target.closest('.td-cell');
      if (e.target.classList.contains('td-pick')) { td.colors[cell.dataset.role] = e.target.value.toUpperCase(); this.themeRefresh(); }
      else if (e.target.classList.contains('td-hex')) {
        const v = T.color(e.target.value);
        e.target.classList.toggle('td-invalid', !v);
        if (v) { td.colors[cell.dataset.role] = v; this.themeRefresh(cell.dataset.role); }
      }
    });
    box.addEventListener('change', (e) => {
      if (e.target.classList.contains('td-base')) {
        const nb = T.resolve(e.target.value, parsed.themes).colors;
        Object.keys(td.colors).forEach((k) => { if (td.colors[k] === td.baseColors[k]) td.colors[k] = nb[k]; });
        td.base = e.target.value; td.baseColors = nb;
        this.themeRefresh();
      } else if (e.target.classList.contains('td-from') && e.target.value) {
        const n = e.target.value, b = blockOf(n);
        td.colors = Object.assign({}, T.resolve(n, parsed.themes).colors);
        if (T.isBuiltin(n)) td.base = n;
        else { td.base = (b && b.base) || 'tangent'; td.name = n; box.querySelector('.td-name').value = n; }
        td.baseColors = T.resolve(td.base, parsed.themes).colors;
        box.querySelector('.td-base').value = td.base;
        e.target.value = '';
        this.themeRefresh();
      } else if (e.target.classList.contains('td-name')) td.name = e.target.value.trim();
    });
    box.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      const cell = b.closest('.td-cell'), act = b.dataset.act;
      if (cell) {
        const role = cell.dataset.role, r = T.roles.find((x) => x.name === role);
        if (act === 'reset') td.colors[role] = td.baseColors[role];
        if (act === 'next') {
          const list = T.suggestions[r.kind] || T.suggestions.text;
          let k = td.sug[role] === undefined ? list.indexOf(td.colors[role]) : td.sug[role];
          do { k = (k + 1) % list.length; } while (list[k] === td.colors[role] && list.length > 1);
          td.sug[role] = k; td.colors[role] = list[k];
        }
        this.themeRefresh(role);
        return;
      }
      if (act === 'close') this.closeTheme();
      if (act === 'insert') this.themeInsert();
      if (act === 'file') this.themeSaveFile();
    });
    this.themeRefresh();
  }

  // Update the cells (all, or one role and the colors that depend on it) and the preview.
  themeRefresh(role) {
    const td = this.td, T = window.Lecture.themes, host = this.themeRef.current;
    if (!td || !host) return;
    [['edge', 'background'], ['divider.text', 'heading']].forEach((p) => { const was = (td.was || td.baseColors)[p[1]]; if (td.colors[p[0]] === was) td.colors[p[0]] = td.colors[p[1]]; });
    T.spares.forEach((k) => { td.colors[k] = T.spare(k, td.colors[k], td.colors.background); });
    td.was = Object.assign({}, td.colors);
    host.querySelectorAll('.td-cell').forEach((cell) => {
      const r = cell.dataset.role, c = td.colors[r];
      const pick = cell.querySelector('.td-pick'), hex = cell.querySelector('.td-hex');
      if (pick.value.toUpperCase() !== c) pick.value = c;
      if (document.activeElement !== hex || !role) { hex.value = c; hex.classList.remove('td-invalid'); }
      cell.classList.toggle('td-changed', c !== td.baseColors[r]);
      const pairs = T.pairs.filter((p) => p[0] === r);
      const out = cell.querySelector('.td-ratio');
      if (!pairs.length) {
        const kind = (T.roles.find((x) => x.name === r) || {}).kind;
        out.textContent = kind === 'fill' ? 'a background' : 'decorative edge';
        out.classList.remove('td-bad');
        return;
      }
      let worst = null;
      pairs.forEach((p) => { const v = T.contrast(c, td.colors[p[1]]); if (!worst || v < worst.v) worst = { v: v, bg: p[1] }; });
      const kind = (T.roles.find((x) => x.name === r) || {}).kind;
      const verdict = worst.v >= 4.5 ? 'passes' : worst.v >= 3 ? (kind === 'line' ? 'passes' : 'large text only') : 'too low';
      out.textContent = worst.v.toFixed(1) + ':1 on ' + worst.bg + ', ' + verdict;
      out.classList.toggle('td-bad', worst.v < 3);
    });
    clearTimeout(td.timer);
    td.timer = setTimeout(() => this.themePreview(), 120);
  }

  themePreview() {
    const td = this.td, L = window.Lecture, host = this.themeRef.current;
    if (!td || !host) return;
    const stage = host.querySelector('.td-stage');
    if (!stage) return;
    const sample = [
      '\\slide{Theme Preview}', '\\begin{columns}[5 7]',
      'Body text with \\alert{alert}, \\accent{accent}, and ' + [1, 2, 3, 4, 5, 6, 7, 8, 9].map((k) => '\\textcolor{c' + k + '}{c' + k + '}').join(' '),
      '\\heading{A heading}', '\\begin{example}{Label}', 'Text in an example box', '\\end{example}',
      '\\begin{question}', 'A question box', '\\end{question}', '\\columnbreak',
      '\\begin{plot}', 'f = x^2', 'f2 = x', 'domain = -0.5:2', 'range = -0.5:2.5', 'a = 1', 'h = 0.8',
      'secant = true', 'tangent = true', 'readout = false', 'size = 760x700', '\\end{plot}', '\\end{columns}'
    ].join('\n');
    const p = L.parse(sample);
    p.meta.themeColors = Object.assign({}, td.colors);
    if (td.ctrl) td.ctrl.destroy();
    td.ctrl = L.mountSlide(stage, p.slides[0], p.meta, { readonly: true });
  }

  closeTheme() {
    const td = this.td, host = this.themeRef.current;
    if (td) { clearTimeout(td.timer); if (td.ctrl) td.ctrl.destroy(); }
    this.td = null;
    if (host) host.innerHTML = '';
  }

  themeName() {
    const td = this.td, n = (td.name || '').trim();
    if (!/^[A-Za-z][\w-]*$/.test(n)) { this.tdMsg('Give the theme a name: letters, digits, - or _, starting with a letter.', true); return null; }
    if (window.Lecture.themes.isBuiltin(n)) { this.tdMsg(n + ' is a built-in theme; choose another name.', true); return null; }
    if (n === td.base) { this.tdMsg('A theme cannot be its own base.', true); return null; }
    return n;
  }

  // Write the block into the preamble (replacing a block of the same name) and select it.
  themeInsert() {
    const td = this.td, T = window.Lecture.themes, name = this.themeName();
    if (!name) return;
    const block = T.blockText(name, td.base, td.colors);
    let src = this.taRef.current ? this.taRef.current.value : this.state.source;
    const esc = name.replace(/[-]/g, '\\-');
    const re = new RegExp('^[ \\t]*\\\\begin\\{theme\\}\\{' + esc + '\\}[^\\n]*\\n[\\s\\S]*?^[ \\t]*\\\\end\\{theme\\}[^\\n]*(\\n|$)', 'm');
    const m = src.match(re);
    if (m) src = src.slice(0, m.index) + block + '\n' + src.slice(m.index + m[0].length);
    else {
      // after the last preamble line before the first slide
      const lines = src.split('\n');
      let at = -1;
      for (let i = 0; i < lines.length; i++) {
        const t = lines[i].trim();
        if (/^\\(titleslide|slide|frame|frametitle|section)\b/.test(t)) break;
        if (/^\\(tangentdeck|title|course|subtitle|author|date|copyright|footer|slidenumbers|progressbar|chevron|theme|scale|timers|fonts|(?:re)?new(?:math)?command)\{/.test(t) || /^\\end\{(theme|font)\}/.test(t)) at = i;
      }
      lines.splice(at + 1, 0, block);
      src = lines.join('\n');
    }
    if (/^[ \t]*\\theme\{[^}]*\}[ \t]*$/m.test(src)) src = src.replace(/^[ \t]*\\theme\{[^}]*\}[ \t]*$/m, '\\theme{' + name + '}');
    else src = src.replace(block, block + '\n\\theme{' + name + '}');
    this.applyEdit(src, null);
    this.closeTheme();
    this.setState({ status: 'theme ' + name + ' inserted' });
  }

  themeSaveFile() {
    const td = this.td, T = window.Lecture.themes, name = this.themeName();
    if (!name) return;
    const text = T.fileText(name, T.blockText(name, td.base, td.colors));
    this.downloadText(name + '.js', text, 'text/javascript', (how) => this.tdMsg(how === 'saved'
      ? 'Saved ' + name + '.js. Decks in the open folder can now use \\theme{' + name + '}.'
      : how === 'cancelled' ? 'Not saved.' : 'Downloaded ' + name + '.js: move it into the themes folder beside your decks.'));
  }

  // Chrome and Edge get a save picker; Firefox gets a download.
  downloadText(file, text, type, done) {
    if (this.folder && type === 'text/javascript') {
      this.writeFile('themes/' + file, text).then(() => { this.addTheme(text); done('saved'); }, () => done('cancelled'));
      return;
    }
    if (window.showSaveFilePicker) {
      window.showSaveFilePicker({ suggestedName: file, types: [{ description: file, accept: { [type]: ['.' + file.split('.').pop()] } }] })
        .then((h) => h.createWritable()).then((w) => w.write(text).then(() => w.close()))
        .then(() => done('saved')).catch(() => done('cancelled'));
      return;
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: type }));
    a.download = file;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    done('downloaded');
  }

  renderVals() {
    const s = this.state;
    const slide = s.slides[s.si] || {};
    const total = s.slides.length || 1;
    const steps = slide.steps || 0;
    return {
      onGrab: (e) => this.onGrab(e),
      snapDrawer: () => this.snapDrawer(),
      lectureList: this.state.ready ? this.lectureNames() : [],
      onPick: (e) => { if (e.target.value !== '\u0001') { this.open(e.target.value); return; } e.target.value = this.lectureName; this.askRename(); },
      newLecture: () => this.startNaming('new'),
      naming: !!this.state.naming,
      nameLabel: { copy: 'Copy as', rename: 'New name' }[this.state.naming] || 'Name',
      nameDo: this.state.naming === 'rename' ? 'Rename' : 'Create',
      commitName: () => this.commitName(),
      cancelName: () => this.setState({ naming: null }),
      onNameKey: (e) => {
        e.stopPropagation();
        if (e.key === 'Enter') { e.preventDefault(); this.commitName(); }
        else if (e.key === 'Escape') { e.preventDefault(); this.setState({ naming: null }); }
      },
      statusLabel: s.status,
      allWell: !/\u26a0|error/.test(s.status),
      scaleLabel: Math.round(this.scaleValue() * 100) + '%',
      scaleDown: () => this.bumpScale(-0.05),
      scaleUp: () => this.bumpScale(0.05),
      toggleEditor: () => this.toggleEditor(),
      onEdit: (e) => this.onEdit(e),
      onCaret: (e) => this.onCaret(e),
      onKeyDown: (e) => this.onKeyDown(e),
      onScroll: () => {
        const ta = this.taRef.current, hl = this.hlRef.current;
        if (ta && hl) hl.scrollTop = ta.scrollTop;
      },
      navLabel: this.navLabel(),
      navPrev: () => this.navTo(this.si - 1),
      navNext: () => this.navTo(this.si + 1),
      fontLabel: this.state.edSize + 'px',
      fontDown: () => this.bumpFont(-1),
      fontUp: () => this.bumpFont(1),
      publish: () => this.openPublish(),
      openPdf: () => this.openPdf(),
      openImage: () => this.openImage(),
      openFigure: () => this.openFigure(),
      openGraph: () => this.openGraph(),
      openInsert: () => this.openInsert(),
      openThemes: () => this.openThemes(),
      openHome: () => this.clickHome(),
      openProblems: () => this.openProblems()
    };
  }
}