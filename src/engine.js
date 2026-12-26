/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/.
 *
 * TangentDeck. Copyright 2026 Matthew Badger
 * SPDX-License-Identifier: MPL-2.0 */
// The engine: LaTeX-like source -> slides with steps, plots, and JavaScript figures.
(function LECTURE_ENGINE() {
  /* TangentDeck engine. Copyright 2026 Matthew Badger. SPDX-License-Identifier: MPL-2.0
     This Source Code Form is subject to the terms of the Mozilla Public License, v. 2.0. If a copy of the
     MPL was not distributed with this file, You can obtain one at https://mozilla.org/MPL/2.0/.
     The slides this engine shows are not covered by that license: they belong to their author. */
  'use strict';
  var VERSION = '__VERSION__', HOME = '__HOME__';
  // what a new deck writes in \tangentdeck{...}: the oldest version that can show everything the language has now
  var DECK_VERSION = '0.1';
  // A published deck contains this function's own text, notice included, so it needs no other file.
  var ENGINE_SOURCE = '(' + LECTURE_ENGINE.toString() + ')();';

  var C = {
    teal: '#125A56', teal2: '#00767B', teal3: '#238F9D', blue: '#42A7C6', blue2: '#60BCE9',
    blue3: '#9DCCEF', pale: '#C6DBED', mist: '#DEE6E7', cream: '#ECEADA', sand: '#F0E6B2',
    gold: '#F9D576', amber: '#FFB954', orange: '#FD9A44', burnt: '#F57634',
    red: '#E94C1F', red2: '#D11807', maroon: '#A01813',
    // colors that follow a term or a factor. In every built-in theme all nine reach at least 4.5:1 on the slide and in its
    // boxes, and c1 to c4 (blue, orange, purple, green) stay apart with the common forms of color blindness
    c1: '#2A55B8', c2: '#A84506', c3: '#8E3A8A', c4: '#007358',
    // for the slide that needs more: rose, teal, olive or yellow, violet, brown
    c5: '#C10B55', c6: '#105B71', c7: '#6A6314', c8: '#6F34E0', c9: '#6D3B2F'
  };
  /* ---------- themes ----------
     A theme gives a color to each role below. The default theme is built in here and needs
     no other file. Other themes are written as blocks, in a lecture or in themes/*.js:
       \begin{theme}{name}
       base = default
       alert = #B00000
       \end{theme}
     and a lecture chooses one with \theme{name}. */
  // [role, kind, group, default color]. kind decides the contrast check: text needs 3:1
  // against its background, a line (plot curve, bar) needs 3:1, edges and fills are not checked.
  var ROLE_LIST = [
    ['ink', 'text', 'Text', '#111111'], ['muted', 'text', 'Text', '#666666'], ['background', 'fill', 'Text', '#FFFFFF'],
    ['title', 'text', 'Text', '#111111'], ['heading', 'text', 'Text', '#125A56'], ['kicker', 'text', 'Text', '#238F9D'],
    ['alert', 'text', 'Text', '#D11807'], ['accent', 'text', 'Text', '#00767B'], ['bullet', 'line', 'Text', '#00767B'],
    ['divider.fill', 'fill', 'Text', '#DEE6E7'], ['table.head', 'text', 'Text', '#00767B'], ['table.rule', 'edge', 'Text', '#238F9D'],
    ['edge', 'fill', 'Text', '#FFFFFF'], ['divider.text', 'text', 'Text', '#125A56'],
    ['c1', 'text', 'Tracking', '#2A55B8'], ['c2', 'text', 'Tracking', '#A84506'], ['c3', 'text', 'Tracking', '#8E3A8A'],
    ['c4', 'text', 'Tracking', '#007358'], ['c5', 'text', 'Tracking', '#C10B55'], ['c6', 'text', 'Tracking', '#105B71'],
    ['c7', 'text', 'Tracking', '#6A6314'], ['c8', 'text', 'Tracking', '#6F34E0'], ['c9', 'text', 'Tracking', '#6D3B2F'],
    ['theorem.edge', 'edge', 'Boxes', '#125A56'], ['theorem.fill', 'fill', 'Boxes', '#DEE6E7'], ['theorem.label', 'text', 'Boxes', '#125A56'],
    ['definition.edge', 'edge', 'Boxes', '#238F9D'], ['definition.fill', 'fill', 'Boxes', '#DEE6E7'], ['definition.label', 'text', 'Boxes', '#00767B'],
    ['example.edge', 'edge', 'Boxes', '#F57634'], ['example.fill', 'fill', 'Boxes', '#ECEADA'], ['example.label', 'text', 'Boxes', '#A01813'],
    ['note.edge', 'edge', 'Boxes', '#00767B'], ['note.fill', 'fill', 'Boxes', '#DEE6E7'], ['note.label', 'text', 'Boxes', '#00767B'],
    ['proof.edge', 'edge', 'Boxes', '#555555'], ['proof.fill', 'fill', 'Boxes', '#FAFAFA'], ['proof.label', 'text', 'Boxes', '#555555'],
    ['question.edge', 'edge', 'Boxes', '#42A7C6'], ['question.fill', 'fill', 'Boxes', '#EAF4FB'], ['question.label', 'text', 'Boxes', '#125A56'],
    ['youtry.edge', 'edge', 'Boxes', '#42A7C6'], ['youtry.fill', 'fill', 'Boxes', '#EAF4FB'], ['youtry.label', 'text', 'Boxes', '#125A56'],
    ['box.edge', 'edge', 'Boxes', '#238F9D'],
    ['plot.curve', 'line', 'Plots', '#125A56'], ['plot.curve2', 'line', 'Plots', '#238F9D'], ['plot.secant', 'line', 'Plots', '#D11807'],
    ['plot.tangent', 'line', 'Plots', '#A01813'], ['plot.point', 'line', 'Plots', '#00767B'], ['plot.axis', 'line', 'Plots', '#222222'],
    ['plot.text', 'text', 'Plots', '#555555'], ['plot.grid', 'fill', 'Plots', '#DEE6E7'], ['plot.area', 'fill', 'Plots', '#C6DBED'],
    ['timer', 'text', 'Timer', '#00767B'], ['timer.warn', 'text', 'Timer', '#A84506'], ['timer.end', 'text', 'Timer', '#D11807'],
    ['timer.track', 'fill', 'Timer', '#E8EFEF'],
    ['tray', 'text', 'Tray', '#125A56'], ['progress', 'line', 'Tray', '#238F9D']
  ];
  // Settings a theme can give besides colors: typefaces, and the place and size of titles.
  var SETTINGS = ['font.text', 'font.title', 'font.code', 'title.align', 'title.scale'];
  // The typefaces that come with TangentDeck. Any other name is a font of the deck's own (a font block) or of the computer.
  var OWN_FONTS = { 'Spectral': "'Spectral','Iowan Old Style',Georgia,serif", 'Source Sans 3': "'Source Sans 3','Helvetica Neue',Arial,sans-serif",
    'JetBrains Mono': "'JetBrains Mono',ui-monospace,'SFMono-Regular',Menlo,monospace" };
  function fontName(v) { return String(v || '').replace(/["'<>;{}\\]/g, '').trim(); }
  function fontStack(v, code) { var n = fontName(v); return OWN_FONTS[n] || "'" + n + "'," + OWN_FONTS[code ? 'JetBrains Mono' : 'Spectral']; }
  var ROLES = ROLE_LIST.map(function (r) { return { name: r[0], kind: r[1], group: r[2], color: r[3] }; });
  var DEFAULT_THEME = {};
  ROLES.forEach(function (r) { DEFAULT_THEME[r.name] = r.color; });
  var BOX_KINDS = ['theorem', 'definition', 'example', 'note', 'proof', 'question', 'youtry'];
  // Which background each text or line color sits on, for the contrast checks.
  function contrastPairs() {
    var out = [];
    ROLES.forEach(function (r) {
      if (r.kind !== 'text' && r.kind !== 'line') return;
      var m = r.name.match(/^(\w+)\.label$/);
      out.push([r.name, r.name === 'divider.text' ? 'divider.fill' : m ? m[1] + '.fill' : 'background']);
    });
    BOX_KINDS.forEach(function (k) { out.push(['ink', k + '.fill']); });
    return out;
  }
  function roleVar(role) { return '--lec-' + role.replace(/\./g, '-'); }
  // Custom properties for the roles that differ from the default theme.
  function themeStyle(colors) {
    if (!colors) return '';
    var out = ROLES.filter(function (r) { return colors[r.name] && colors[r.name].toUpperCase() !== r.color; })
      .map(function (r) { return roleVar(r.name) + ':' + colors[r.name]; });
    if (colors['font.text']) out.push('--lec-ft:' + fontStack(colors['font.text']));
    if (colors['font.title'] || colors['font.text']) out.push('--lec-fh:' + fontStack(colors['font.title'] || colors['font.text']));
    if (colors['font.code']) out.push('--lec-fm:' + fontStack(colors['font.code'], true));
    if (colors['title.scale']) out.push('--lec-ts:' + colors['title.scale']);
    if (/^(center|right)$/.test(colors['title.align'])) out.push('--lec-ta:' + colors['title.align']);
    return out.join(';');
  }

  function colorValue(v) {
    v = String(v || '').trim();
    if (/^#([0-9a-f]{3})$/i.test(v)) v = '#' + v[1] + v[1] + v[2] + v[2] + v[3] + v[3];
    if (/^#[0-9a-f]{6}$/i.test(v)) return v.toUpperCase();
    if (C.hasOwnProperty(v)) return C[v].toUpperCase();
    return null;
  }
  // The lines of one \begin{theme}{name} ... \end{theme} block.
  function readThemeBody(name, lines) {
    var t = { name: name, base: 'tangent', colors: {}, problems: [] };
    lines.forEach(function (ln) {
      var s = ln.replace(/%.*$/, '').trim(), m;
      if (!s) return;
      if (!(m = s.match(/^([\w.]+)\s*=\s*(.*)$/))) { t.problems.push('theme ' + name + ': cannot read "' + s + '"'); return; }
      var key = m[1], val = m[2].trim();
      if (key === 'base') { t.base = val; return; }
      if (SETTINGS.indexOf(key) >= 0) {
        var bad = key === 'title.align' ? !/^(left|center|right)$/.test(val) && 'left, center, or right' : key === 'title.scale' ? !(+val >= 0.4 && +val <= 1.6) && 'a number from 0.4 to 1.6' : !fontName(val) && 'the name of a font';
        if (bad) t.problems.push('theme ' + name + ': ' + key + ' is ' + bad); else t.colors[key] = val;
        return;
      }
      if (!DEFAULT_THEME.hasOwnProperty(key)) { t.problems.push('theme ' + name + ': unknown setting ' + key); return; }
      var hex = colorValue(val);
      if (!hex) { t.problems.push('theme ' + name + ': ' + key + ' = ' + val + ' is not a color; use #rrggbb or a palette name'); return; }
      t.colors[key] = hex;
    });
    return t;
  }
  // Theme blocks in a piece of source text (a lecture, or a theme file).
  function themeBlocks(text) {
    var out = {}, lines = String(text || '').replace(/\r/g, '').split('\n');
    for (var i = 0; i < lines.length; i++) {
      var m = lines[i].trim().match(/^\\begin\{theme\}\{([^}]*)\}\s*$/);
      if (!m) continue;
      var body = [];
      for (i++; i < lines.length && !/^\\end\{theme\}/.test(lines[i].trim()); i++) body.push(lines[i]);
      out[m[1].trim()] = readThemeBody(m[1].trim(), body);
    }
    return out;
  }
  // The built-in themes, in the order the Theme pop-up shows them. tangent is the engine's own set
  // of colors, listed above; the others change it.
  var BLOCKS = {
    'sky': "\\begin{theme}{sky}\nbase = tangent\nink = #13283B\nmuted = #4A5F73\nbackground = #E3F1FB\ntitle = #0B4F86\nheading = #0B4F86\nkicker = #9C4208\nalert = #B0123F\naccent = #9C4208\nbullet = #B34E08\ndivider.fill = #0B4F86\ndivider.text = #FFFFFF\ntable.head = #0B4F86\ntable.rule = #0B4F86\nc1 = #295EC5\nc2 = #9C4208\nc3 = #8A208C\nc4 = #02795B\nc5 = #CE107B\nc6 = #1A7590\nc7 = #655D05\nc8 = #571FB7\nc9 = #925D51\ntheorem.edge = #0B4F86\ntheorem.fill = #FFFFFF\ntheorem.label = #0B4F86\ndefinition.edge = #3A93CC\ndefinition.fill = #FFFFFF\ndefinition.label = #0A5F98\nexample.edge = #E0761B\nexample.fill = #FFFFFF\nexample.label = #9C4208\nnote.edge = #7F95A8\nnote.fill = #F2F8FD\nnote.label = #4A5F73\nproof.edge = #7F95A8\nproof.fill = #E3F1FB\nproof.label = #4A5F73\nquestion.edge = #E0761B\nquestion.fill = #FFF4E6\nquestion.label = #9C4208\nyoutry.edge = #E0761B\nyoutry.fill = #FFF4E6\nyoutry.label = #9C4208\nbox.edge = #0B4F86\nplot.curve = #0B4F86\nplot.curve2 = #B34E08\nplot.secant = #B0123F\nplot.tangent = #02795B\nplot.point = #13283B\nplot.axis = #13283B\nplot.text = #3F5468\nplot.grid = #C6DDED\nplot.area = #F8CFA3\ntimer = #0B4F86\ntimer.warn = #9C4208\ntimer.end = #B0123F\ntimer.track = #C6DDED\ntray = #3F5468\nprogress = #B34E08\n\\end{theme}",
    'parchment': "\\begin{theme}{parchment}\nbase = tangent\nink = #2A211B\nmuted = #6A5B4E\nbackground = #FBF6EA\ntitle = #7B2233\nheading = #7B2233\nkicker = #6A5B4E\nalert = #B02A12\naccent = #24517A\nbullet = #7B2233\ndivider.fill = #F1E8D3\ntable.head = #7B2233\ntable.rule = #7B2233\nc1 = #24517A\nc2 = #943C02\nc3 = #8C4BB0\nc4 = #0E7046\nc5 = #920B56\nc6 = #04728B\nc7 = #766A02\nc8 = #4F34B4\nc9 = #7E615A\ntheorem.edge = #7B2233\ntheorem.fill = #F3EAD7\ntheorem.label = #7B2233\ndefinition.edge = #24517A\ndefinition.fill = #F3EAD7\ndefinition.label = #24517A\nexample.edge = #9A7B3C\nexample.fill = #F6EFDF\nexample.label = #6B5220\nnote.edge = #24517A\nnote.fill = #F6EFDF\nnote.label = #24517A\nproof.edge = #8A7A6A\nproof.fill = #FBF6EA\nproof.label = #5A4C40\nquestion.edge = #0E7046\nquestion.fill = #F0EEDB\nquestion.label = #2C5929\nyoutry.edge = #0E7046\nyoutry.fill = #F0EEDB\nyoutry.label = #2C5929\nbox.edge = #8A7A6A\nplot.curve = #24517A\nplot.curve2 = #7B2233\nplot.secant = #B02A12\nplot.tangent = #0E7046\nplot.point = #2A211B\nplot.axis = #2A211B\nplot.text = #5A4C40\nplot.grid = #EBE1CB\nplot.area = #C9D3D8\ntimer = #7B2233\ntimer.warn = #943C02\ntimer.end = #B02A12\ntimer.track = #EBE1CB\ntray = #6A5B4E\nprogress = #7B2233\n\\end{theme}",
    'chalkboard': "\\begin{theme}{chalkboard}\nbase = tangent\nink = #F4F1E6\nmuted = #BAC6BF\nbackground = #1F2E29\ntitle = #FFFFFF\nheading = #F4D06F\nkicker = #A5D6CB\nalert = #FF9E8A\naccent = #93D4E8\nbullet = #F4D06F\ndivider.fill = #2B3D37\ntable.head = #F4D06F\ntable.rule = #A5B8AF\nc1 = #A0D9FF\nc2 = #FDAA4D\nc3 = #E58CDD\nc4 = #96F1A0\nc5 = #FEB2CE\nc6 = #28DCD4\nc7 = #F8DD51\nc8 = #9CAAFC\nc9 = #C1A695\ntheorem.edge = #F4D06F\ntheorem.fill = #2B3D37\ntheorem.label = #F4D06F\ndefinition.edge = #93D4E8\ndefinition.fill = #2B3D37\ndefinition.label = #93D4E8\nexample.edge = #FDAA4D\nexample.fill = #2B3D37\nexample.label = #FDAA4D\nnote.edge = #BAC6BF\nnote.fill = #2B3D37\nnote.label = #D5DDD8\nproof.edge = #BAC6BF\nproof.fill = #1F2E29\nproof.label = #D5DDD8\nquestion.edge = #E58CDD\nquestion.fill = #2B3D37\nquestion.label = #E58CDD\nyoutry.edge = #96F1A0\nyoutry.fill = #2B3D37\nyoutry.label = #96F1A0\nbox.edge = #A5B8AF\nplot.curve = #A0D9FF\nplot.curve2 = #F4D06F\nplot.secant = #FF9E8A\nplot.tangent = #96F1A0\nplot.point = #FFFFFF\nplot.axis = #E8E8DE\nplot.text = #D5DDD8\nplot.grid = #35483F\nplot.area = #3F6A7A\ntimer = #F4D06F\ntimer.warn = #FDAA4D\ntimer.end = #FF9E8A\ntimer.track = #35483F\ntray = #BAC6BF\nprogress = #F4D06F\n\\end{theme}",
    'midnight': "\\begin{theme}{midnight}\nbase = chalkboard\nfont.text = Source Sans 3\nfont.title = Source Sans 3\ntitle.scale = 0.9\nink = #EEF3FB\nmuted = #AAB8D2\nbackground = #14244A\ntitle = #FFFFFF\nheading = #8FD3FF\nkicker = #FFB59A\nalert = #FF9385\naccent = #FFB59A\nbullet = #FFB59A\ndivider.fill = #1E3363\ntable.head = #8FD3FF\ntable.rule = #6C86B8\nc1 = #AFCDFC\nc2 = #FDAB4E\nc3 = #E782D7\nc4 = #95F2A0\nc5 = #FEADC4\nc6 = #34D9D1\nc7 = #F9DC4A\nc8 = #9D9EFE\nc9 = #BFA793\ntheorem.edge = #8FD3FF\ntheorem.fill = #1E3363\ntheorem.label = #8FD3FF\ndefinition.edge = #FFB59A\ndefinition.fill = #1E3363\ndefinition.label = #FFB59A\nexample.edge = #34D9D1\nexample.fill = #1E3363\nexample.label = #34D9D1\nnote.edge = #AAB8D2\nnote.fill = #1E3363\nnote.label = #C9D4E8\nproof.edge = #AAB8D2\nproof.fill = #14244A\nproof.label = #C9D4E8\nquestion.edge = #FFB59A\nquestion.fill = #1E3363\nquestion.label = #FFB59A\nyoutry.edge = #FFB59A\nyoutry.fill = #1E3363\nyoutry.label = #FFB59A\nbox.edge = #6C86B8\nplot.curve = #8FD3FF\nplot.curve2 = #FFB59A\nplot.secant = #FF9385\nplot.tangent = #95F2A0\nplot.point = #FFFFFF\nplot.axis = #D7E0F0\nplot.text = #C9D4E8\nplot.grid = #2A3F70\nplot.area = #35588F\ntimer = #8FD3FF\ntimer.warn = #FDAB4E\ntimer.end = #FF9385\ntimer.track = #2A3F70\ntray = #AAB8D2\nprogress = #FFB59A\n\\end{theme}",
    'gallery': "\\begin{theme}{gallery}\nbase = chalkboard\nfont.text = Source Sans 3\nfont.title = Source Sans 3\ntitle.scale = 0.86\nink = #F2EDE4\nmuted = #B5ADA1\nbackground = #161514\ntitle = #FFFFFF\nheading = #E9B872\nkicker = #E9B872\nalert = #FF9E8A\naccent = #E9B872\nbullet = #E9B872\ndivider.fill = #26231F\ntable.head = #E9B872\ntable.rule = #8A7F70\nc1 = #ADC9FB\nc2 = #F69A20\nc3 = #D683FA\nc4 = #87DC99\nc5 = #F97FA7\nc6 = #27C6D1\nc7 = #EAD048\nc8 = #9492D1\nc9 = #B4947D\ntheorem.edge = #E9B872\ntheorem.fill = #26231F\ntheorem.label = #E9B872\ndefinition.edge = #ADC9FB\ndefinition.fill = #26231F\ndefinition.label = #ADC9FB\nexample.edge = #F69A20\nexample.fill = #26231F\nexample.label = #F69A20\nnote.edge = #87DC99\nnote.fill = #26231F\nnote.label = #87DC99\nproof.edge = #B5ADA1\nproof.fill = #1E1C1A\nproof.label = #B5ADA1\nquestion.edge = #E9B872\nquestion.fill = #26231F\nquestion.label = #E9B872\nyoutry.edge = #E9B872\nyoutry.fill = #26231F\nyoutry.label = #E9B872\nbox.edge = #8A7F70\nplot.curve = #E9B872\nplot.curve2 = #ADC9FB\nplot.secant = #FF9E8A\nplot.tangent = #87DC99\nplot.point = #FFFFFF\nplot.axis = #CFC7BA\nplot.text = #CFC7BA\nplot.grid = #3A3631\nplot.area = #4A4033\ntimer = #E9B872\ntimer.warn = #F69A20\ntimer.end = #FF9E8A\ntimer.track = #3A3631\ntray = #E9B872\nprogress = #E9B872\n\\end{theme}"
  };
  var BUILTIN_THEMES = {}, BUILTIN = [
    { name: 'tangent', about: 'White, with teal and tinted boxes' }, { name: 'sky', about: 'Pale blue, with white boxes and orange' },
    { name: 'parchment', about: 'Warm paper, with burgundy and navy' }, { name: 'chalkboard', about: 'Dark green, with chalk colors' },
    { name: 'midnight', about: 'Deep blue, with ice blue and peach, and a sans serif' }, { name: 'gallery', about: 'Nearly black, for pictures, with a sans serif' }
  ];
  Object.keys(BLOCKS).forEach(function (n) { BUILTIN_THEMES[n] = themeBlocks(BLOCKS[n])[n]; });
  function isRoot(n) { return n === 'tangent'; }
  // Theme files register their block text: window.LECTURE_THEMES['name'] = '\begin{theme}{name}...'
  function fileThemes() {
    var reg = (typeof window !== 'undefined' && window.LECTURE_THEMES) || {}, out = {};
    Object.keys(reg).forEach(function (key) {
      var blocks = themeBlocks(reg[key]);
      if (blocks[key]) out[key] = blocks[key];
      else {
        var names = Object.keys(blocks);
        out[key] = names.length ? blocks[names[0]] : { name: key, base: 'tangent', colors: {}, problems: [] };
        out[key].problems = out[key].problems.concat(['theme file ' + key + ' does not contain \\begin{theme}{' + key + '}']);
      }
    });
    return out;
  }
  // Resolve a theme name to a full set of colors: a block in the lecture wins over a theme
  // file, which wins over the built-in themes. Every theme builds on its base.
  /* Fonts that come with a deck:
       \begin{font}{Lato}
       regular = fonts/Lato-Regular.woff2
       bold = fonts/Lato-Bold.woff2
       italic = fonts/Lato-Italic.woff2
       \end{font}
     bolditalic, variable, and variableitalic are the other names. \fonts{text=Lato, title=Lato, code=Fira Code} chooses. */
  var FACES = { regular: ['100 500', 'normal'], bold: ['600 900', 'normal'], italic: ['100 500', 'italic'], bolditalic: ['600 900', 'italic'], variable: ['100 900', 'normal'], variableitalic: ['100 900', 'italic'] };
  function readFontBody(name, lines) {
    var t = { name: name, faces: [], problems: [] };
    lines.forEach(function (ln) {
      var s = ln.trim(), m; if (!s || s.charAt(0) === '%') return;
      if (!(m = s.match(/^(\w+)\s*=\s*(.+)$/)) || !FACES[m[1].toLowerCase()]) { t.problems.push('font ' + name + ': cannot read "' + s + '"; write regular, bold, italic, or bolditalic = a file'); return; }
      var p = pathProblem(m[2].trim().replace(/\.(woff2?|ttf|otf)$/i, '.svg'));
      if (!/\.(woff2?|ttf|otf)$/i.test(m[2].trim())) p = m[2].trim() + ' is not a font file (woff2, woff, ttf, or otf)';
      if (p) t.problems.push('font ' + name + ': ' + p);
      t.faces.push({ face: m[1].toLowerCase(), file: m[2].trim() });
    });
    if (!t.faces.length) t.problems.push('font ' + name + ' names no files');
    return t;
  }
  // Loads what a deck's fonts need, once each. The result settles when every file has arrived or failed.
  // The built-in fonts are in the page, but the browser reads each one only when a word on the slide needs it. A figure
  // that writes on its canvas before that would get a stand-in, so they are all read at once here.
  var loaded = {}, fontResolver = null, builtin = null, builtinDone = false;
  function loadFonts(meta) {
    if (typeof FontFace === 'undefined' || !document.fonts) return Promise.resolve();
    var all = [];
    if (!builtin) builtin = Promise.all(Array.from(document.fonts).filter(function (f) { return OWN_FONTS.hasOwnProperty(fontName(f.family)); })
      .map(function (f) { return f.load().catch(function () { }); })).then(function () { builtinDone = true; });
    if (!builtinDone) all.push(builtin);
    Object.keys((meta && meta.fonts) || {}).forEach(function (n) {
      meta.fonts[n].faces.forEach(function (f) {
        var given = window.LECTURE_FONTS && window.LECTURE_FONTS[f.file], url = given || (fontResolver || graphicURL)(f.file), key = n + '|' + f.face, old = loaded[key];
        if (!url || url === 'data:,') { if (fontResolver) fontResolver(f.file, false); return; }
        if (!old || old.url !== url) {
          var ff = new FontFace(n, 'url("' + url + '")', { weight: FACES[f.face][0], style: FACES[f.face][1], display: 'block' });
          if (old) document.fonts.delete(old.ff);
          document.fonts.add(ff);
          old = loaded[key] = { url: url, ff: ff, done: false, wait: ff.load().then(function () { old.done = true; if (fontResolver) fontResolver(f.file, true); }, function () { if (fontResolver) fontResolver(f.file, false); }) };
        }
        if (!old.done) all.push(old.wait);
      });
    });
    return all.length ? Promise.all(all).then(function () { return true; }) : Promise.resolve(false);
  }
  function resolveTheme(name, lectureThemes) {
    var files = fileThemes(), problems = [], chain = [];
    function find(n) {
      if (lectureThemes && lectureThemes[n]) return { t: lectureThemes[n], from: 'lecture' };
      if (files[n]) return { t: files[n], from: 'file' };
      if (BUILTIN_THEMES[n]) return { t: BUILTIN_THEMES[n], from: 'builtin' };
      return null;
    }
    function colorsOf(n, depth) {
      if (isRoot(n)) return Object.assign({}, DEFAULT_THEME);
      var f = find(n);
      if (!f) { problems.push('unknown theme ' + n + '; using tangent'); return Object.assign({}, DEFAULT_THEME); }
      if (depth > 8 || chain.indexOf(n) >= 0) { problems.push('theme ' + n + ' builds on itself'); return Object.assign({}, DEFAULT_THEME); }
      chain.push(n);
      f.t.problems.forEach(function (p) { if (problems.indexOf(p) < 0) problems.push(p); });
      var base = colorsOf(f.t.base || 'tangent', depth + 1);
      for (var k in f.t.colors) base[k] = f.t.colors[k];
      return base;
    }
    var colors = colorsOf(name || 'tangent', 0);
    var sets = function (k) { return chain.some(function (n) { return find(n).t.colors[k]; }); };
    if (!sets('edge')) colors.edge = colors.background;
    if (!sets('divider.text')) colors['divider.text'] = colors.heading;
    var spare = SPARE.filter(function (k) { return !chain.some(function (n) { var f = find(n); return f.from !== 'builtin' && f.t.colors[k]; }); });
    spare.forEach(function (k) { colors[k] = spareColor(k, colors[k], colors.background); });
    var top = name && !isRoot(name) ? find(name) : null;
    return { name: name || 'tangent', colors: colors, problems: problems, chain: chain, spare: spare, from: top ? top.from : 'builtin' };
  }
  /* c5 to c9 are extra, so a theme of one's own need not think of them. Where it does not set them and those of its base
     are hard to read on its background, they come from the built-in set for white or for dark slides. */
  var SPARE = ['c5', 'c6', 'c7', 'c8', 'c9'];
  function spareColor(k, now, background) {
    return [now, DEFAULT_THEME[k], BUILTIN_THEMES.chalkboard.colors[k]].reduce(function (best, v) {
      return contrastRatio(best, background) >= 4.5 || contrastRatio(v, background) <= contrastRatio(best, background) ? best : v;
    });
  }
  function builtinSpare(k, v) { return v === DEFAULT_THEME[k] || Object.keys(BUILTIN_THEMES).some(function (n) { return BUILTIN_THEMES[n].colors[k] === v; }); }
  function contrastRatio(a, b) {
    function lum(hex) {
      var ch = [1, 3, 5].map(function (i) {
        var c = parseInt(hex.substr(i, 2), 16) / 255;
        return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
      });
      return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
    }
    var x = lum(colorValue(a) || '#000000'), y = lum(colorValue(b) || '#FFFFFF');
    return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
  }
  // skip: colors that nobody chose, so there is nothing to say about them until a slide uses one
  function themeContrastProblems(colors, skip) {
    var out = [];
    contrastPairs().forEach(function (p) {
      if (skip && skip.indexOf(p[0]) >= 0) return;
      var r = contrastRatio(colors[p[0]], colors[p[1]]);
      if (r < 3) out.push(p[0] + ' on ' + p[1] + ' is ' + (r < 2.95 ? r.toFixed(1) : r.toFixed(2)) + ':1, below 3:1');
    });
    return out;
  }
  // Colors handed to js figures: the fixed palette plus the theme's roles by short name.
  function figureColors(colors) {
    var t = colors || DEFAULT_THEME, out = {};
    for (var k in C) out[k] = C[k];
    ['ink', 'muted', 'background', 'title', 'heading', 'alert', 'accent', 'bullet', 'c1', 'c2', 'c3', 'c4'].concat(SPARE)
      .forEach(function (k) { out[k] = t[k]; });
    // the typefaces of the theme, for ctx.font = '30px ' + fonts.text
    Object.defineProperty(out, 'fonts', { value: { text: fontStack(t['font.text'] || 'Spectral'), title: fontStack(t['font.title'] || t['font.text'] || 'Spectral'), code: fontStack(t['font.code'] || 'JetBrains Mono', true) } });
    ['curve', 'curve2', 'secant', 'tangent', 'point', 'axis', 'text', 'grid', 'area'].forEach(function (k) { out[k] = t['plot.' + k]; });
    return out;
  }
  function blockText(name, base, colors) {
    var baseColors = resolveTheme(base).colors, lines = ['\\begin{theme}{' + name + '}', 'base = ' + base];
    ROLES.forEach(function (r) {
      var v = colorValue(colors[r.name]);
      if (SPARE.indexOf(r.name) >= 0 && v === spareColor(r.name, baseColors[r.name], colorValue(colors.background) || baseColors.background)) return;   // it would come out the same
      if (v && v !== baseColors[r.name]) lines.push(r.name + ' = ' + v);
    });
    SETTINGS.forEach(function (k) { if (colors[k] && colors[k] !== baseColors[k]) lines.push(k + ' = ' + colors[k]); });
    lines.push('\\end{theme}');
    return lines.join('\n');
  }

  // One stylesheet for slides and the player. Colors come from the theme roles above, as
  // custom properties; every type size is computed from --k, the slide's type scale, with a
  // 19px floor (14pt on the 1920x1080 stage).
  function fsz(n) { return 'font-size:max(19px,calc(' + n + 'px*var(--k,1)))'; }
  function cssv(role) { return 'var(' + roleVar(role) + ')'; }
  var ENGINE_CSS = [
    ':root{' + ROLES.map(function (r) { return roleVar(r.name) + ':' + r.color; }).join(';') + ';',
    "--lec-pale:#C6DBED;--lec-ft:'Spectral','Iowan Old Style',Georgia,serif;--lec-fh:var(--lec-ft);--lec-ta:left;--lec-ts:1;--lec-fm:'JetBrains Mono',ui-monospace,'SFMono-Regular',Menlo,monospace}",
    // KaTeX's own defaults are .katex{font-size:1.21em} and .katex-display{margin:1em 0}
    '.katex{font-size:1.04em}.katex-display{margin:0.35em 0 !important}',
    '.lec-slide{position:relative;height:100%;box-sizing:border-box;background:' + cssv('background') + ';color:' + cssv('ink') + ';font-family:var(--lec-ft);' + fsz(36) + '}',
    '.lec-slide--body{padding:30px 120px 132px;display:flex;flex-direction:column}',
    '.lec-slide--title,.lec-slide--divider{padding:96px 120px 132px;display:flex;flex-direction:column;justify-content:center}',
    '.lec-slide::before{content:"";position:absolute;left:0;top:0;right:0;height:10px;background:' + cssv('edge') + '}.lec-slide--divider::before{content:none}',
    '.lec-slide--divider.lec-inv{color:' + cssv('divider.text') + '}',
    '.lec-slide--title{gap:8px}.lec-slide--divider{background:' + cssv('divider.fill') + '}',
    '.lec-kicker{font-family:var(--lec-fm);' + fsz(24) + ';letter-spacing:.2em;text-transform:uppercase;color:' + cssv('kicker') + '}.lec-slide.lec-inv .lec-kicker{color:' + cssv('divider.text') + '}',
    '.lec-title{font-family:var(--lec-fh);font-size:calc(104px*var(--k,1)*var(--lec-ts));line-height:1.05;font-weight:600;margin:14px 0 0;color:' + cssv('title') + ';max-width:1400px}',
    '.lec-slide--title,.lec-slide--divider{text-align:var(--lec-ta)}.lec-slide--title>.lec-title,.lec-slide--divider>.lec-divider-title{align-self:var(--lec-ta);box-sizing:border-box}',
    '.lec-title-gap{height:44px}',
    '.lec-author{' + fsz(40) + ';color:' + cssv('ink') + '}',
    '.lec-date{font-family:var(--lec-fm);' + fsz(24) + ';color:' + cssv('muted') + ';margin-top:6px}',
    '.lec-divider-title{font-family:var(--lec-fh);font-size:calc(86px*var(--k,1)*var(--lec-ts));line-height:1.1;font-weight:600;margin:16px 0 0;color:' + cssv('divider.text') + ';max-width:1400px}',
    '.lec-h{font-family:var(--lec-fh);text-align:var(--lec-ta);font-size:max(19px,calc(58px*var(--kt,var(--k,1))*var(--lec-ts)));line-height:1.15;font-weight:600;margin:0 0 24px;color:' + cssv('title') + '}',
    '.lec-flow{flex:1 1 auto;min-height:0;transform-origin:top left;display:flex;flex-direction:column}',
    '.lec-body{flex:0 0 auto}.lec-body--center{margin-top:auto;margin-bottom:auto}.lec-body--bottom{margin-top:auto}',
    '.lec-body--fill{flex:1 1 auto;display:flex;flex-direction:column}',
    // the medskip, bigskip, and vfill commands
    '.lec-space-22{height:22px}.lec-space-44{height:44px}.lec-fill{flex:1 1 auto;min-height:0}',
    '.lec-body.lec-measure{flex:0 0 auto!important}',
    '.lec-body--align-center{text-align:center}.lec-body--align-right{text-align:right}',
    '.lec-p{margin:0 0 18px;' + fsz(36) + ';line-height:1.5;text-wrap:pretty}',
    '.lec-list{margin:0 0 18px;padding:0;list-style:none;display:flex;flex-direction:column;gap:16px}',
    '.lec-list--tight{gap:8px}',
    '.lec-li{display:flex;gap:18px;align-items:flex-start;text-align:left}.lec-li--sub{margin-left:52px}',
    '.lec-item{' + fsz(36) + ';line-height:1.5;text-wrap:pretty}',
    '.lec-dot{' + fsz(36) + ';width:12px;height:12px;border-radius:50%;background:' + cssv('bullet') + ';flex:0 0 auto;margin-top:.44em}',
    '.lec-dot--sub{opacity:.55}',
    '.lec-mark{font-family:var(--lec-fm);' + fsz(24) + ';color:' + cssv('bullet') + ';flex:0 0 auto;padding-top:8px}',
    '.lec-mark--num{' + fsz(26) + ';min-width:38px}.lec-mark--none{width:12px;flex:0 0 auto}',
    '.lec-math{margin:6px 0 20px;display:flex;flex-direction:column;gap:10px;align-items:flex-start}',
    '.lec-body--align-center .lec-math{align-items:center}.lec-body--align-right .lec-math{align-items:flex-end}',
    '.lec-math-line,.lec-display{' + fsz(42) + '}.lec-display{display:block;margin:.4em 0}',
    '.lec-box{margin:8px 0 22px;padding:22px 28px;background:var(--box-bg);border-left:6px solid var(--box-edge)}',
    BOX_KINDS.map(function (k) {
      return '.lec-box--' + k + '{--box-edge:' + cssv(k + '.edge') + ';--box-bg:' + cssv(k + '.fill') + ';--box-label:' + cssv(k + '.label') + '}';
    }).join(''),
    '.lec-box-label{font-family:var(--lec-fm);' + fsz(22) + ';letter-spacing:.14em;text-transform:uppercase;color:var(--box-label);margin-bottom:12px}',
    '.lec-box-name,.lec-box-label .katex{text-transform:none;letter-spacing:.02em}',
    // the title mixes in some of the text color, so that a pale choice can still be read
    '.lec-box--own{--box-label:color-mix(in srgb,var(--box-edge) 72%,' + cssv('ink') + ')}',
    '.lec-panel{margin:8px 0 22px;padding:22px 28px;background:' + cssv('background') + ';border:2px solid ' + cssv('box.edge') + ';border-radius:8px}',
    '.lec-cols{display:grid;align-items:start}.lec-col{min-width:0}',
    '.lec-table{border-collapse:collapse;margin:8px 0 22px;' + fsz(32) + '}',
    '.lec-table th,.lec-table td{padding:12px 28px 12px 0;text-align:left}',
    '.lec-table th{font-family:var(--lec-fm);' + fsz(22) + ';letter-spacing:.12em;text-transform:uppercase;color:' + cssv('table.head') + ';border-bottom:2px solid ' + cssv('table.rule') + '}',
    '.lec-table{color:inherit}.lec-table th .katex{text-transform:none;letter-spacing:0}',
    '.lec-table td{border-bottom:1px solid ' + cssv('plot.grid') + '}',
    '.lec-figure{margin:6px 0 16px}.lec-canvas{display:block;max-width:100%}',
    '.lec-plot-wrap{position:relative;max-width:100%}.lec-plot-wrap .lec-canvas{width:100%;height:auto}',
    '.lec-plot-labels{position:absolute;inset:0;pointer-events:none}',
    '.lec-plot-label{position:absolute;white-space:nowrap;' + fsz(30) + ';padding:0 6px;border-radius:4px;',
    'background:color-mix(in srgb,' + cssv('background') + ' 82%,transparent)}',
    // how to use a figure; paper cannot be used, and leaves it out
    '.lec-hint{' + fsz(31) + ';font-weight:600;line-height:1.3;color:' + cssv('accent') + ';margin:8px 0 0}.lec-page .lec-hint{display:none}',
    '.lec-caption{font-family:var(--lec-fm);' + fsz(20) + ';color:' + cssv('muted') + ';margin-top:8px}',
    '.lec-thumb{position:fixed;z-index:50;width:56px;height:56px;padding:0;border-radius:50%;border:1px solid ' + cssv('accent') + ';background:' + cssv('background') + ';color:' + cssv('accent') + ';' +
      'display:flex;align-items:center;justify-content:center;touch-action:manipulation;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none}',
    '.lec-thumb svg{width:26px;height:26px}.lec-thumb:active{background:' + cssv('accent') + ';color:' + cssv('background') + '}.lec-thumb[aria-disabled=true]{opacity:.35}',
    '.lec-touch .lec-tray .lec-nav{visibility:hidden}',
    '.lec-page{position:relative;width:1920px;height:1080px;overflow:hidden;background:' + cssv('background') + '}',
    '.lec-page .lec-cue{display:none}.lec-page:has(.lec-inv) .lec-page-num,.lec-page:has(.lec-inv) .lec-copyline{color:' + cssv('divider.text') + '!important}',
    '.lec-page-num{position:absolute;right:48px;bottom:30px;font:24px var(--lec-fm);color:' + cssv('muted') + '}',
    '.lec-graphic{margin:8px 0 20px}',
    '.lec-dark .lec-graphic:not([data-photo]) img{background:#fff;box-sizing:border-box;border:12px solid #fff;border-radius:6px}',
    // the picture behind a slide, moved and enlarged by \\view, with rings and labels from \\mark
    '.lec-cover{position:absolute;left:0;top:0;right:0;bottom:96px;margin:0;overflow:hidden;z-index:0}.lec-cover~*{position:relative;z-index:1}.lec-cover~.lec-graphic--at{position:absolute}',
    '.lec-cover--left{left:var(--panel)}.lec-cover--right{right:var(--panel)}.lec-cover--top{top:var(--panel)}.lec-cover--bottom{bottom:calc(96px + var(--panel))}',
    '.lec-slide.lec-panel--left{padding:54px calc(1920px - var(--panel) + 48px) 132px 72px}.lec-slide.lec-panel--right{padding:54px 72px 132px calc(1920px - var(--panel) + 48px)}',
    '.lec-slide.lec-panel--bottom{padding:calc(984px - var(--panel) + 24px) 120px 108px}.lec-slide.lec-panel--top{padding:24px 120px calc(1080px - var(--panel) + 8px)}',
    '.lec-look{position:absolute;left:0;top:0;width:100%;height:100%}.lec-look--moves{transition:left .9s ease,top .9s ease,width .9s ease,height .9s ease}.lec-look img{display:block;width:100%;height:100%;object-fit:fill}',
    '.lec-dark .lec-cover:not([data-photo]) .lec-look{background:#fff}',
    '.lec-shade{position:absolute;inset:0;background:' + cssv('background') + '}',
    '.lec-credit{position:absolute;right:0;bottom:0;max-width:80%;padding:6px 16px;font-family:var(--lec-fm);font-size:19px;color:' + cssv('ink') + ';background:color-mix(in srgb,' + cssv('background') + ' 78%,transparent)}',
    '.lec-ring{position:absolute;box-sizing:border-box;border:6px solid var(--ring);border-radius:50%;transform:translate(-50%,-50%);box-shadow:0 0 0 3px ' + cssv('background') + ',inset 0 0 0 3px ' + cssv('background') + '}',
    '.lec-ring--dot{width:26px;height:26px;background:var(--ring)}',
    '.lec-tag{position:absolute;white-space:nowrap;padding:4px 18px 6px;border-radius:6px;' + fsz(32) + ';line-height:1.35;color:' + cssv('ink') + ';background:color-mix(in srgb,' + cssv('background') + ' 88%,transparent)}',
    // code
    '.lec-code{margin:8px 0 22px;padding:22px 28px;border-radius:8px;overflow:hidden;font-family:var(--lec-fm);font-variant-ligatures:none;line-height:1.5;color:' + cssv('ink') + ';background:color-mix(in srgb,' + cssv('ink') + ' 6%,' + cssv('background') + ')}',
    '.lec-code code{font:inherit;display:block}.lec-ln{display:block;white-space:pre;margin:0 -28px;padding:0 28px;transition:opacity .25s ease,background .25s ease;border-left:6px solid transparent;padding-left:22px}',
    '.lec-code--lit .lec-ln{opacity:.42}.lec-code--lit .lec-ln.lec-on{opacity:1;background:color-mix(in srgb,' + cssv('accent') + ' 16%,transparent);border-left-color:' + cssv('accent') + '}',
    '.lec-no{display:inline-block;width:2.2em;padding-right:1em;text-align:right;color:' + cssv('muted') + ';user-select:none}',
    '.lec-k{color:' + cssv('c1') + ';font-weight:600}.lec-s{color:' + cssv('c4') + '}.lec-n{color:' + cssv('c2') + '}.lec-f{color:' + cssv('c3') + '}.lec-r{color:' + cssv('muted') + ';font-style:italic}',
    // quotations and verse
    '.lec-quote{position:relative;margin:12px 0 26px;padding:0 0 0 calc(92px*var(--k,1));max-width:1560px}.lec-quote::before{content:"\\201C";position:absolute;left:0;top:-.14em;font-family:var(--lec-fh);font-size:calc(170px*var(--k,1));line-height:1;color:' + cssv('accent') + '}',
    '.lec-quote .lec-p{font-size:calc(50px*var(--k,1));line-height:1.36}.lec-by{font-family:var(--lec-fm);' + fsz(24) + ';color:' + cssv('muted') + ';margin-top:4px}',
    '.lec-verse{width:fit-content;margin:8px 0 26px;' + fsz(40) + ';line-height:1.42}.lec-body--align-center .lec-verse,.lec-align--center .lec-verse{margin-left:auto;margin-right:auto;text-align:left}',
    '.lec-vl{position:relative;display:block;min-height:1.42em}.lec-vl--gap{min-height:.75em}.lec-vn{position:absolute;right:calc(100% + 28px);font-family:var(--lec-fm);font-size:.55em;line-height:2.58;color:' + cssv('muted') + '}.lec-verse--n{padding-left:70px}',
    '.lec-off{color:inherit!important}',
    '.lec-copyline{position:absolute;left:48px;bottom:30px;font:22px var(--lec-fm);color:' + cssv('muted') + '}',
    '.lec-graphic--at{position:absolute;margin:0;z-index:2}',
    '.lec-missing{display:flex;align-items:center;justify-content:center;box-sizing:border-box;max-width:100%;padding:16px 24px;border:3px dashed ' + cssv('alert') + ';' +
      'color:' + cssv('muted') + ';background:' + cssv('background') + ';font-size:28px;line-height:1.35;text-align:center;overflow-wrap:anywhere}',
    '.lec-goto{display:inline-block;font-family:var(--lec-fm);font-size:.6em;letter-spacing:.03em;line-height:1.2;padding:.18em .7em;' +
      'margin:0 .2em;border:2px solid ' + cssv('accent') + ';border-radius:999px;color:' + cssv('accent') + ';cursor:pointer;vertical-align:.12em;white-space:nowrap}',
    '.lec-goto:hover{background:' + cssv('accent') + ';color:' + cssv('background') + '}',
    '.lec-href{color:' + cssv('accent') + ';text-decoration:underline;text-underline-offset:.15em}',
    '.lec-return{position:absolute;top:34px;right:120px;z-index:20;font-family:var(--lec-fm);font-size:24px;padding:8px 20px;' +
      'border:2px solid ' + cssv('accent') + ';border-radius:999px;background:' + cssv('background') + ';color:' + cssv('accent') + ';cursor:pointer}',
    '.lec-return:hover{background:' + cssv('accent') + ';color:' + cssv('background') + '}',
    '.lec-alert{color:' + cssv('alert') + '}.lec-accent{color:' + cssv('accent') + '}.lec-muted{color:' + cssv('muted') + '}.lec-b{font-weight:600}.lec-em{font-style:italic}',
    '.lec-tt{font-family:var(--lec-fm);font-size:.9em}',
    ['c1', 'c2', 'c3', 'c4'].concat(SPARE).map(function (k) { return '.lec-' + k + '{color:' + cssv(k) + '}'; }).join(''),
    Object.keys(C).filter(function (k) { return !/^c\d$/.test(k); }).map(function (k) { return '.lec-col-' + k + '{color:' + C[k] + '}'; }).join(''),
    '.lec-size-small{font-size:max(19px,.8em)}.lec-size-large{font-size:1.2em}.lec-size-Large{font-size:1.44em}.lec-size-huge{font-size:1.73em}',
    '.lec-gap{display:block}',
    '.lec-heading{font-family:var(--lec-fh);' + fsz(42) + ';line-height:1.2;font-weight:600;color:' + cssv('heading') + ';margin:10px 0 14px}',
    '.lec-align--center{text-align:center}.lec-align--flushright{text-align:right}.lec-align--flushleft{text-align:left}',
    '.lec-align--center .lec-math{align-items:center}.lec-align--flushright .lec-math{align-items:flex-end}',
    // timer: big digits and a bar; click or t pauses and resumes
    '.lec-timer-wrap{display:flex;justify-content:center;margin:10px 0 18px}',
    '.lec-timer{display:flex;flex-direction:column;align-items:center;gap:14px;width:min(960px,100%);padding:6px 0 10px;',
    'border:0;background:none;cursor:pointer;font-family:var(--lec-fm);color:' + cssv('timer') + '}',
    '.lec-timer:focus-visible{outline:3px solid ' + cssv('accent') + ';outline-offset:4px}',
    '.lec-timer-digits{font-size:max(19px,calc(70px*var(--tz,1)*var(--k,1)));font-weight:600;line-height:1;font-variant-numeric:tabular-nums}',
    '.lec-timer-track{display:block;width:100%;height:16px;background:' + cssv('timer.track') + '}',
    '.lec-timer-track[hidden]{display:none}',
    '.lec-timer-fill{display:block;height:100%;width:100%;background:currentColor}',
    '.lec-timer--warn{color:' + cssv('timer.warn') + '}.lec-timer--end{color:' + cssv('timer.end') + '}',
    '.lec-timer--paused .lec-timer-digits{opacity:.55}',
    '.lec-sliders{display:flex;flex-direction:column;gap:6px;margin-top:10px;font-family:var(--lec-fm)}.lec-page .lec-sliders{display:none}',
    '.lec-slider{display:flex;align-items:center;gap:20px;min-height:44px;' + fsz(28) + '}.lec-slider input{-webkit-appearance:none;appearance:none;flex:1 1 auto;min-width:0;height:36px;margin:0;background:none;cursor:pointer;border-radius:8px}.lec-slider input:focus-visible{outline:3px solid ' + cssv('accent') + '}',
    ['-webkit-slider-runnable-track', '-moz-range-track'].map(function (t) { return '.lec-slider input::' + t + '{height:8px;border-radius:4px;background:color-mix(in srgb,' + cssv('ink') + ' 35%,' + cssv('background') + ')}'; }).join(''),
    ['-webkit-slider-thumb', '-moz-range-thumb'].map(function (t) { return '.lec-slider input::' + t + '{-webkit-appearance:none;box-sizing:border-box;width:32px;height:32px;border:0;border-radius:50%;background:' + cssv('accent') + (t.charAt(1) === 'w' ? ';margin-top:-12px' : '') + '}'; }).join(''),
    '.lec-slider output{min-width:4.5em;font-variant-numeric:tabular-nums}',
    '[data-from]{transition:opacity .3s ease}',
    '.lec-cue{position:absolute;right:28px;top:50%;transform:translateY(-50%);z-index:30;pointer-events:none;user-select:none;',
    'font-family:var(--lec-fm);font-size:52px;line-height:1;color:' + cssv('muted') + ';opacity:0;transition:opacity .16s ease}',
    // the player: the slide, its tray, and the progress bar
    '.lec-player{position:absolute;inset:0;z-index:0;overflow:hidden;background:' + cssv('background') + '}',
    '.lec-stage-slide{position:absolute;inset:0}',
    '.lec-tray{position:absolute;left:0;right:0;bottom:0;height:96px;display:flex;align-items:center;gap:26px;padding:0 48px;',
    'box-sizing:border-box;font-family:var(--lec-fm);font-size:22px;color:' + cssv('muted') + ';',
    'background:linear-gradient(to top,' + cssv('background') + ' 40%,transparent);user-select:none;z-index:5}',
    '.lec-nav{width:62px;height:62px;flex:0 0 auto;padding:0;border-radius:50%;border:1px solid color-mix(in srgb,' + cssv('accent') + ' 30%,' + cssv('background') + ');',
    'background:color-mix(in srgb,' + cssv('background') + ' 50%,transparent);color:' + cssv('tray') + ';display:flex;align-items:center;justify-content:center;',
    'font-family:inherit;font-size:30px;cursor:pointer;transition:background .18s ease,opacity .18s ease}',
    '.lec-nav:hover,.lec-nav:focus-visible{background:' + cssv('divider.fill') + ';color:' + cssv('divider.text') + ';opacity:1 !important}',
    '.lec-player button:focus-visible{outline:3px solid ' + cssv('accent') + ';outline-offset:2px}',
    '.lec-footer{flex:1 1 auto;min-width:0;font-size:24px;color:' + cssv('tray') + ';white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.lec-footer .katex{font-size:1em}',
    '.lec-copy{color:' + cssv('muted') + ';white-space:nowrap}.lec-counter{color:' + cssv('ink') + ';white-space:nowrap;text-align:right}',
    '.lec-extra{flex:0 0 auto;height:46px;padding:0 18px;border-radius:23px;border:1px solid color-mix(in srgb,' + cssv('accent') + ' 30%,' + cssv('background') + ');',
    'background:color-mix(in srgb,' + cssv('background') + ' 50%,transparent);color:' + cssv('accent') + ';display:flex;align-items:center;gap:10px;font-family:inherit;',
    'font-size:20px;cursor:pointer;transition:background .18s ease}.lec-extra:hover{background:' + cssv('divider.fill') + ';color:' + cssv('divider.text') + '}',
    // over a strongly colored section slide the tray drops its fade and takes the section text color
    ['.lec-tray', '.lec-tray .lec-footer', '.lec-tray .lec-copy', '.lec-tray .lec-counter', '.lec-nav', '.lec-extra', '.lec-cue'].map(function (q) { return '.lec-player:has(.lec-inv) ' + q; }).join(',') + '{background:none;border-color:' + cssv('divider.text') + ';color:' + cssv('divider.text') + '}.lec-player:has(.lec-inv) .lec-bar{background:' + cssv('divider.text') + '}',
    '.lec-bar{position:absolute;left:0;bottom:0;height:5px;width:0;background:' + cssv('progress') + ';transition:width .32s ease;z-index:6}',
    '.lec-track{position:absolute;left:0;right:0;bottom:0;height:18px;cursor:ew-resize;z-index:7;touch-action:none}',
    '.lec-nb{white-space:nowrap}',
    '.lec-sr{position:absolute;width:1px;height:1px;margin:-1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}',
    '@media (prefers-reduced-motion: reduce){.lec-player *,.lec-slide *{transition:none !important}}'
  ].join('');
  function ensureEngineCSS() {
    if (typeof document === 'undefined' || !document.createElement || document.getElementById('lec-engine-css')) return;
    var st = document.createElement('style');
    st.id = 'lec-engine-css';
    st.textContent = ENGINE_CSS;
    (document.head || document.documentElement).appendChild(st);
  }
  var FT = "'Spectral', 'Iowan Old Style', Georgia, serif";
  var FM = "'JetBrains Mono', ui-monospace, 'SFMono-Regular', Menlo, monospace";

  /* ---------- small utils ---------- */
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  function escAttr(s) { return esc(s).replace(/"/g, '&quot;'); }
  function num(v, d) { var n = parseFloat(v); return isFinite(n) ? n : d; }
  function bool(v, d) {
    if (v === undefined || v === null || v === '') return d;
    v = String(v).trim().toLowerCase();
    return v === 'true' || v === 'yes' || v === '1' || v === 'on';
  }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  /* ---------- expression compiler ----------
     Formula text -> tokens -> syntax tree -> function of one variable. */
  var VARS = { x: 1, t: 1, n: 1 };
  var CONSTS = { e: Math.E, pi: Math.PI };
  var TRIG_INV = { sin: 'asin', cos: 'acos', tan: 'atan', sec: 'asec', csc: 'acsc', cot: 'acot' };
  var FN = {
    sin: Math.sin, cos: Math.cos, tan: Math.tan,
    sec: function (v) { return 1 / Math.cos(v); },
    csc: function (v) { return 1 / Math.sin(v); },
    cot: function (v) { return 1 / Math.tan(v); },
    asin: Math.asin, acos: Math.acos, atan: Math.atan,
    asec: function (v) { return Math.acos(1 / v); },
    acsc: function (v) { return Math.asin(1 / v); },
    acot: function (v) { return v === 0 ? Math.PI / 2 : Math.atan(1 / v) + (v < 0 ? Math.PI : 0); },
    sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh,
    exp: Math.exp, ln: Math.log, log: Math.log10, log10: Math.log10, log2: Math.log2,
    sqrt: Math.sqrt, cbrt: Math.cbrt, abs: Math.abs,
    floor: Math.floor, ceil: Math.ceil, round: Math.round, sign: Math.sign,
    min: Math.min, max: Math.max
  };
  var FN_ALIAS = { arcsin: 'asin', arccos: 'acos', arctan: 'atan', arcsec: 'asec', arccsc: 'acsc', arccot: 'acot', sgn: 'sign' };
  var FN_ARGS = { min: 2, max: 2 }; // everything else takes one argument
  // Names are matched longest-first, so "exp" wins over "e" and "sinh" over "sin".
  var NAMES = Object.keys(FN).concat(Object.keys(FN_ALIAS), Object.keys(CONSTS), Object.keys(VARS))
    .sort(function (a, b) { return b.length - a.length; });
  var TEX_SKIP = { left: 1, right: 1, big: 1, Big: 1, bigg: 1, Bigg: 1, mathrm: 1, text: 1, displaystyle: 1, quad: 1, qquad: 1 };
  var TEX_OPS = { cdot: '*', times: '*', div: '/', lvert: '|', rvert: '|', vert: '|' };

  function FormulaError(message, pos) { this.message = message; this.pos = pos; }
  function at(pos) { return ' at character ' + (pos + 1); }

  function tokenize(src) {
    var toks = [], i = 0, m;
    while (i < src.length) {
      var c = src[i], rest = src.slice(i);
      if (/\s/.test(c)) { i++; continue; }
      if ((m = /^(\d+\.?\d*|\.\d+)/.exec(rest))) { toks.push({ k: 'num', v: m[1], pos: i }); i += m[1].length; continue; }
      if (c === '\\') {
        if ((m = /^\\([a-zA-Z]+)/.exec(rest))) {
          var w = m[1];
          if (TEX_SKIP[w]) { i += m[0].length; continue; }
          if (TEX_OPS[w]) { toks.push({ k: 'op', v: TEX_OPS[w], pos: i }); i += m[0].length; continue; }
          if (w === 'frac' || w === 'dfrac' || w === 'tfrac') { toks.push({ k: 'frac', v: w, pos: i }); i += m[0].length; continue; }
          if (w === 'sqrt') { toks.push({ k: 'sqrt', v: w, pos: i }); i += m[0].length; continue; }
          if (FN[w] || FN_ALIAS[w]) { toks.push({ k: 'fn', v: FN_ALIAS[w] || w, pos: i }); i += m[0].length; continue; }
          if (CONSTS[w]) { toks.push({ k: 'const', v: w, pos: i }); i += m[0].length; continue; }
          throw new FormulaError('unknown command \\' + w + at(i), i);
        }
        if (/^\\[,;:! ]/.test(rest)) { i += 2; continue; } // thin spaces
        if (rest.charAt(1) === '{' || rest.charAt(1) === '}') throw new FormulaError('write ( ) for grouping instead of \\' + rest.charAt(1) + at(i), i);
        throw new FormulaError('stray backslash' + at(i), i);
      }
      if (/[a-zA-Z]/.test(c)) {
        var hit = null;
        for (var k = 0; k < NAMES.length; k++) if (rest.indexOf(NAMES[k]) === 0) { hit = NAMES[k]; break; }
        if (!hit) throw new FormulaError('unknown name \'' + c + '\'' + at(i) + ' (the variable is x)', i);
        if (VARS[hit]) toks.push({ k: 'var', v: hit, pos: i });
        else if (CONSTS[hit]) toks.push({ k: 'const', v: hit, pos: i });
        else toks.push({ k: 'fn', v: FN_ALIAS[hit] || hit, pos: i });
        i += hit.length; continue;
      }
      if (c === '\u03c0') { toks.push({ k: 'const', v: 'pi', pos: i }); i++; continue; }
      if (c === '\u2212') { toks.push({ k: 'op', v: '-', pos: i }); i++; continue; }
      if (c === '\u00b7' || c === '\u00d7') { toks.push({ k: 'op', v: '*', pos: i }); i++; continue; }
      if (c === '\u00f7') { toks.push({ k: 'op', v: '/', pos: i }); i++; continue; }
      if ('+-*/^_,|()[]{}'.indexOf(c) >= 0) { toks.push({ k: 'op', v: c, pos: i }); i++; continue; }
      throw new FormulaError('unexpected \'' + c + '\'' + at(i), i);
    }
    toks.push({ k: 'end', v: '', pos: src.length });
    return toks;
  }

  // Syntax tree nodes: {t:'num',v} {t:'var'} {t:'neg',a} {t:'add'|'sub'|'mul'|'div',a,b}
  // {t:'pow',a,b} {t:'root',a,q} {t:'call',f,args} {t:'abs',a}
  function parseFormula(src) {
    var toks = tokenize(src), p = 0, absDepth = 0, warnings = [];
    var used = {};
    toks.forEach(function (tk) { if (tk.k === 'var') used[tk.v] = 1; });
    if (Object.keys(used).length > 1) warnings.push('x, t and n all stand for the same variable here');
    function peek() { return toks[p]; }
    function next() { return toks[p++]; }
    function isOp(tok, v) { return tok.k === 'op' && tok.v === v; }
    function expect(v, openTok) {
      var tok = peek();
      if (isOp(tok, v)) return next();
      if (openTok) throw new FormulaError('missing \'' + v + '\' to match \'' + openTok.v + '\'' + at(openTok.pos), tok.pos);
      throw new FormulaError('expected \'' + v + '\'' + at(tok.pos), tok.pos);
    }
    var CLOSE = { '(': ')', '{': '}', '[': ']' };

    function startsFactor(tok, allowFn) {
      if (tok.k === 'num' || tok.k === 'var' || tok.k === 'const' || tok.k === 'frac' || tok.k === 'sqrt') return true;
      if (tok.k === 'fn') return allowFn;
      if (tok.k === 'op') return tok.v === '(' || tok.v === '{' || (tok.v === '|' && absDepth === 0);
      return false;
    }
    function parseSum() {
      var left = parseProduct();
      for (;;) {
        var tok = peek();
        if (isOp(tok, '+') || isOp(tok, '-')) { next(); left = { t: tok.v === '+' ? 'add' : 'sub', a: left, b: parseProduct() }; }
        else return left;
      }
    }
    function parseProduct() {
      var left = parseImplicit(true).node;
      for (;;) {
        var tok = peek();
        if (isOp(tok, '*')) { next(); left = { t: 'mul', a: left, b: parseImplicit(true).node }; continue; }
        if (isOp(tok, '/')) {
          next();
          var r = parseImplicit(true);
          if (r.count > 1) {
            var d = src.slice(r.start, r.end).trim();
            warnings.push('read "/' + d + '" as "/(' + d + ')"' + at(tok.pos) + '; add parentheses to make it explicit');
          }
          left = { t: 'div', a: left, b: r.node };
          continue;
        }
        return left;
      }
    }
    // A run of juxtaposed factors: 2x, xe^x, 2sin x cos x. Binds tighter than * and /,
    // so 1/2x is 1/(2x). allowFn=false inside a bare function argument, so that
    // sin x cos x is sin(x)cos(x) rather than sin(x cos x).
    function parseImplicit(allowFn) {
      var start = peek().pos;
      var node = parseUnary(allowFn), count = 1;
      while (startsFactor(peek(), allowFn)) { node = { t: 'mul', a: node, b: parsePower(allowFn) }; count++; }
      return { node: node, count: count, start: start, end: peek().pos };
    }
    function parseUnary(allowFn) {
      var tok = peek();
      if (isOp(tok, '-')) { next(); return { t: 'neg', a: parseUnary(allowFn) }; }
      if (isOp(tok, '+')) { next(); return parseUnary(allowFn); }
      return parsePower(allowFn);
    }
    function parsePower(allowFn) {
      var base = parsePrimary(allowFn);
      if (isOp(peek(), '^')) { next(); return { t: 'pow', a: base, b: parseExponent() }; }
      return base;
    }
    // Right-associative, and a sign is allowed: x^2^3 = x^(2^3), 2^-x = 2^(-x).
    // e^2x is e^2 times x, matching how it typesets.
    function parseExponent() {
      var tok = peek();
      if (isOp(tok, '-')) { next(); return { t: 'neg', a: parseExponent() }; }
      if (isOp(tok, '+')) { next(); return parseExponent(); }
      return parsePower(true);
    }
    function group(openTok) {
      next();
      if (openTok.v === '|') {
        absDepth++;
        var inner = parseSum();
        absDepth--;
        expect('|', openTok);
        return { t: 'abs', a: inner };
      }
      var e = parseSum();
      expect(CLOSE[openTok.v], openTok);
      return e;
    }
    // Argument of \frac or \sqrt: a {group}, or a single character as in \frac12.
    function texArg(cmdTok) {
      var tok = peek();
      if (isOp(tok, '{')) return group(tok);
      if (tok.k === 'num') {
        if (tok.v.length > 1) { toks.splice(p + 1, 0, { k: 'num', v: tok.v.slice(1), pos: tok.pos + 1 }); tok.v = tok.v.charAt(0); }
        next(); return { t: 'num', v: +tok.v };
      }
      if (tok.k === 'var' || tok.k === 'const') return parsePrimary(true);
      throw new FormulaError('\\' + cmdTok.v + ' needs an argument in { }' + at(tok.pos), tok.pos);
    }
    function parsePrimary(allowFn) {
      var tok = peek();
      if (tok.k === 'num') { next(); return { t: 'num', v: +tok.v }; }
      if (tok.k === 'var') { next(); return { t: 'var' }; }
      if (tok.k === 'const') { next(); return { t: 'num', v: CONSTS[tok.v] }; }
      if (tok.k === 'op' && (tok.v === '(' || tok.v === '{' || tok.v === '|')) return group(tok);
      if (tok.k === 'frac') { next(); var a = texArg(tok); var b = texArg(tok); return { t: 'div', a: a, b: b }; }
      if (tok.k === 'sqrt') {
        next();
        var q = null;
        if (isOp(peek(), '[')) { var ob = next(); q = parseSum(); expect(']', ob); }
        var arg = texArg(tok);
        if (!q) return { t: 'call', f: 'sqrt', args: [arg] };
        return { t: 'root', a: arg, q: q };
      }
      if (tok.k === 'fn') return parseCall(allowFn);
      if (tok.k === 'end') throw new FormulaError(p === 0 ? 'empty formula' : 'formula ends too early' + at(tok.pos), tok.pos);
      if (isOp(tok, ')') || isOp(tok, '}') || isOp(tok, ']')) throw new FormulaError('unmatched \'' + tok.v + '\'' + at(tok.pos), tok.pos);
      throw new FormulaError('unexpected \'' + tok.v + '\'' + at(tok.pos), tok.pos);
    }
    function parseCall() {
      var fTok = next(), name = fTok.v, base = null, power = null;
      if (name === 'log' && isOp(peek(), '_')) {
        next();
        var bt = peek();
        if (isOp(bt, '{') || isOp(bt, '(')) base = group(bt);
        else if (bt.k === 'num' || bt.k === 'const') base = parsePrimary(true);
        else throw new FormulaError('log_ needs a base' + at(bt.pos), bt.pos);
      } else if (name === 'log') {
        warnings.push('read log' + at(fTok.pos) + ' as base 10; write ln for the natural logarithm');
      }
      if (isOp(peek(), '^')) { next(); power = parseExponent(); }
      if (power && TRIG_INV[name] && power.t === 'neg' && power.a.t === 'num' && power.a.v === 1) {
        name = TRIG_INV[name]; power = null; // sin^{-1} x is arcsin x
      }
      var nargs = FN_ARGS[name] || 1, args = [], tok = peek();
      if (isOp(tok, '(') || isOp(tok, '{')) {
        var open = next();
        args.push(parseSum());
        while (isOp(peek(), ',')) { next(); args.push(parseSum()); }
        expect(CLOSE[open.v], open);
      } else {
        // bare argument: an optional sign, then juxtaposed factors up to the next function name
        if (!startsFactor(tok, true) && !isOp(tok, '-') && !isOp(tok, '+')) {
          throw new FormulaError('\'' + fTok.v + '\' needs an argument' + at(tok.pos), tok.pos);
        }
        args.push(parseImplicit(false).node);
      }
      if (args.length !== nargs) {
        throw new FormulaError('\'' + fTok.v + '\' takes ' + nargs + ' argument' + (nargs > 1 ? 's' : '') + at(fTok.pos), fTok.pos);
      }
      var node = { t: 'call', f: name, args: args };
      if (base) node = { t: 'div', a: { t: 'call', f: 'ln', args: args }, b: { t: 'call', f: 'ln', args: [base] } };
      // sin(x)^2 and sin^2 x both mean (sin x)^2
      if (isOp(peek(), '^') && !power) { next(); power = parseExponent(); }
      return power ? { t: 'pow', a: node, b: power } : node;
    }

    var tree = parseSum();
    var tail = peek();
    if (tail.k !== 'end') {
      if (isOp(tail, ')') || isOp(tail, '}') || isOp(tail, ']')) throw new FormulaError('unmatched \'' + tail.v + '\'' + at(tail.pos), tail.pos);
      if (isOp(tail, '|')) throw new FormulaError('unmatched \'|\'' + at(tail.pos) + '; nested bars need abs( )', tail.pos);
      throw new FormulaError('unexpected \'' + tail.v + '\'' + at(tail.pos), tail.pos);
    }
    return { tree: tree, warnings: warnings };
  }

  // An exponent written as a literal fraction p/q (or an integer) is kept exact,
  // so that x^(2/3) has real values for x < 0.
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var r = a % b; a = b; b = r; } return a; }
  function isInt(node) { return node.t === 'num' && Number.isInteger(node.v); }
  function rational(node) {
    if (node.t === 'neg') { var r = rational(node.a); return r && { p: -r.p, q: r.q }; }
    if (isInt(node)) return { p: node.v, q: 1 };
    if (node.t === 'div') {
      var ra = rational(node.a), rb = rational(node.b);
      if (!ra || !rb || rb.p === 0) return null;
      var pp = ra.p * rb.q, q = ra.q * rb.p, g = gcd(pp, q) || 1;
      pp /= g; q /= g;
      return q < 0 ? { p: -pp, q: -q } : { p: pp, q: q };
    }
    return null;
  }
  function realRoot(v, p, q) { // v^(p/q) with q odd, reduced
    if (v >= 0) return Math.pow(v, p / q);
    var mag = Math.pow(-v, p / q);
    return p % 2 === 0 ? mag : -mag;
  }

  function build(node) {
    switch (node.t) {
      case 'num': var c = node.v; return function () { return c; };
      case 'var': return function (x) { return x; };
      case 'neg': var a0 = build(node.a); return function (x) { return -a0(x); };
      case 'add': var a1 = build(node.a), b1 = build(node.b); return function (x) { return a1(x) + b1(x); };
      case 'sub': var a2 = build(node.a), b2 = build(node.b); return function (x) { return a2(x) - b2(x); };
      case 'mul': var a3 = build(node.a), b3 = build(node.b); return function (x) { return a3(x) * b3(x); };
      case 'div': var a4 = build(node.a), b4 = build(node.b); return function (x) { return a4(x) / b4(x); };
      case 'abs': var a5 = build(node.a); return function (x) { return Math.abs(a5(x)); };
      case 'pow':
        var base = build(node.a), r = rational(node.b);
        if (r && r.q > 1 && r.q % 2 === 1) { var rp = r.p, rq = r.q; return function (x) { return realRoot(base(x), rp, rq); }; }
        var ex = build(node.b);
        return function (x) { return Math.pow(base(x), ex(x)); };
      case 'root':
        var ra = build(node.a), qn = rational(node.q);
        if (qn && qn.q === 1 && qn.p > 0 && qn.p % 2 === 1) { var n1 = qn.p; return function (x) { return realRoot(ra(x), 1, n1); }; }
        var qf = build(node.q);
        return function (x) { return Math.pow(ra(x), 1 / qf(x)); };
      case 'call':
        var f = FN[node.f], args = node.args.map(build);
        if (args.length === 1) { var g0 = args[0]; return function (x) { return f(g0(x)); }; }
        return function (x) { return f.apply(null, args.map(function (g) { return g(x); })); };
    }
    throw new Error('unknown node ' + node.t);
  }

  var compileCache = {};
  function compileExpr(expr) {
    var src = String(expr == null ? '' : expr);
    if (compileCache.hasOwnProperty(src)) return compileCache[src];
    var out;
    try {
      var parsed = parseFormula(src);
      out = { fn: build(parsed.tree), error: null, warnings: parsed.warnings };
    } catch (err) {
      if (!(err instanceof FormulaError)) throw err;
      out = { fn: function () { return NaN; }, error: { message: err.message, pos: err.pos }, warnings: [] };
    }
    compileCache[src] = out;
    return out;
  }
  // The function form used by plots and by plot.compile in js blocks. A formula that
  // cannot be read returns NaN everywhere and carries .error = { message, pos }.
  function compile(expr) {
    var c = compileExpr(expr), fn = function (x) { return c.fn(x); };
    fn.error = c.error; fn.warnings = c.warnings;
    return fn;
  }
  // Numeric settings such as domain = -pi:2pi accept constant formulas.
  function numExpr(v, d) {
    var s = String(v == null ? '' : v).trim();
    if (s === '') return d;
    var n = Number(s);
    if (isFinite(n)) return n;
    var c = compileExpr(s);
    if (c.error) return d;
    var val = c.fn(0);
    return isFinite(val) ? val : d;
  }

  /* ---------- KaTeX ---------- */
  var DECK_MACROS = {};   // for formulas, as KaTeX takes them
  // The same commands for text: { '\\dept': { n: how many braces it takes, body: '...', math: only in formulas } }
  var OWN = {};
  // \alert, \accent and named colors become classes, so math follows the theme's colors
  function themedTex(s) {
    return String(s).replace(/\\alert\{/g, '\\htmlClass{lec-alert}{').replace(/\\accent\{/g, '\\htmlClass{lec-accent}{')
      .replace(/\\textcolor\{\s*([a-z]\w*)\s*\}\{/g, function (m, name) {
        var cls = colorClass(name);
        return cls ? '\\htmlClass{' + cls + '}{' : m;
      });
  }
  function tex(s, display) {
    if (!window.katex) return '<code style="font-family:' + FM + '">' + esc(s) + '</code>';
    try {
      return window.katex.renderToString(themedTex(s), {
        displayMode: !!display, throwOnError: false, strict: false,
        trust: function (ctx) { return ctx.command === '\\htmlClass'; },
        macros: Object.assign({ '\\R': '\\mathbb{R}', '\\dd': '\\mathrm{d}', '\\eps': '\\varepsilon' }, DECK_MACROS)
      });
    } catch (err) {
      return '<span style="color:' + C.red2 + ';font-family:' + FM + '">' + esc(s) + '</span>';
    }
  }

  // Named colors: c1 to c9 follow the theme; the palette names are fixed.
  function colorClass(name) {
    if (/^c[1-9]$/.test(name)) return 'lec-' + name;
    if (name === 'alert' || name === 'accent' || name === 'muted') return 'lec-' + name;
    if (C.hasOwnProperty(name)) return 'lec-col-' + name;
    return null;
  }
  function hexColor(v) { return /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v) ? v : null; }
  var CHECK_BG = '#FFFFFF', CHECK_COLORS = DEFAULT_THEME;
  function contrastOnWhite(hex) {
    if (CHECK_BG !== '#FFFFFF') return contrastRatio(hex, CHECK_BG);
    var h = hex.length === 4 ? '#' + hex[1] + hex[1] + hex[2] + hex[2] + hex[3] + hex[3] : hex;
    var ch = [1, 3, 5].map(function (i) {
      var c = parseInt(h.substr(i, 2), 16) / 255;
      return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    });
    var lum = 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
    return 1.05 / (lum + 0.05);
  }

  /* ---------- overlay ranges ---------- */
  function range(spec) {
    if (!spec) return { from: 0, to: Infinity };
    spec = spec.trim();
    var m;
    if ((m = spec.match(/^(\d+)\s*-\s*(\d+)$/))) return { from: +m[1], to: +m[2] };
    if ((m = spec.match(/^(\d+)\s*-$/))) return { from: +m[1], to: Infinity };
    if ((m = spec.match(/^-\s*(\d+)$/))) return { from: 0, to: +m[1] };
    if ((m = spec.match(/^(\d+)$/))) return { from: +m[1], to: +m[1] };
    return { from: 0, to: Infinity };
  }
  function matchBrace(s, i) { // i points at '{'
    var d = 0;
    for (var k = i; k < s.length; k++) {
      if (s[k] === '{' && s[k - 1] !== '\\') d++;
      else if (s[k] === '}' && s[k - 1] !== '\\') { d--; if (!d) return k; }
    }
    return -1;
  }

  /* ---------- inline text ---------- */
  var ACCENT = { '"': '\u0308', "'": '\u0301', '`': '\u0300', '^': '\u0302', '~': '\u0303', '=': '\u0304', '.': '\u0307', c: '\u0327', v: '\u030C', u: '\u0306', H: '\u030B', k: '\u0328', r: '\u030A' };
  var LETTER = { ss: '\u00DF', ae: '\u00E6', AE: '\u00C6', oe: '\u0153', OE: '\u0152', aa: '\u00E5', AA: '\u00C5', o: '\u00F8', O: '\u00D8', l: '\u0142', L: '\u0141' };
  // a formula and the mark after it: the last piece of the formula and the mark stay on one line, and the formula can still break before that
  function hold(html, mark) {
    var B = '<span class="base">', k = html.lastIndexOf(B), first = html.indexOf(B), open = '<span class="lec-nb">';
    if (k < 0 || !/^<span class="katex">/.test(html)) return html + mark;
    if (k === first) return open + html + mark + '</span>';
    return html.slice(0, k) + '</span></span>' + open + '<span class="katex"><span class="katex-html" aria-hidden="true">' + html.slice(k) + mark + '</span>';
  }
  // dashes, a space that does not break the line, and accented letters, as in LaTeX
  var LETTERS = /^(?:---?|~|\\ |\\(["'`^~=.])\s*(?:\{\s*\\?([A-Za-z])\s*\}|\\?([A-Za-z]))|\\([cvuHkr])\{\s*\\?([A-Za-z])\s*\}|\\(ss|ae|AE|oe|OE|aa|AA|o|O|l|L)(?![A-Za-z])(?:\{\}|\s+)?)/;
  function letter(m) {
    if (m[0] === '---') return '\u2014';
    if (m[0] === '--') return '\u2013';
    if (m[0] === '~') return '\u00A0';
    if (m[0] === '\\ ') return ' ';
    return m[6] ? LETTER[m[6]] : ((m[2] || m[3] || m[5]) + ACCENT[m[1] || m[4]]).normalize('NFC');
  }
  // the same for a line of plain text, such as an author's name; formulas are left alone
  function letters(s) {
    return String(s).split(/(\$[^$]*\$)/).map(function (t, k) {
      if (k % 2) return t;
      for (var out = '', i = 0, m; i < t.length;) { m = LETTERS.exec(t.slice(i)); if (m) { out += letter(m); i += m[0].length; } else out += t[i++]; }
      return out;
    }).join('');
  }
  /* ---------- commands of one's own ----------
     \newcommand{\dept}{Department of History} works in text and in formulas, \newmathcommand{\R}{\mathbb{R}} only
     in formulas. KaTeX puts them into formulas; ownWords puts them into text. */
  var NEW_CMD = /^\\(?:re)?new(math)?command(?![a-zA-Z])/;
  var OWN_LINE = /^\\(?:begin|item|pause|slide|frame|frametitle|titleslide|section|appendix|heading|column|columnbreak|vspace|vfill|medskip|bigskip|includegraphics|mark|view|timer)$/;   // blocks and slides
  var TAKEN = /^\\(?:only|uncover|visible|alert|accent|textcolor|textbf|textit|emph|texttt|small|large|Large|huge|href|goto|textbackslash|begin|end|item|pause|slide|frame|frametitle|titleslide|section|appendix|heading|column|columnbreak|hline|vspace|vfill|medskip|bigskip|includegraphics|mark|view|timer)$/;
  // One line of definitions: a list of { name, n, body, math }, or a string that says what is wrong
  function readOwn(line) {
    var s = line.trim(), out = [], m;
    while (s && s[0] !== '%') {
      if (!(m = s.match(NEW_CMD))) return 'write nothing after the closing brace of a \\newcommand';
      var cmd = m[0], h = s.slice(cmd.length).match(/^\s*(?:\{\s*(\\[A-Za-z]+)\s*\}|(\\[A-Za-z]+))\s*(?:\[\s*(\d)\s*\])?\s*\{/);
      var a = h ? cmd.length + h[0].length - 1 : 0, z = h ? matchBrace(s, a) : -1;
      if (!h && /^\s*\{?\s*\\[A-Za-z]+\s*\}?\s*\[\s*\d\s*\]\s*\[/.test(s.slice(cmd.length))) return cmd + ' takes no default for its words: leave out the second pair of square brackets';
      if (z < 0) return cmd + ' cannot be read: write ' + cmd + '{\\name}{meaning} on one line';
      var body = s.slice(a + 1, z), n = +h[3] || 0;
      body.replace(/\\#|#(\d)/g, function (q, k) { if (k) n = Math.max(n, +k); });
      out.push({ name: h[1] || h[2], n: n, body: body, math: !!m[1] });
      s = s.slice(z + 1).trim();
    }
    return out;
  }
  // The command of one's own at the start of s: { cmd, args, length }, with args null when its braces are missing
  function ownAt(s) {
    var m = /^\\[a-zA-Z]+/.exec(s), c = m && OWN.hasOwnProperty(m[0]) && OWN[m[0]], i, args = [];
    if (!c || c.math) return null;
    i = m[0].length;
    if (!c.n) return { name: m[0], cmd: c, args: args, length: s.substr(i, 2) === '{}' ? i + 2 : i };
    for (var k = 0; k < c.n; k++) {
      var gap = /^\s*/.exec(s.slice(i))[0].length, z = s[i + gap] === '{' ? matchBrace(s, i + gap) : -1;
      if (z < 0) return { name: m[0], cmd: c, args: null, length: m[0].length };
      args.push(s.slice(i + gap + 1, z)); i = z + 1;
    }
    return { name: m[0], cmd: c, args: args, length: i };
  }
  function fillIn(cmd, args) { return cmd.body.replace(/\\#|#(\d)/g, function (q, k) { return k ? args[k - 1] || '' : q; }); }
  // Text with one's own commands written out. Formulas are left to KaTeX.
  function ownWords(text, depth) {
    var s = String(text === undefined || text === null ? '' : text), out = '', i = 0, m, own;
    if (s.indexOf('\\') < 0 || !Object.keys(OWN).length || depth > 9) return s;
    while (i < s.length) {
      if (s[i] !== '\\' && s[i] !== '$') { out += s[i++]; continue; }
      var rest = s.slice(i);
      if ((m = FORMULA.exec(rest) || LETTERS.exec(rest))) { out += m[0]; i += m[0].length; continue; }
      if ((own = ownAt(rest)) && own.args) { out += ownWords(fillIn(own.cmd, own.args), (depth || 0) + 1); i += own.length; continue; }
      m = /^\\(?:[a-zA-Z]+|[\s\S])/.exec(rest); m = m ? m[0] : s[i]; out += m; i += m.length;
    }
    return out;
  }
  function inline(src) {
    var stash = [];
    src = ownWords(src);
    function keep(html) { stash.push(html); return '\u0001' + (stash.length - 1) + '\u0001'; }

    function walk(s) {
      var out = '', i = 0;
      while (i < s.length) {
        var rest = s.slice(i);
        var mh = /^\\href\{([^{}]*)\}\{/.exec(rest);
        if (mh) {
          var oh = i + mh[0].length - 1, ch = matchBrace(s, oh);
          if (ch >= 0) {
            out += keep('<a class="lec-href" href="' + escAttr(mh[1].trim()) + '" target="_blank" rel="noopener">') +
              walk(s.slice(oh + 1, ch)) + keep('</a>');
            i = ch + 1;
            continue;
          }
        }
        var mg = /^\\goto\{([^{}]*)\}\{/.exec(rest);
        if (mg) {
          var og = i + mg[0].length - 1, cg = matchBrace(s, og);
          if (cg >= 0) {
            out += keep('<a class="lec-goto" role="button" tabindex="0" data-goto="' + escAttr(mg[1].trim()) + '">\u25B8\u2009') +
              walk(s.slice(og + 1, cg)) + keep('</a>');
            i = cg + 1;
            continue;
          }
        }
        var m = /^\\textcolor(?:<([^>]*)>)?\{\s*([^{}]*?)\s*\}\{/.exec(rest);
        if (m) {
          var open0 = i + m[0].length - 1, close0 = matchBrace(s, open0);
          if (close0 >= 0) {
            var cls = colorClass(m[2]), hx = hexColor(m[2]), tint = m[1] ? gate(range(m[1]).from, range(m[1]).to, 'tint') : '';
            var tag0 = cls ? '<span class="' + cls + '"' + tint + '>' : hx ? '<span style="color:' + hx + '"' + tint + '>' : '<span>';
            out += keep(tag0) + walk(s.slice(open0 + 1, close0)) + keep('</span>');
            i = close0 + 1;
            continue;
          }
        }
        m = /^\\(only|uncover|visible|alert|textbf|emph|textit|texttt|accent|small|large|Large|huge)(?:<([^>]*)>)?\{/.exec(rest);
        if (m) {
          var open = i + m[0].length - 1;
          var close = matchBrace(s, open);
          if (close < 0) { out += s[i++]; continue; }
          var body = walk(s.slice(open + 1, close));
          var cmd = m[1], r = range(m[2]);
          var tag;
          if (cmd === 'only') tag = keep('<span data-from="' + r.from + '" data-to="' + r.to + '" data-hide="none">');
          else if (cmd === 'uncover' || cmd === 'visible') tag = keep('<span data-from="' + r.from + '" data-to="' + r.to + '">');
          else if (cmd === 'alert') tag = keep('<span class="lec-alert"' + (m[2] ? gate(r.from, r.to, 'tint') : '') + '>');
          else if (cmd === 'accent') tag = keep('<span class="lec-accent"' + (m[2] ? gate(r.from, r.to, 'tint') : '') + '>');
          else if (cmd === 'textbf') tag = keep('<span class="lec-b">');
          else if (cmd === 'texttt') tag = keep('<span class="lec-tt">');
          else if (cmd === 'small' || cmd === 'large' || cmd === 'Large' || cmd === 'huge') tag = keep('<span class="lec-size-' + cmd + '">');
          else tag = keep('<span class="lec-em">');
          out += tag + body + keep('</span>');
          i = close + 1;
          continue;
        }
        m = /^\$\$([\s\S]*?)\$\$/.exec(rest) || /^\\\[([\s\S]*?)\\\]/.exec(rest);
        if (m) { out += keep('<span class="lec-display">' + tex(m[1], true) + '</span>'); i += m[0].length; continue; }
        m = /^\$([\s\S]*?)\$/.exec(rest) || /^\\\(([\s\S]*?)\\\)/.exec(rest);
        if (m) {
          i += m[0].length;
          var mk = /^(?:[.,;:!?)\]'\u2019]+|-[A-Za-z]+)+/.exec(s.slice(i));   // no line break between a formula and the mark after it
          if (mk) i += mk[0].length;
          out += keep(mk ? hold(tex(m[1], false), esc(mk[0])) : tex(m[1], false));
          continue;
        }
        // escaped characters: \{ \} \$ \% \& \# \_ and \textbackslash
        if ((m = /^\\([{}$%&#_])/.exec(rest))) { out += keep(esc(m[1])); i += 2; continue; }
        if ((m = /^\\textbackslash(?![a-zA-Z])\s?/.exec(rest))) { out += keep('\\'); i += m[0].length; continue; }
        if ((m = /^\\\\\[\s*(-?\d*\.?\d+)\s*(em|ex|px)?\s*\]/.exec(rest))) {
          out += keep('<br><span class="lec-gap" style="height:' + m[1] + (m[2] || 'px') + '"></span>'); i += m[0].length; continue;
        }
        if (rest.indexOf('\\\\') === 0) { out += keep('<br>'); i += 2; continue; }
        if ((m = LETTERS.exec(rest))) { out += letter(m); i += m[0].length; continue; }
        out += s[i++];
      }
      return out;
    }

    var t = walk(String(src));
    t = esc(t).replace(/\u0001(\d+)\u0001/g, function (m, k) { return stash[+k]; });
    return t.replace(/\n/g, ' ');
  }

  /* ---------- parser ----------
     Step model (steps): every element has an interval of steps.
     Reading a column top to bottom, the counter c is where unmarked content appears,
     and m is the largest step used so far. \pause sets c = m + 1. */
  function parse(source) {
    var meta = { title: '', subtitle: '', section: '', date: '', author: '', copyright: '', tangentdeck: '',
      footer: 'section', slidenumbers: 'on', progressbar: 'on', chevron: 'on', theme: '', fonts: {} };
    var lines = String(source || '').replace(/\r/g, '').split('\n');
    var slides = [];
    var section = '';
    var i = 0;
    var lectureThemes = {};
    var inAppendix = false, count = { graphics: 0 };
    DECK_MACROS = {}; OWN = {};
    meta.macros = DECK_MACROS; meta.words = OWN; meta.wordProblems = [];
    var plain = withoutCode(lines), named = plain.match(/^[ \t]*\\theme\{([^}]*)\}/m), pick = '';
    CHECK_COLORS = named ? resolveTheme(named[1].trim(), themeBlocks(plain)).colors : DEFAULT_THEME; CHECK_BG = CHECK_COLORS.background;

    // all of them first, so that a title above its command can use it too
    plain.split('\n').forEach(function (l) {
      if (!NEW_CMD.test(l.trim())) return;
      var list = readOwn(l), say = function (p) { if (meta.wordProblems.indexOf(p) < 0) meta.wordProblems.push(p); };
      if (typeof list === 'string') { say(list); return; }
      list.forEach(function (c) {
        DECK_MACROS[c.name] = themedTex(c.body);
        if (!c.math && TAKEN.test(c.name)) say(c.name + ' has a meaning in text already; give your own command another name');
        else OWN[c.name] = c;
      });
    });

    function newSlide(title, kind) {
      var s = { title: title || '', section: section, kind: kind || 'body', blocks: [], steps: 0, timeline: [], checks: [], appendix: inAppendix, line: i };
      slides.push(s); wordChecks(s, s.title); s.title = ownWords(s.title);
      return s;
    }

    var cur = null;
    while (i < lines.length) {
      var t = lines[i].trim(), m;
      if (t === '' || t.charAt(0) === '%') { i++; continue; }
      // Tolerate a missing closing brace so half-typed commands still parse.
      if ((m = t.match(/^\\(title|subtitle|date|author|copyright|course|tangentdeck|footer|slidenumbers|progressbar|chevron|theme|scale|timers)\{([\s\S]*?)\}?$/))) {
        meta[m[1] === 'course' ? 'subtitle' : m[1]] = m[1] === 'theme' ? m[2] : letters(ownWords(m[2])); i++; continue;
      }
      if (NEW_CMD.test(t)) { i++; continue; }
      if ((m = t.match(/^\\begin\{theme\}\{([^}]*)\}\s*$/))) {
        var tname = m[1].trim(), tbody = [];
        for (i++; i < lines.length && !/^\\end\{theme\}/.test(lines[i].trim()); i++) tbody.push(lines[i]);
        i++;
        lectureThemes[tname] = readThemeBody(tname, tbody);
        continue;
      }
      if ((m = t.match(/^\\begin\{font\}\{([^}]*)\}\s*$/))) {
        var fname = fontName(m[1]), fbody = [];
        for (i++; i < lines.length && !/^\\end\{font\}/.test(lines[i].trim()); i++) fbody.push(lines[i]);
        i++;
        meta.fonts[fname] = readFontBody(fname, fbody);
        continue;
      }
      if ((m = t.match(/^\\fonts\{([^}]*)\}?$/))) { pick = m[1]; i++; continue; }
      if (t === '\\appendix') { inAppendix = true; i++; continue; }
      if ((m = t.match(/^\\titleslide\s*(?:\[([^\]]*)\])?$/))) { cur = newSlide('', 'title'); if (m[1]) cur.opts = slideOptions(m[1], cur); i++; continue; }
      if ((m = t.match(/^\\section(\*?)\s*(?:\[([^\]]*)\])?\{([\s\S]*?)\}?$/))) {
        section = ownWords(m[3]);
        cur = m[1] ? null : newSlide(m[3], 'divider');
        if (cur && m[2]) cur.opts = slideOptions(m[2], cur);
        i++; continue;
      }
      if ((m = t.match(/^\\(?:slide|frame|frametitle)\s*(?:\[((?:"[^"]*"|[^\]])*)\])?\s*\{([\s\S]*?)\}?$/))) {
        cur = newSlide(m[2]);
        cur.opts = slideOptions(m[1], cur);
        i++; continue;
      }
      if (!cur) cur = newSlide('');
      // gather this slide's body lines
      var body = [], startIdx = i;
      while (i < lines.length) {
        var s2 = lines[i].trim();
        // the lines of a code block are taken as they are, whatever they say
        var shut = codeEnd(lines, i);
        if (shut > i) { while (i <= shut) body.push(lines[i++]); continue; }
        if (NEW_CMD.test(s2)) { i++; continue; }   // read already
        if (/^\\(slide|frame|frametitle|section|titleslide|appendix)\b/.test(s2) || /^\\begin\{(theme|font)\}/.test(s2) || /^\\fonts\{/.test(s2)) break;
        if (/^\\(title|subtitle|date|author|copyright|course|tangentdeck|footer|slidenumbers|progressbar|chevron|theme|scale|timers)\{/.test(s2)) break;
        body.push(lines[i]); i++;
      }
      // Safety net: never leave the outer loop without consuming a line.
      if (i === startIdx) { body.push(lines[i]); i++; }
      var st = newReader(cur, count);
      cur.blocks = parseBlocks(body, st);
      finishSlide(cur, st);
      cur = null;
    }
    if (!slides.length) slides.push({ title: 'Empty deck', section: '', kind: 'body', blocks: [], steps: 0, timeline: [], checks: [] });
    meta.theme = String(meta.theme || 'tangent').trim();
    var theme = resolveTheme(meta.theme, lectureThemes);
    meta.themeColors = theme.colors;
    if (pick) {
      var pk = options(pick).kv, sayF = function (p) { if (theme.problems.indexOf(p) < 0) theme.problems.push(p); };
      Object.keys(pk).forEach(function (k) { if (/^(text|title|code)$/.test(k)) theme.colors['font.' + k] = pk[k]; else sayF('\\fonts: unknown setting ' + k + '; write text, title, or code'); });
    }
    Object.keys(meta.fonts).forEach(function (n) { meta.fonts[n].problems.forEach(function (p) { if (theme.problems.indexOf(p) < 0) theme.problems.push(p); }); });
    return { meta: meta, slides: slides, themes: lectureThemes, theme: theme, warnings: checkDeck(meta, slides, theme) };
  }

  // \begin{code} ... \end{code} (or verbatim, or lstlisting) starting on line i: the line of its end, or -1
  function codeEnd(lines, i) {
    var m = lines[i].match(/^\s*\\begin\{(code|verbatim|lstlisting)\}/); if (!m) return -1;
    for (var k = i + 1; k < lines.length; k++) if (lines[k].trim() === '\\end{' + m[1] + '}') return k;
    return -1;
  }
  function withoutCode(lines) {
    var out = [];
    for (var i = 0; i < lines.length; i++) { var e = codeEnd(lines, i); if (e > i) { while (i < e) { out.push(''); i++; } out.push(''); } else out.push(lines[i]); }
    return out.join('\n');
  }

  // \slide[scale=0.9, valign=center, align=left]{Title}
  function slideOptions(opt, slide) {
    var o = options(opt), out = {};
    Object.keys(o.kv).forEach(function (key) {
      var v = o.kv[key].toLowerCase();
      if (key === 'scale') {
        var k = numExpr(v, NaN);
        if (isFinite(k) && k > 0) out.scale = clamp(k, 0.5, 2);
        else slide.checks.push('scale=' + o.kv[key] + ' is not a number');
      } else if (key === 'valign' && /^(top|center|bottom)$/.test(v)) out.valign = v;
      else if (key === 'align' && /^(left|center|right)$/.test(v)) out.align = v;
      else if (key === 'pdf' && /^(on|off)$/.test(v)) out.pdf = v;
      else if (key === 'label') out.label = o.kv[key];
      else if (key === 'image') out.image = o.kv.image;
      else if (key === 'alt' || key === 'credit') out[key] = o.kv[key];
      else if (key === 'fit' && /^(cover|contain)$/.test(v)) out.fit = v;
      else if (key === 'zoom' && numExpr(v, 0) >= 1) out.zoom = numExpr(v, 1);
      else if (key === 'focus' && spot(v)) out.focus = spot(v);
      else if (key === 'shade' && numExpr(v, -1) >= 0) out.shade = Math.min(1, numExpr(v, 0));
      else if (key === 'panel' && /^(left|right|top|bottom)(:\d+)?$/.test(v)) out.panel = v.split(':');
      else slide.checks.push('unknown slide option ' + key + '=' + o.kv[key]);
    });
    Object.keys(o.flags).forEach(function (f) { slide.checks.push('unknown slide option ' + f); });
    if (out.image) {
      var ip = pathProblem(out.image); if (ip) slide.checks.push(ip);
      if (out.alt === undefined) slide.checks.push('~' + out.image + ' has no alt text; add alt="..." (or alt="" if it is only decoration)');
    } else ['fit', 'zoom', 'focus', 'shade', 'panel', 'credit'].forEach(function (k) { if (out[k] !== undefined) slide.checks.push(k + ' needs image=... on the same slide'); });
    return out;
  }
  // A place on a picture, across and down: 0.3:0.6
  function spot(v) {
    var q = String(v || '').split(':').map(function (z) { return numExpr(z, NaN); });
    return q.length === 2 && isFinite(q[0]) && isFinite(q[1]) ? q : null;
  }
  // \view[zoom=2, focus=0.3:0.6] moves over the slide's picture; \mark[at=0.3:0.6, size=0.1]{label} rings a place on it
  function onPicture(m, st) {
    var o = options(m[3] || ''), r = interval(st, m[2]), ck = st.slide.checks, b = { type: m[1], from: r.from, to: r.to };
    if (!st.slide.opts || !st.slide.opts.image) ck.push('\\' + m[1] + ' needs an image on the slide: \\slide[image=figures/name.jpg]{...}');
    Object.keys(o.kv).forEach(function (k) {
      var v = o.kv[k];
      if (b.type === 'view' && k === 'zoom' && numExpr(v, 0) >= 1) b.zoom = numExpr(v, 1);
      else if ((k === 'focus' && b.type === 'view' || k === 'at' && b.type === 'mark') && spot(v)) b.at = spot(v);
      else if (b.type === 'mark' && k === 'size' && numExpr(v, 0) > 0) b.size = numExpr(v, 0);
      else if (b.type === 'mark' && k === 'color' && boxColor(v)) b.color = v;
      else if (b.type === 'mark' && k === 'side' && /^(left|right|top|bottom)$/.test(v)) b.side = v;
      else ck.push('\\' + b.type + ': cannot use ' + k + '=' + v);
    });
    if (b.type === 'mark' && !b.at) { ck.push('\\mark needs at=across:down, such as at=0.3:0.6'); b.at = [0.5, 0.5]; }
    if (b.type === 'mark') { b.text = m[4] || ''; scanInline(st, b.text); }
    use(st, 'image', r.from, r.to);
    return b;
  }

  /* When a countdown starts: advance (the next advance starts it, which is the usual way), auto (as soon
     as it shows), or click (only a click or the t key). \\timers{...} sets it for the deck and start=... for one. */
  var START_RE = /^\s*(advance|auto|click)\s*$/;
  function startOf(v, st) {
    if (v === undefined) return '';
    if (START_RE.test(v)) return v.trim();
    st.slide.checks.push('start=' + v + ': write advance, auto, or click'); return '';
  }
  function newReader(slide, count) {
    // width: the space a figure has, in stage pixels (1920 less the slide's side padding)
    return { c: 0, m: -1, top: 0, count: count, slide: slide, figures: 0, width: 1680 };
  }
  // Record that an element occupies [from, to]; its last step in use is `last`.
  function use(st, kind, from, to, extra) {
    var e = { kind: kind, from: from, to: to, only: false };
    for (var k in extra) e[k] = extra[k];
    st.slide.timeline.push(e);
    var last = isFinite(to) ? to : from;
    if (e.lastUsed !== undefined) last = Math.max(last, e.lastUsed);
    if (e.absolute) st.top = Math.max(st.top, from, last); else st.m = Math.max(st.m, from, last);
    return e;
  }
  function pause(st) { st.c = Math.max(0, st.m + 1); }
  function interval(st, spec) {
    if (!spec) return { from: st.c, to: Infinity };
    return range(spec);
  }
  // Overlay specs written inside text: \uncover<2->{...}, \only<0>{...}
  function scanInline(st, text) {
    wordChecks(st.slide, text); text = ownWords(text); colorChecks(st, text);
    var re = /\\(only|uncover|visible|alert|accent|textcolor)<([^>]*)>/g, m;
    while ((m = re.exec(text))) {
      var r = range(m[2]);
      use(st, 'span', r.from, r.to, { only: m[1] === 'only' });
    }
  }

  // Commands in text that the engine does not know. They would show as typed.
  var WORD_CMD = /^\\(?:(?:href|goto)\{[^{}]*\}\{|textcolor(?:<[^>]*>)?\{[^{}]*\}\{|(?:only|uncover|visible|alert|textbf|emph|textit|texttt|accent|small|large|Large|huge)(?:<[^>]*>)?\{|textbackslash(?![a-zA-Z])|[\\{}$%&#_])/;
  var FORMULA = /^(?:\$\$[\s\S]*?\$\$|\\\[[\s\S]*?\\\]|\$[\s\S]*?\$|\\\([\s\S]*?\\\))/;
  function inFormulas(cmd) {
    if (DECK_MACROS[cmd]) return true;
    if (typeof window === 'undefined' || !window.katex) return false;
    try { window.katex.renderToString(cmd, { strict: false }); return true; } catch (e) { return !/Undefined control sequence/.test(e.message); }
  }
  // inside: the commands of one's own that this text comes from, the first of which is the one the author typed
  function wordChecks(slide, text, inside) {
    var s = String(text || ''), i = 0, m, msg, own, say = function (w) { if (slide.checks.indexOf(w) < 0) slide.checks.push(w); };
    while (i < s.length) {
      if (s[i] !== '\\' && s[i] !== '$') { i++; continue; }
      var rest = s.slice(i);
      if ((m = FORMULA.exec(rest) || WORD_CMD.exec(rest) || LETTERS.exec(rest))) { i += m[0].length; continue; }
      if ((own = ownAt(rest))) {
        if (!own.args) say(own.name + ' needs its words in braces, as in ' + own.name + new Array(own.cmd.n + 1).join('{...}'));
        else if (inside && inside.indexOf(own.name) >= 0) { say(own.name + ' uses itself, so it cannot be written out'); }
        else {
          own.args.forEach(function (a) { wordChecks(slide, a, inside); });
          wordChecks(slide, fillIn(own.cmd, []), (inside || []).concat([own.name]));
        }
        i += own.length; continue;
      }
      if ((m = /^\\end\{[^{}]*\}/.exec(rest) || /^\\[a-zA-Z]+/.exec(rest))) {
        msg = (inside ? inside[0] + ' contains ' + m[0] + ', which' : m[0]) + (/^\\end\{/.test(m[0]) ? ' has no ' + m[0].replace('end', 'begin') + ' on this slide' : WORD_CMD.test(m[0] + '{') || WORD_CMD.test(m[0] + '{}{') ? ' needs its words in braces, as in ' + m[0] + (/^\\(href|goto|textcolor)$/.test(m[0]) ? '{...}' : '') + '{...}' : OWN_LINE.test(m[0]) ? ' needs a line of its own' : inFormulas(m[0]) ? ' works only in a formula' : ' is not a command here, so it shows as typed');
        say(msg); i += m[0].length; continue;
      }
      i++;
    }
  }

  // \textcolor with a name the engine does not know, or a color too pale to read on white
  function colorChecks(st, text) {
    var re = /\\textcolor(?:<[^>]*>)?\{\s*([^{}]*?)\s*\}/g, m;
    while ((m = re.exec(text))) {
      var name = m[1], spare = SPARE.indexOf(name) >= 0, hex = spare ? CHECK_COLORS[name] : hexColor(name) || (C.hasOwnProperty(name) ? C[name] : null), msg = null;
      if (!hex && !colorClass(name)) msg = 'unknown color ' + name + '; use c1 to c9, a palette name, or #hex';
      else if (hex && !/^c[1-4]$/.test(name)) {
        var r = contrastOnWhite(hex);
        if (r < 3) msg = 'color ' + name + ' is ' + (r < 2.95 ? r.toFixed(1) : r.toFixed(2)) + ':1 on the background, below the 3:1 minimum; ' + (spare ? 'set ' + name + ' in the theme' : 'c1 to c9 are safe');
      }
      if (msg && st.slide.checks.indexOf(msg) < 0) st.slide.checks.push(msg);
    }
  }

  function finishSlide(slide, st) {
    slide.steps = Math.max(0, st.m, st.top);
    checkSteps(slide);
  }

  // Frames a js figure needs, read from literal tests on `local` in its code.
  // For each test we record the frame at which it can first change value.
  var LOCAL_TEST = /\blocal\s*(>=|>|<=|<|===|==|!==|!=)\s*(\d+)|(\d+)\s*(<=|<|>=|>|===|==|!==|!=)\s*local\b/g;
  var FLIP = { '<=': '>=', '<': '>', '>=': '<=', '>': '<', '===': '===', '==': '==', '!==': '!==', '!=': '!=' };
  function readFrames(code) {
    var tests = [], m, re = new RegExp(LOCAL_TEST.source, 'g');
    var clean = code.replace(/\/\/[^\n]*/g, '').replace(/\/\*[\s\S]*?\*\//g, '');
    while ((m = re.exec(clean))) {
      var op = m[1] || FLIP[m[4]], k = +(m[2] !== undefined ? m[2] : m[3]);
      var at = (op === '>' || op === '<=') ? k + 1 : k;
      var changes = (op === '===' || op === '==' || op === '!==' || op === '!=') ? [k, k + 1] : [at];
      tests.push({ text: m[0].replace(/\s+/g, ' '), at: at, changes: changes });
    }
    var usesLocal = /\blocal\b/.test(clean);
    // local used other than in a literal test (PRESET[local], local / 3): the figure may
    // change at any frame, so every frame counts as a change.
    var otherUses = (clean.match(/\blocal\b/g) || []).length > tests.length;
    var usesStep = /\bstep\s*(>=|>|<=|<|===|==|!==|!=)\s*\d|\d\s*(<=|<|>=|>|===|==|!==|!=)\s*step\b/.test(clean);
    var needed = tests.reduce(function (a, t) { return Math.max(a, t.at); }, 0);
    return { tests: tests, frames: tests.length ? needed + 1 : 0, usesLocal: usesLocal, otherUses: otherUses, usesStep: usesStep };
  }

  // Idle steps, unreachable tests, and the other checks.
  function checkSteps(slide) {
    var N = slide.steps, tl = slide.timeline;
    tl.forEach(function (e) {
      if (e.kind !== 'figure') return;
      var who = 'figure ' + e.index;
      var n = e.frames;
      if (e.explicitFrames && e.read.tests.length) {
        e.read.tests.forEach(function (t) {
          if (t.at >= n) slide.checks.push(who + ' tests "' + t.text + '", which never changes in its ' + n + ' step' + (n > 1 ? 's' : ''));
        });
        if (e.read.frames && e.read.frames < n) slide.checks.push(who + ' has frames=' + n + ' but its tests on local use ' + e.read.frames);
      }
      if (e.read.usesLocal && !e.read.tests.length && !e.explicitFrames) {
        slide.checks.push(who + ' uses local in a way the engine cannot count; add frames=');
      }
      if (e.read.usesStep) slide.checks.push(who + ' tests step; local counts from the figure\'s first step');
      if (isFinite(e.to) && e.to - e.from + 1 < n) {
        slide.checks.push(who + ' is visible for ' + (e.to - e.from + 1) + ' step' + (e.to > e.from ? 's' : '') + ' but has ' + n + ' steps of its own');
      }
    });
    for (var s = 1; s <= N; s++) {
      var active = tl.some(function (e) {
        if (e.from === s) return true;
        if (isFinite(e.to) && e.to + 1 === s) return true;
        if (e.kind === 'figure' || e.kind === 'plot' || e.kind === 'code') {
          var lastFrame = Math.min(isFinite(e.to) ? e.to : Infinity, e.from + e.frames - 1);
          if (s <= e.from || s > lastFrame) return false;
          if (e.opaque) return true;
          return e.changes.indexOf(s - e.from) >= 0;
        }
        return false;
      });
      if (!active) slide.checks.push('step ' + s + ' changes nothing');
    }
  }

  function newerThan(a, b) { // version numbers, part by part: 0.10 is newer than 0.9
    a = a.split('.'); b = b.split('.');
    for (var k = 0; k < Math.max(a.length, b.length); k++) { var d = (+a[k] || 0) - (+b[k] || 0); if (d) return d > 0; }
    return false;
  }
  // Problems worth showing the author: a deck for a newer version, formulas in plots
  // that cannot be read, and the step checks for each slide.
  function checkDeck(meta, slides, theme) {
    var out = [], v = meta.tangentdeck.trim();
    if (v && !/^\d+(\.\d+)*$/.test(v)) out.push('\\tangentdeck{' + v + '}: write a version number, such as ' + DECK_VERSION);
    else if (v && newerThan(v, VERSION)) out.push('this deck asks for TangentDeck ' + v + ' or newer, and this is ' + VERSION + '. Some of it may not show. The newest is at ' + HOME);
    if (theme) {
      theme.problems.forEach(function (p) { out.push(p); });
      if (theme.name !== 'tangent') themeContrastProblems(theme.colors, theme.spare).forEach(function (p) { out.push('theme ' + theme.name + ': ' + p); });
    }
    (meta.wordProblems || []).forEach(function (p) { out.push(p); });
    if (meta.timers && !START_RE.test(meta.timers)) out.push('\\timers{' + meta.timers + '}: write advance, auto, or click');
    if (!/^\s*(on|off|yes|no|true|false|1|0)\s*$/i.test(meta.chevron)) out.push('\\chevron{' + meta.chevron + '}: write on or off');
    slides.forEach(function (s, si) {
      var where = 'slide ' + (si + 1);
      (function walk(bs) {
        bs.forEach(function (b) {
          if (b.type === 'plot') {
            [['f', b.cfg.f], ['f2', b.cfg.f2]].forEach(function (pair) {
              if (!pair[1]) return;
              var c = compileExpr(pair[1]);
              if (c.error) out.push(where + ', ' + pair[0] + ': ' + c.error.message);
              c.warnings.forEach(function (w) { out.push(where + ', ' + pair[0] + ': ' + w); });
            });
            var T = (theme && theme.colors) || DEFAULT_THEME;
            [['style', b.cfg.style], ['style2', b.cfg.style2], ['secant.style', b.cfg.secantStyle], ['tangent.style', b.cfg.tangentStyle]]
              .forEach(function (st) {
                String(st[1] || '').split(',').forEach(function (part) {
                  var q = part.trim();
                  if (!q || DASHES.hasOwnProperty(q) || /^\d+(\.\d+)?$/.test(q)) return;
                  var col = plotColor(q, T);
                  if (!col) out.push(where + ', ' + st[0] + ': ' + q + ' is not a color, dash (solid, dashed, dotted), or width');
                  else if (contrastRatio(col, T.background) < 3) {
                    out.push(where + ', ' + st[0] + ': ' + q + ' is ' + contrastRatio(col, T.background).toFixed(1) + ':1 on the background, below 3:1');
                  }
                });
              });
          }
          if (b.blocks) walk(b.blocks);
          if (b.cols) b.cols.forEach(walk);
        });
      })(s.blocks);
      (s.checks || []).forEach(function (c) { if (c.charAt(0) !== '~') out.push(where + ': ' + c); });
    });
    // missing alt text last, so it never hides a problem that breaks a slide
    slides.forEach(function (s, si) {
      (s.checks || []).forEach(function (c) { if (c.charAt(0) === '~') out.push('slide ' + (si + 1) + ': ' + c.slice(1)); });
    });
    return out;
  }

  var BEGIN_RE = /^\\begin\{([\w*]+)\}\s*(?:<([^>]*)>)?\s*(?:\[((?:"[^"]*"|[^\]])*)\])?\s*(?:\{([\s\S]*)\})?\s*$/;
  /* ---------- linked images ----------
     \includegraphics<spec>[width=600, align=center, alt="..."]{figures/name.svg}
     The path is relative to the published HTML file; the image is never copied into the deck.
     width, height  slide units (the slide is 1920 x 1080), or 60%, or 0.6\textwidth
     align          left | center | right          at = x:y  places the top left corner on the slide
     alt            description for screen readers and the PDF; alt="" marks a decorative image     */
  var GRAPHIC_RE = /^\\includegraphics\s*(?:<([^>]*)>)?\s*(?:\[((?:"[^"]*"|[^\]])*)\])?\s*\{([^}]*)\}\s*$/;
  function graphicLength(v) {
    var m = String(v).trim().match(/^(\d*\.?\d+)?\s*\\(?:text|line|column)width$/);
    if (m) return Math.round((m[1] === undefined ? 1 : +m[1]) * 1000) / 10 + '%';
    m = String(v).trim().match(/^(\d*\.?\d+)\s*(px|%)?$/);
    return m && +m[1] > 0 ? m[1] + (m[2] || 'px') : null;
  }
  // Paths that work in the editor but break once the deck is on a web site.
  function pathProblem(f) {
    if (!f) return 'an image has no file name';
    if (/^(file:|[A-Za-z]:[\\/]|~|\/(Users|home|Volumes)\/)/.test(f)) return f + ' is a path on one computer; use a path relative to the deck, such as figures/name.svg';
    if (/\\/.test(f)) return f + ': write / between folders, not \\';
    if (/\.(pdf|eps|ps|tiff?|heic)$/i.test(f)) return f + ': browsers cannot show this format; convert it to SVG (best for line art) or PNG';
    if (!/^data:/.test(f) && !/\.(svg|png|jpe?g|gif|webp|avif)([?#]|$)/i.test(f)) return f + ' needs its file extension';
    return null;
  }
  function makeGraphic(m, st) {
    var r = interval(st, m[1]), o = options(m[2] || ''), file = m[3].trim(), ck = st.slide.checks;
    var b = { type: 'graphic', file: file, width: '', height: '', align: 'center', at: null, caption: o.kv.caption || '',
      alt: o.kv.alt === undefined ? null : o.kv.alt, from: r.from, to: r.to, index: st.count.graphics++ };
    var p = pathProblem(file);
    if (p) ck.push(p);
    Object.keys(o.kv).forEach(function (key) {
      var v = o.kv[key];
      if (key === 'width' || key === 'height') {
        var len = graphicLength(v);
        if (!len || (key === 'height' && /%/.test(len))) ck.push(file + ': ' + key + '=' + v + ' is not a length; use a number of slide units' + (key === 'width' ? ' or a percent' : ''));
        else b[key] = len;
      } else if (key === 'align') {
        if (/^(left|center|right)$/.test(v)) b.align = v; else ck.push(file + ': align is left, center, or right');
      } else if (key === 'at') {
        var q = v.split(/[:,]/).map(function (z) { return numExpr(z, NaN); });
        if (q.length === 2 && isFinite(q[0]) && isFinite(q[1])) b.at = q; else ck.push(file + ': write at = x:y, such as at=1200:300');
      } else if (key !== 'alt' && key !== 'caption') ck.push(file + ': unknown setting ' + key);
    });
    Object.keys(o.flags).forEach(function (f) { ck.push(file + ': unknown setting ' + f); });
    if (b.alt === null) ck.push('~' + (file || 'image') + ' has no alt text; add alt="..." (or alt="" if it is only decoration)');
    use(st, 'image', r.from, r.to, { absolute: !!m[1] });
    return b;
  }
  // Editors set a resolver to show files from an opened folder; a published deck uses the path as written.
  var fileResolver = null;
  function graphicURL(f) {
    if (fileResolver) return fileResolver(f);
    return /^(https?:|data:|blob:)/.test(f) ? f : f.split('/').map(encodeURIComponent).join('/');
  }
  function graphicHTML(b) {
    var one = !!b.width !== !!b.height, css = 'display:block;' +
      (b.at ? '' : 'max-width:100%;margin:0 ' + (b.align === 'left' ? 'auto 0 0' : b.align === 'right' ? '0 0 auto' : 'auto') + ';') +
      (b.width ? 'width:' + (b.at && /%/.test(b.width) ? parseFloat(b.width) * 19.2 + 'px' : b.width) + ';' : '') + (b.height ? 'height:' + b.height + ';' : '') +
      (one ? '' : b.width ? 'object-fit:contain;' : '');
    return '<figure class="lec-graphic' + (b.at ? ' lec-graphic--at' : '') + '" data-graphic="' + b.index + '" data-file="' + escAttr(b.file) + '"' +
      gate(b.from, b.to) + (/\.(jpe?g|avif)([?#]|$)/i.test(b.file) ? ' data-photo="1"' : '') + (b.at ? ' style="left:' + b.at[0] + 'px;top:' + b.at[1] + 'px"' : '') + '>' +
      '<img src="' + escAttr(graphicURL(b.file)) + '" alt="' + escAttr(b.alt || '') + '" draggable="false" style="' + css + '">' +
      (b.caption ? '<figcaption class="lec-caption" style="text-align:' + (b.at ? 'center' : b.align) + '">' + inline(b.caption) + '</figcaption>' : '') + '</figure>';
  }
  // Images with at=x:y sit on the slide itself, outside the text. Overlay blocks around them still apply.
  function placedHTML(blocks) {
    return blocks.map(function (b) {
      if (b.type === 'graphic') return b.at ? graphicHTML(b) : '';
      var inner = b.cols ? b.cols.map(placedHTML).join('') : b.blocks ? placedHTML(b.blocks) : '';
      if (!inner || b.from === undefined) return inner;
      return '<div' + gate(b.from, b.to, b.only ? 'none' : '') + '>' + inner + '</div>';
    }).join('');
  }
  // Every image, in source order; all: also the pictures behind slides.
  function graphics(parsed, all) {
    var out = [];
    parsed.slides.forEach(function (s, si) {
      if (all && s.opts && s.opts.image) out.push({ slide: si, file: s.opts.image, alt: s.opts.alt, cover: true });
      (function walk(bs) {
        bs.forEach(function (b) {
          if (b.type === 'graphic') out.push({ slide: si, file: b.file, alt: b.alt, index: b.index, block: b });
          if (b.blocks) walk(b.blocks);
          if (b.cols) b.cols.forEach(walk);
        });
      })(s.blocks);
    });
    return out;
  }

  /* Code: \begin{code}[python, numbers, highlight="1 | 3-5 | 7"]. Each part of highlight is a step. */
  var WORDS = {
    python: 'and as assert async await break class continue def del elif else except False finally for from global if import in is lambda None nonlocal not or pass raise return True try while with yield match case',
    java: 'abstract boolean break byte case catch char class const continue default do double else enum extends false final finally float for if implements import instanceof int interface long new null package private protected public return short static super switch this throw throws true try var void while',
    c: 'auto bool break case char class const constexpr continue default delete do double else enum extern false float for goto if inline int long namespace new nullptr private public return short signed sizeof static struct switch template this throw true try typedef typename union unsigned using virtual void volatile while include define ifdef ifndef endif',
    javascript: 'async await break case catch class const continue debugger default delete do else export extends false finally for from function if import in instanceof let new null of return static super switch this throw true try typeof undefined var void while yield',
    r: 'break else FALSE for function if in Inf NA NaN next NULL repeat return TRUE while library',
    julia: 'abstract baremodule begin break catch const continue do else elseif end export false finally for function global if import in let local macro module mutable nothing quote return struct true try type using while',
    matlab: 'break case catch else elseif end for function global if otherwise parfor persistent return switch try while true false',
    sql: 'select from where and or not in is null join left right inner outer on group by order having limit insert into values update set delete create table as distinct union all case when then else end count sum avg min max',
    haskell: 'case class data deriving do else if import in infix infixl infixr instance let module newtype of then type where',
    rust: 'as async await break const continue crate else enum extern false fn for if impl in let loop match mod move mut pub ref return self Self static struct super trait true type unsafe use where while',
    shell: 'if then else elif fi for while do done case esac function in return export local echo cd', text: ''
  };
  var SAME = { py: 'python', cpp: 'c', 'c++': 'c', csharp: 'java', 'c#': 'java', js: 'javascript', ts: 'javascript', typescript: 'javascript', bash: 'shell', sh: 'shell', octave: 'matlab', kotlin: 'java', plain: 'text', none: 'text', tex: 'latex' };
  function codeTokens(line, lang, state) {
    var hash = /^(python|r|julia|shell)$/.test(lang), pct = /^(matlab|latex)$/.test(lang), dash = /^(sql|haskell)$/.test(lang), out = '', i = 0, m;
    var words = WORDS[lang] || '', set = {}; words.split(' ').forEach(function (w) { set[lang === 'sql' ? w.toLowerCase() : w] = 1; });
    var put = function (c, t) { out += c ? '<span class="lec-' + c + '">' + esc(t) + '</span>' : esc(t); };
    if (lang === 'text') return esc(line);
    while (i < line.length) {
      var rest = line.slice(i);
      if (state.open) {
        var e = rest.indexOf(state.open), stop = e < 0 ? rest.length : e + state.open.length;
        put(state.kind, rest.slice(0, stop)); i += stop; if (e >= 0) state.open = ''; continue;
      }
      if (lang === 'python' && (m = /^("""|''')/.exec(rest))) { put('s', m[0]); state.open = m[0]; state.kind = 's'; i += 3; continue; }
      if (/^(java|c|javascript|rust|sql)$/.test(lang) && rest.indexOf('/*') === 0) { put('r', '/*'); state.open = '*/'; state.kind = 'r'; i += 2; continue; }
      if (hash && rest[0] === '#' || pct && rest[0] === '%' || dash && rest.indexOf('--') === 0 || !hash && !pct && !dash && rest.indexOf('//') === 0) { put('r', rest); break; }
      if (lang === 'latex') { m = /^\\([A-Za-z]+\*?|.)/.exec(rest); if (m) { put('k', m[0]); i += m[0].length; continue; } put('', rest[0]); i++; continue; }
      if ((m = /^"(?:[^"\\]|\\.)*"?/.exec(rest)) || lang !== 'matlab' && lang !== 'julia' && lang !== 'haskell' && lang !== 'rust' && (m = /^'(?:[^'\\]|\\.)*'?/.exec(rest)) || lang === 'javascript' && (m = /^`[^`]*`?/.exec(rest))) { put('s', m[0]); i += m[0].length; continue; }
      if ((m = /^(0x[\da-f]+|\d[\d_]*(\.\d+)?(e[+-]?\d+)?)/i.exec(rest))) { put('n', m[0]); i += m[0].length; continue; }
      if ((m = /^[A-Za-z_][\w]*/.exec(rest))) { put(set[lang === 'sql' ? m[0].toLowerCase() : m[0]] ? 'k' : /^\s*\(/.test(rest.slice(m[0].length)) ? 'f' : '', m[0]); i += m[0].length; continue; }
      put('', rest[0]); i++;
    }
    return out;
  }
  function makeCode(spec, opt, lines, st) {
    var o = options(opt), ck = st.slide.checks, lang = String(o.kv.language || '').toLowerCase(), r = interval(st, spec);
    Object.keys(o.flags).forEach(function (f) { if (f === 'numbers' || f === 'lines') o.kv.numbers = 'on'; else lang = f; });
    lang = SAME[lang] || lang || 'text';
    if (WORDS[lang] === undefined && lang !== 'latex') { ck.push('code: ' + lang + ' has no colors here, so it shows as plain text'); lang = 'text'; }
    Object.keys(o.kv).forEach(function (k) { if (!/^(language|numbers|highlight|size)$/.test(k)) ck.push('code: unknown setting ' + k); });
    var l = lines.map(function (x) { return x.replace(/\t/g, '    ').replace(/\s+$/, ''); });
    while (l.length && !l[0]) l.shift(); while (l.length && !l[l.length - 1]) l.pop();
    var pad = Math.min.apply(null, l.filter(Boolean).map(function (x) { return x.match(/^ */)[0].length; }).concat(99));
    l = l.map(function (x) { return x.slice(pad); });
    var parts = o.kv.highlight === undefined ? [] : o.kv.highlight.split('|').map(function (p) {
      var on = [];
      p.split(/[,\s]+/).filter(Boolean).forEach(function (q) {
        var m = q.match(/^(\d+)(?:-(\d+))?$/); if (!m || +m[1] < 1 || +(m[2] || m[1]) > l.length) { ck.push('code: there is no line ' + q + ' to highlight'); return; }
        for (var k = +m[1]; k <= +(m[2] || m[1]); k++) on.push(k);
      });
      return on;
    });
    var state = { open: '' }, longest = Math.max.apply(null, l.map(function (x) { return x.length; }).concat(1)) + (o.kv.numbers ? 4 : 0);
    var fits = Math.floor((st.width - 60) / (longest * 0.602) * 10) / 10;
    if (fits < 19) ck.push('code: the longest line has ' + longest + ' characters and is too wide for its place; break it, or give the code more room');
    use(st, 'code', r.from, r.to, { frames: Math.max(1, parts.length), opaque: true, lastUsed: r.from + Math.max(1, parts.length) - 1 });
    return { type: 'code', lang: lang, html: l.map(function (x) { return codeTokens(x, lang, state); }), parts: parts, numbers: !!o.kv.numbers && !/^(off|no)$/.test(o.kv.numbers), fits: Math.max(14, fits), size: numExpr(o.kv.size || '1', 1), from: r.from, to: r.to };
  }

  function parseBlocks(lines, st) {
    var blocks = [], i = 0;
    while (i < lines.length) {
      var t = lines[i].trim(), m;
      if (t === '' || t.charAt(0) === '%') { i++; continue; }
      if (t === '\\pause') { pause(st); i++; continue; }
      if ((m = t.match(/^\\heading(?:<([^>]*)>)?\{([\s\S]*)\}$/))) {
        var rh = interval(st, m[1]);
        use(st, 'text', rh.from, rh.to, { label: m[2].slice(0, 40) });
        colorChecks(st, ownWords(m[2])); wordChecks(st.slide, m[2]);
        blocks.push({ type: 'heading', text: m[2], from: rh.from, to: rh.to }); i++; continue;
      }
      if ((m = t.match(/^\\vspace\{\s*(-?\d*\.?\d+)\s*(em|ex|px)?\s*\}$/))) {
        blocks.push({ type: 'space', size: m[1] + (m[2] || 'px') }); i++; continue;
      }
      if ((m = t.match(/^\\timer(?:<([^>]*)>)?(?:\[([^\]]*)\])?\{([^}]*)\}$/))) {
        var rt = interval(st, m[1]), secs = seconds(m[3]);
        var ot = options(m[2] || ''), up = !!ot.flags.up;   // up: from 0, to the limit in the braces if there is one
        if (!(secs > 0) && !(up && !m[3].trim())) st.slide.checks.push('\\timer{' + m[3] + '} needs a number of seconds, or m:ss');
        use(st, 'timer', rt.from, rt.to);
        blocks.push({ type: 'timer', secs: secs > 0 ? secs : up ? 0 : 60, up: up, plain: !!ot.flags.seconds, size: clamp(num(ot.kv.size, 1), 0.5, 6), from: rt.from, to: rt.to, start: startOf(ot.kv.start, st) }); i++; continue;
      }
      if (t === '\\medskip' || t === '\\bigskip' || t === '\\vfill') {
        blocks.push({ type: 'space', size: t === '\\vfill' ? 'fill' : (t === '\\bigskip' ? 44 : 22) }); i++; continue;
      }
      if ((m = t.match(/^\\(view|mark)\s*(?:<([^>]*)>)?\s*(?:\[((?:"[^"]*"|[^\]])*)\])?\s*(?:\{([\s\S]*)\})?\s*$/))) { blocks.push(onPicture(m, st)); i++; continue; }
      if ((m = t.match(GRAPHIC_RE))) {
        blocks.push(makeGraphic(m, st)); i++; continue;
      }
      if ((m = t.match(BEGIN_RE))) {
        var env = m[1], spec = m[2] || '', opt = m[3] || '', arg = m[4] || '';
        var ce = codeEnd(lines, i);
        if (ce > i) { blocks.push(makeCode(spec, opt, lines.slice(i + 1, ce), st)); i = ce + 1; continue; }
        var inner = [], depth = 1; i++;
        while (i < lines.length) {
          var s2 = lines[i].trim();
          if (s2.indexOf('\\begin{' + env + '}') === 0) depth++;
          if (s2.indexOf('\\end{' + env + '}') === 0) { depth--; if (!depth) break; }
          inner.push(lines[i]); i++;
        }
        if (depth) st.slide.checks.push('\\begin{' + env + '} has no \\end{' + env + '} on this slide');
        i++;
        blocks.push(makeEnv(env, spec, opt, arg, inner, st));
        continue;
      }
      var para = [], startIdx = i;
      while (i < lines.length) {
        var s3 = lines[i].trim();
        if (s3 === '' || s3 === '\\pause' || /^\\(begin|includegraphics|medskip|bigskip|vfill|heading|vspace|timer|view|mark)\b/.test(s3)) break;
        para.push(lines[i]); i++;
      }
      // Half-typed \begin{ etc: consume the line rather than spin.
      if (i === startIdx) { para.push(lines[i]); i++; }
      if (para.length) {
        var text = para.join('\n');
        use(st, 'text', st.c, Infinity, { label: text.slice(0, 40) });
        scanInline(st, text);
        blocks.push({ type: 'para', text: text, from: st.c });
      }
    }
    return blocks;
  }

  // "90" or "1:30"
  function seconds(v) {
    var m = String(v || '').trim().match(/^(\d+):(\d{1,2})$/);
    if (m) return +m[1] * 60 + +m[2];
    var n = numExpr(v, NaN);
    return isFinite(n) ? Math.round(n) : NaN;
  }

  // Options like "5 7, parallel, gap=40" or 'size=900x500, caption="Two curves, one tangent"'.
  // A value in double quotes may contain commas.
  function options(opt) {
    var out = { nums: [], flags: {}, kv: {} };
    var re = /\s*(?:(\w+)\s*=\s*("([^"]*)"|[^,]*)|([^,]*))\s*(?:,|$)/g, m, src = String(opt || '');
    while (re.lastIndex < src.length && (m = re.exec(src))) {
      if (m[0] === '') { re.lastIndex++; continue; }
      if (m[1]) { out.kv[m[1].toLowerCase()] = (m[3] !== undefined ? m[3] : m[2]).trim(); continue; }
      var p = (m[4] || '').trim();
      if (!p) continue;
      if (/^[\d.\s:]+$/.test(p)) out.nums = out.nums.concat(p.split(/[\s:]+/).filter(Boolean).map(Number));
      else out.flags[p.toLowerCase()] = true;
    }
    return out;
  }

  function splitColumns(lines) {
    var cols = [[]], depth = 0;
    lines.forEach(function (ln) {
      var t = ln.trim();
      if (/^\\begin\{columns\}/.test(t)) depth++;
      if (/^\\end\{columns\}/.test(t)) depth--;
      if (!depth && (t === '\\columnbreak' || t === '\\column')) { cols.push([]); return; }
      cols[cols.length - 1].push(ln);
    });
    return cols;
  }

  function makeEnv(env, spec, opt, arg, lines, st) {
    // An overlay spec on a block environment wraps the whole block in that interval.
    if (spec && env !== 'js' && env !== 'plot' && env !== 'uncover' && env !== 'only') {
      var r0 = range(spec);
      use(st, 'block', r0.from, r0.to);
      var innerBlock = makeEnv(env, '', opt, arg, lines, st);
      return { type: 'gate', from: r0.from, to: r0.to, only: false, blocks: [innerBlock] };
    }
    if (env === 'uncover' || env === 'only') {
      var r1 = interval(st, spec);
      use(st, 'block', r1.from, r1.to, { only: env === 'only' });
      return { type: 'gate', from: r1.from, to: r1.to, only: env === 'only', blocks: parseBlocks(lines, st) };
    }
    if (env === 'center' || env === 'flushright' || env === 'flushleft') {
      return { type: 'align', how: env, blocks: parseBlocks(lines, st) };
    }
    if (env === 'youtry') {
      var oy = options(opt), secsY = oy.nums.length ? oy.nums[0] : oy.kv.time !== undefined ? seconds(oy.kv.time) : 60;
      if (/^(none|off|0)$/i.test(String(oy.kv.time || '')) || oy.flags.notimer) secsY = 0;
      var fromY = st.c, wY = st.width;
      wordChecks(st.slide, arg);
      use(st, 'box', fromY, Infinity);
      st.width = wY - 62;
      var innerY = parseBlocks(lines, st);
      st.width = wY;
      if (secsY > 0) use(st, 'timer', fromY, Infinity);
      return { type: 'box', kind: 'youtry', name: arg, blocks: innerY, from: fromY, timer: secsY > 0 ? secsY : 0, start: startOf(oy.kv.start, st) };
    }
    if (env === 'itemize' || env === 'enumerate') {
      var items = [], cur = null;
      lines.forEach(function (ln) {
        var t = ln.trim();
        if (t === '\\pause') { pause(st); return; }
        var m = t.match(/^\\item\s*(?:<([^>]*)>)?\s*(?:\[([^\]]*)\])?\s*([\s\S]*)$/);
        if (m) {
          var r = interval(st, m[1]);
          use(st, 'item', r.from, r.to, { label: m[3].slice(0, 40) });
          cur = { text: m[3], marker: m[2] === undefined ? null : m[2], from: r.from, to: r.to, sub: /^\s{2,}/.test(ln) };
          items.push(cur);
        }
        else if (cur) cur.text += '\n' + t;
      });
      items.forEach(function (it) { scanInline(st, it.text); });
      return { type: 'list', ordered: env === 'enumerate', items: items, tight: /tight/.test(opt) };
    }
    if (env === 'align' || env === 'align*' || env === 'equation' || env === 'gather') {
      var groups = [], g = [], from0 = st.c;
      function flush() {
        var src = g.join('\n');
        if (src.trim()) { use(st, 'math', st.c, Infinity); colorChecks(st, src); groups.push({ src: src, from: st.c }); }
        g = [];
      }
      lines.forEach(function (ln) {
        if (ln.trim() === '\\pause') { flush(); pause(st); }
        else g.push(ln);
      });
      flush();
      if (!groups.length) groups.push({ src: '', from: from0 });
      return { type: 'math', groups: groups, env: env === 'equation' ? 'equation' : 'aligned' };
    }
    var ALIAS = { lemma: ['theorem', 'Lemma'], proposition: ['theorem', 'Proposition'], corollary: ['theorem', 'Corollary'],
      principle: ['note', 'Principle'], conjecture: ['note', 'Conjecture'], challenge: ['question', 'Challenge'],
      openproblem: ['question', 'Open problem'] };
    var boxLabel = '';
    if (ALIAS[env]) { boxLabel = ALIAS[env][1]; env = ALIAS[env][0]; }
    if (env === 'theorem' || env === 'definition' || env === 'example' || env === 'note' || env === 'proof' ||
        env === 'question' || env === 'box') {
      var from = st.c, w0 = st.width;
      wordChecks(st.slide, arg);
      use(st, 'box', from, Infinity);
      st.width = w0 - (env === 'box' ? 60 : 62);
      var inner = parseBlocks(lines, st), own = null;
      st.width = w0;
      if (env === 'box') {
        var ob = options(opt).kv; own = { color: ob.color || '', fill: ob.fill || '', title: arg || ob.title || '' };
        ['color', 'fill'].forEach(function (k) { if (own[k] && !boxColor(own[k])) { st.slide.checks.push('box: ' + k + '=' + own[k] + ' is not a color; use c1 to c9, a theme or palette name, or #rrggbb'); own[k] = ''; } });
        Object.keys(ob).forEach(function (k) { if (!/^(color|fill|title)$/.test(k)) st.slide.checks.push('box: unknown setting ' + k); });
      }
      return { type: 'box', kind: env, label: boxLabel, name: arg, blocks: inner, from: from, own: own };
    }
    if (env === 'quote' || env === 'quotation') {
      var oq = options(opt), fromQ = st.c, wQ = st.width;
      Object.keys(oq.kv).forEach(function (k) { if (!/^(by|source)$/.test(k)) st.slide.checks.push('quote: unknown setting ' + k); });
      use(st, 'box', fromQ, Infinity); st.width = wQ - 92;
      var innerQ = parseBlocks(lines, st); st.width = wQ;
      return { type: 'quote', by: oq.kv.by || arg || '', source: oq.kv.source || '', blocks: innerQ, from: fromQ };
    }
    if (env === 'verse') {
      var ov = options(opt), vl = lines.slice(), nv = 0, every = Math.round(numExpr(ov.kv.numbers || '0', 0)), groupsV = [];
      while (vl.length && !vl[0].trim()) vl.shift(); while (vl.length && !vl[vl.length - 1].trim()) vl.pop();
      var least = Math.min.apply(null, vl.filter(function (l) { return l.trim() && l.trim() !== '\\pause'; }).map(function (l) { return l.match(/^\s*/)[0].length; }).concat(99));
      vl.forEach(function (l) {
        var tv = l.trim();
        if (tv === '\\pause') { pause(st); return; }
        if (tv.charAt(0) === '%') return;
        use(st, 'text', st.c, Infinity, { label: tv.slice(0, 40) }); scanInline(st, tv);
        if (tv) nv++;
        groupsV.push({ text: tv.replace(/\\\\\s*$/, ''), pad: tv ? l.match(/^\s*/)[0].length - least : 0, no: tv && every && nv % every === 0 ? nv : 0, from: st.c });
      });
      return { type: 'verse', lines: groupsV, numbers: every };
    }
    if (env === 'columns') {
      var o = options(opt), parts = splitColumns(lines), cols;
      var ratio = parts.map(function (_, k) { return o.nums[k] > 0 ? o.nums[k] : 1; });
      var gap = num(o.kv.gap, 56), total = ratio.reduce(function (a, b) { return a + b; }, 0), wC = st.width;
      var colWidth = function (k) { return (wC - gap * (ratio.length - 1)) * ratio[k] / total; };
      if (o.flags.parallel) {
        var c0 = st.c, m0 = st.m, cEnd = st.c, mEnd = st.m;
        cols = parts.map(function (colLines, k) {
          st.c = c0; st.m = m0; st.width = colWidth(k);
          var bl = parseBlocks(colLines, st);
          cEnd = Math.max(cEnd, st.c); mEnd = Math.max(mEnd, st.m);
          return bl;
        });
        st.c = cEnd; st.m = mEnd;
      } else {
        cols = parts.map(function (colLines, k) { st.width = colWidth(k); return parseBlocks(colLines, st); });
      }
      st.width = wC;
      return { type: 'cols', cols: cols, ratio: ratio, gap: gap };
    }
    if (env === 'table' || env === 'tabular') {
      var rows = [], fromT = st.c;
      lines.forEach(function (ln) {
        var t = ln.trim().replace(/\\\\\s*$/, '');
        if (!t || t === '\\hline') return;
        rows.push(t.split('&').map(function (c) { return c.trim(); }));
      });
      use(st, 'table', fromT, Infinity);
      rows.forEach(function (row) { row.forEach(function (c) { scanInline(st, c); }); });
      return { type: 'table', rows: rows, header: !/noheader/.test(opt), from: fromT };
    }
    if (env === 'plot') {
      var cfg = plotConfig(lines.join('\n'), opt);
      var rp = interval(st, spec);
      cfg.from = rp.from; cfg.to = rp.to;
      cfg.unknown.forEach(function (u) { st.slide.checks.push('plot ' + (st.figures + 1) + ': unknown setting ' + u); });
      if (cfg.w > st.width + 1) {
        st.slide.checks.push('plot ' + (st.figures + 1) + ' is ' + cfg.w + 'px wide but its column is ' + Math.floor(st.width) + 'px; it will shrink to fit');
      }
      st.figures++;
      use(st, 'plot', rp.from, rp.to, { frames: 1, opaque: true, index: st.figures, lastUsed: rp.from });
      return { type: 'plot', cfg: cfg };
    }
    if (env === 'js') {
      var oj = options(opt), code = lines.join('\n');
      var sz = String(oj.kv.size || '900x480').split(/\s*x\s*/);
      var read = readFrames(code);
      var explicit = oj.kv.frames !== undefined ? Math.max(1, num(oj.kv.frames, 1)) : 0;
      var n = explicit || read.frames || 1;
      var rj = interval(st, spec), sl = readSliders(oj.kv.sliders, st);
      var changes = [];
      read.tests.forEach(function (t) { changes = changes.concat(t.changes); });
      st.figures++;
      if (!oj.kv.alt && !oj.kv.caption) st.slide.checks.push('~figure ' + st.figures + ' has no alt text');
      if (num(sz[0], 900) > st.width + 1) {
        st.slide.checks.push('figure ' + st.figures + ' is ' + num(sz[0], 900) + 'px wide but its column is ' + Math.floor(st.width) + 'px; it will shrink to fit');
      }
      use(st, 'figure', rj.from, rj.to, {
        frames: n, explicitFrames: !!explicit, read: read, changes: changes,
        opaque: read.otherUses || (!read.tests.length && explicit > 1), index: st.figures, lastUsed: Math.min(rj.from + n - 1, rj.to)
      });
      return {
        type: 'js', sliders: sl, room: Math.floor(st.width), code: code, w: num(sz[0], 900), h: num(sz[1], 480), from: rj.from, to: rj.to, frames: n,
        still: oj.kv.still !== undefined ? Math.max(0, num(oj.kv.still, 0)) : null,
        hint: oj.kv.hint || '', caption: oj.kv.caption || '', alt: oj.kv.alt || ''
      };
    }
    // unknown environment: keep its contents as ordinary blocks
    st.slide.checks.push(env === 'twocol' ? '\\begin{twocol} is \\begin{columns} here' : 'unknown environment \\begin{' + env + '}');
    return { type: 'group', blocks: parseBlocks(lines, st) };
  }

  var GREEK = /^(alpha|beta|gamma|delta|epsilon|varepsilon|zeta|eta|theta|kappa|lambda|mu|nu|xi|rho|sigma|tau|phi|varphi|chi|psi|omega|Gamma|Delta|Theta|Lambda|Sigma|Phi|Psi|Omega)$/;
  // sliders="a=0:3:1, n=1:50:10:1": name = least : greatest : start : step. Start and step are optional.
  function readSliders(v, st) {
    var out = [];
    String(v || '').split(',').forEach(function (p) {
      if (!p.trim()) return;
      var m = p.match(/^\s*([A-Za-z]\w*)\s*=\s*(.+)$/), q = m ? m[2].split(':').map(function (z) { return numExpr(z, NaN); }) : [];
      if (q.length < 2 || q.length > 4 || !q.every(isFinite) || q[1] <= q[0]) { st.slide.checks.push('slider "' + p.trim() + '": write name=least:greatest:start:step'); return; }
      var gap = q[3] > 0 ? q[3] : Math.pow(10, Math.floor(Math.log(q[1] - q[0]) / Math.LN10) - 2) * 2;
      out.push({ name: m[1], min: q[0], max: q[1], start: clamp(q.length > 2 ? q[2] : (q[0] + q[1]) / 2, q[0], q[1]), step: +gap.toPrecision(3) });
    });
    return out;
  }
  // "lo:hi" where each end may be a constant formula such as -pi or 3/2
  function pair(v, d) {
    var parts = String(v).split(':');
    if (parts.length !== 2) parts = String(v).split(',');
    if (parts.length !== 2) return d;
    var lo = numExpr(parts[0], NaN), hi = numExpr(parts[1], NaN);
    return isFinite(lo) && isFinite(hi) ? [lo, hi] : d;
  }
  // "f(x)=x^2 @ 1.5": the label's math, and where along x to put it (default: near the right end)
  function curveLabel(v) {
    var at = null, m = String(v).match(/^([\s\S]*?)\s+@\s+(\S+)\s*$/);
    if (m) { at = numExpr(m[2], null); v = m[1]; }
    v = v.trim().replace(/^\$([\s\S]*)\$$/, '$1');
    return v ? { tex: v, at: at } : null;
  }
  // The y-range used when a plot gives none: the curves' extent, padded, and including 0.
  function autoRange(f, f2, x0, x1) {
    var lo = Infinity, hi = -Infinity;
    for (var k = 0; k <= 400; k++) {
      var xx = x0 + (x1 - x0) * k / 400, yy = f(xx);
      if (isFinite(yy)) { lo = Math.min(lo, yy); hi = Math.max(hi, yy); }
      if (f2) { var y2 = f2(xx); if (isFinite(y2)) { lo = Math.min(lo, y2); hi = Math.max(hi, y2); } }
    }
    if (!isFinite(lo)) { lo = -1; hi = 1; }
    var padv = (hi - lo || 2) * 0.16;
    return [Math.min(lo - padv, 0), hi + padv];
  }
  // Plot margins around the drawing area, in canvas pixels.
  function plotMargins(readout) { return { l: 74, r: 26, t: readout ? 74 : 26, b: 62 }; }
  // Tick labels in multiples of pi: 3π/2, −π, π/4.
  function piLabel(v) {
    var r = v / Math.PI;
    for (var q = 1; q <= 12; q++) {
      var p = Math.round(r * q);
      if (Math.abs(r * q - p) < 1e-6) {
        if (p === 0) return '0';
        var g = gcd(p, q); p /= g; var qq = q / g;
        var sign = p < 0 ? '\u2212' : '', ap = Math.abs(p);
        return sign + (ap === 1 ? '' : ap) + '\u03c0' + (qq === 1 ? '' : '/' + qq);
      }
    }
    return fmt(v);
  }
  function plotConfig(body, opt) {
    var cfg = {
      f: 'x^2', f2: '', domain: [-1, 3], range: null, a: 1, hval: 1.5, secant: false, tangent: false,
      riemann: 0, rtype: 'left', area: null, grid: true, w: 980, h: 520,
      xlabel: 'x', ylabel: 'y', caption: '', readout: null, points: '',
      label: null, label2: null, style: '', style2: '', secantStyle: '', tangentStyle: '', unknown: [],
      xticks: 0, yticks: 0, xticksPi: false, yticksPi: false, aspect: '', holes: '', holes2: '', sizeGiven: 0
    };
    (body + '\n' + opt.replace(/,/g, '\n')).split('\n').forEach(function (ln) {
      ln = ln.replace(/(^|[^\\])%.*$/, '$1');   // % starts a comment; \% is a percent sign
      var m = ln.trim().match(/^([\w.]+)\s*=\s*([\s\S]*)$/);
      if (!m) return;
      var k = m[1].toLowerCase(), v = m[2].trim();
      switch (k) {
        case 'f': case 'fn': cfg.f = v; break;
        case 'f2': cfg.f2 = v; break;
        case 'domain': cfg.domain = pair(v, cfg.domain); break;
        case 'range': cfg.range = /auto/i.test(v) ? null : pair(v, null); break;
        case 'a': cfg.a = numExpr(v, 1); cfg.hasA = true; break;
        case 'h': cfg.hval = numExpr(v, 1.5); break;
        case 'secant': cfg.secant = bool(v, true); break;
        case 'tangent': cfg.tangent = bool(v, true); break;
        case 'riemann':
          cfg.riemann = Math.round(num(v, -1));
          if (!(cfg.riemann >= 0 && cfg.riemann <= 1000)) { cfg.riemann = cfg.riemann > 1000 ? 1000 : 0; cfg.unknown.push('riemann = ' + v + ' (write a number of rectangles, at most 1000)'); }
          break;
        case 'rtype': cfg.rtype = v.toLowerCase(); break;
        case 'area': cfg.area = pair(v, null); break;
        case 'grid': cfg.grid = bool(v, true); break;
        case 'size':
          var s = v.split(/[x,\s]+/).filter(Boolean);
          cfg.w = Math.min(1680, num(s[0], 980)); cfg.h = Math.min(760, num(s[1], 520)); cfg.sizeGiven = s.length;
          break;
        case 'xticks': cfg.xticks = numExpr(v, 0); cfg.xticksPi = /pi|\u03c0/.test(v); break;
        case 'yticks': cfg.yticks = numExpr(v, 0); cfg.yticksPi = /pi|\u03c0/.test(v); break;
        case 'aspect': cfg.aspect = v.toLowerCase(); break;
        case 'holes': cfg.holes = v; break;
        case 'holes2': cfg.holes2 = v; break;
        case 'xlabel': cfg.xlabel = v; break;
        case 'ylabel': cfg.ylabel = v; break;
        case 'caption': cfg.caption = v; break;
        case 'alt': cfg.alt = v; break;
        case 'label': cfg.label = curveLabel(v); break;
        case 'label2': cfg.label2 = curveLabel(v); break;
        case 'style': cfg.style = v; break;
        case 'style2': cfg.style2 = v; break;
        case 'secant.style': cfg.secantStyle = v; break;
        case 'tangent.style': cfg.tangentStyle = v; break;
        case 'points': cfg.points = v; break;
        case 'readout': cfg.readout = bool(v, true); break;
        default: cfg.unknown.push(m[1]);
      }
    });
    if (cfg.readout === null) cfg.readout = !!(cfg.secant || cfg.riemann);
    // aspect = equal: one unit on x is as long as one unit on y. The height follows from the
    // width and the window; if that is too tall, the width shrinks instead.
    if (cfg.aspect === 'equal') {
      var M = plotMargins(cfg.readout), xs = cfg.domain[1] - cfg.domain[0];
      var yr = cfg.range || autoRange(compile(cfg.f), cfg.f2 ? compile(cfg.f2) : null, cfg.domain[0], cfg.domain[1]);
      var ys = yr[1] - yr[0];
      if (xs > 0 && ys > 0) {
        if (!cfg.range) cfg.range = yr;
        var ph = (cfg.w - M.l - M.r) * ys / xs;
        if (ph + M.t + M.b > 760) { ph = 760 - M.t - M.b; cfg.w = Math.round(ph * xs / ys + M.l + M.r); }
        cfg.h = Math.round(ph + M.t + M.b);
      }
    } else if (cfg.aspect) cfg.unknown.push('aspect = ' + cfg.aspect + ' (the only choice is equal)');
    return cfg;
  }

  /* ---------- block rendering ---------- */
  function gate(from, to, hide) {
    var s = ' data-from="' + (from || 0) + '"';
    if (to !== undefined && to !== Infinity) s += ' data-to="' + to + '"';
    if (hide) s += ' data-hide="' + hide + '"';
    return s;
  }
  var SC = 1; // deck type scale; a slide's own scale multiplies it (\slide[scale=0.9])
  // Canvas text sizes, with the same 19px floor as the stylesheet.
  function pxk(n, k) { return Math.max(19, Math.round(n * (k || SC))); }

  // A color for a box: a theme color by its short name follows the theme; palette names and #hex are fixed
  function boxColor(v) {
    v = String(v).trim();
    if (DEFAULT_THEME.hasOwnProperty(v)) return cssv(v);
    if (DEFAULT_THEME.hasOwnProperty('plot.' + v)) return cssv('plot.' + v);
    return colorValue(v);
  }
  function renderBlocks(blocks) {
    return blocks.map(renderBlock).join('');
  }
  function renderBlock(b) {
    switch (b.type) {
      case 'para':
        return '<p class="lec-p"' + gate(b.from) + '>' + inline(b.text) + '</p>';
      case 'space':
        if (b.size === 'fill') return '<div class="lec-fill"></div>';
        if (typeof b.size === 'number') return '<div class="lec-space-' + b.size + '"></div>';
        return '<div style="height:' + b.size + '"></div>';
      case 'heading':
        return '<h3 class="lec-heading"' + gate(b.from, b.to) + '>' + inline(b.text) + '</h3>';
      case 'align':
        return '<div class="lec-align--' + b.how + '">' + renderBlocks(b.blocks) + '</div>';
      case 'timer':
        return timerHTML(b.secs, b.from, b.to, b.start, false, b.up, b.plain, b.size);
      case 'list':
        var tag = b.ordered ? 'ol' : 'ul';
        return '<' + tag + ' class="lec-list' + (b.tight ? ' lec-list--tight' : '') + '">' +
          b.items.map(function (it, k) {
            var mark;
            if (it.marker !== null && it.marker !== undefined) {
              mark = it.marker === '' ? '<span class="lec-mark--none"></span>'
                : '<span class="lec-mark">' + inline(it.marker) + '</span>';
            } else if (b.ordered) {
              mark = '<span class="lec-mark lec-mark--num">' + (k + 1) + '.</span>';
            } else {
              mark = '<span class="lec-dot' + (it.sub ? ' lec-dot--sub' : '') + '" aria-hidden="true"></span>';
            }
            return '<li class="lec-li' + (it.sub ? ' lec-li--sub' : '') + '"' + gate(it.from, it.to) + '>' +
              mark + '<span class="lec-item">' + inline(it.text) + '</span></li>';
          }).join('') + '</' + tag + '>';
      case 'math':
        return '<div class="lec-math">' +
          b.groups.map(function (g) {
            if (!g.src.trim()) return '';
            var src = b.env === 'equation' ? g.src : '\\begin{aligned}' + g.src + '\\end{aligned}';
            return '<div class="lec-math-line"' + gate(g.from) + '>' + tex(src, true) + '</div>';
          }).join('') + '</div>';
      case 'box':
        // box: an outlined panel with no label, for posing a problem or setting text apart
        // with a title or a color it is a labeled box like the others, in that color on a light tint of it
        if (b.kind === 'box') {
          var bw = b.own || {}, bc = bw.color ? boxColor(bw.color) : cssv('box.edge');
          if (!bw.title) return '<div class="lec-panel"' + gate(b.from) + (bw.color || bw.fill ? ' style="border-color:' + bc + (bw.fill ? ';background:' + boxColor(bw.fill) : '') + '"' : '') + '>' + renderBlocks(b.blocks) + '</div>';
          return '<div class="lec-box lec-box--own"' + gate(b.from) + ' style="--box-edge:' + bc + ';--box-bg:' + (bw.fill ? boxColor(bw.fill) : 'color-mix(in srgb,' + bc + ' 11%,' + cssv('background') + ')') + '">' +
            '<div class="lec-box-label">' + inline(bw.title) + '</div>' + renderBlocks(b.blocks) + '</div>';
        }
        var titles = { theorem: 'Theorem', definition: 'Definition', example: 'Example', note: 'Note', proof: 'Proof',
          question: 'Question', youtry: 'You Try' };
        return '<div class="lec-box lec-box--' + b.kind + '"' + gate(b.from) + '>' +
          '<div class="lec-box-label">' + (b.label ? esc(letters(b.label)) : (titles[b.kind] || esc(b.kind))) +
          (b.name ? ' &middot; <span class="lec-box-name">' + inline(b.name) + '</span>' : '') + '</div>' +
          renderBlocks(b.blocks) + (b.timer ? timerHTML(b.timer, undefined, undefined, b.start, true) : '') + '</div>';
      case 'code':
        return '<pre class="lec-code"' + gate(b.from, b.to) + ' data-code="' + b.from + '" style="font-size:min(' + b.fits + 'px,max(19px,calc(' + 32 * b.size + 'px*var(--k,1))))"><code>' + b.html.map(function (h, k) {
          var on = b.parts.map(function (p, j) { return p.indexOf(k + 1) >= 0 ? j : -1; }).filter(function (j) { return j >= 0; });
          return '<span class="lec-ln"' + (on.length ? ' data-hl="' + on.join(' ') + '"' : '') + '>' + (b.numbers ? '<span class="lec-no" aria-hidden="true">' + (k + 1) + '</span>' : '') + (h || ' ') + '\n</span>';
        }).join('') + '</code></pre>';
      case 'quote':
        return '<blockquote class="lec-quote"' + gate(b.from) + '>' + renderBlocks(b.blocks) + (b.by || b.source ? '<div class="lec-by">' + inline(b.by) + (b.by && b.source ? ', ' : '') + (b.source ? '<cite class="lec-em">' + inline(b.source) + '</cite>' : '') + '</div>' : '') + '</blockquote>';
      case 'verse':
        return '<div class="lec-verse' + (b.numbers ? ' lec-verse--n' : '') + '">' + b.lines.map(function (l) {
          return '<span class="lec-vl' + (l.text ? '' : ' lec-vl--gap') + '"' + gate(l.from) + (l.pad ? ' style="padding-left:' + l.pad * 0.5 + 'em"' : '') + '>' + (l.no ? '<span class="lec-vn" aria-hidden="true">' + l.no + '</span>' : '') + inline(l.text) + '</span>';
        }).join('') + '</div>';
      case 'view': case 'mark': return '';
      case 'cols':
        return '<div class="lec-cols" style="grid-template-columns:' + b.ratio.map(function (r) { return r + 'fr'; }).join(' ') +
          ';gap:' + b.gap + 'px">' +
          b.cols.map(function (c) { return '<div class="lec-col">' + renderBlocks(c) + '</div>'; }).join('') + '</div>';
      case 'gate':
        return '<div' + gate(b.from, b.to, b.only ? 'none' : '') + '>' + renderBlocks(b.blocks) + '</div>';
      case 'table':
        return '<table class="lec-table"' + gate(b.from) + '>' +
          b.rows.map(function (row, ri) {
            var head = b.header && ri === 0, cell = head ? 'th' : 'td';
            return '<tr>' + row.map(function (c) {
              return '<' + cell + (head ? ' scope="col"' : '') + '>' + inline(c) + '</' + cell + '>';
            }).join('') + '</tr>';
          }).join('') + '</table>';
      case 'graphic':
        return b.at ? '' : graphicHTML(b);
      case 'plot':
        return '<figure class="lec-figure" data-plot="' + escAttr(JSON.stringify(b.cfg)) + '"' + gate(b.cfg.from, b.cfg.to) + '>' +
          '<div class="lec-plot-wrap" style="width:' + b.cfg.w + 'px">' +
          '<canvas class="lec-canvas" role="img" aria-label="' + escAttr(plotAlt(b.cfg)) + '" style="aspect-ratio:' + b.cfg.w + '/' + b.cfg.h + '"></canvas>' +
          '<div class="lec-plot-labels" aria-hidden="true">' +
          [b.cfg.label, b.cfg.label2].map(function (l, k) {
            return l ? '<span class="lec-plot-label" data-curve="' + (k ? 'f2' : 'f') + '">' + tex(l.tex, false) + '</span>' : '';
          }).join('') + '</div></div>' +
          (b.cfg.caption ? '<figcaption class="lec-caption">' + inline(b.cfg.caption) + '</figcaption>' : '') +
          '</figure>';
      case 'js':
        var alt = b.alt || b.caption;
        return '<figure class="lec-figure" data-js="1" data-js-from="' + b.from + '" data-js-to="' + b.to + '" data-frames="' + b.frames + '"' + (b.still != null ? ' data-still="' + b.still + '"' : '') +
          gate(b.from, b.to) + '>' +
          '<canvas class="lec-canvas" data-w="' + b.w + '" data-h="' + b.h + '"' + (alt ? ' role="img" aria-label="' + escAttr(alt) + '"' : '') +
          ' style="width:' + b.w + 'px;height:' + b.h + 'px"></canvas>' +
          '<script type="text/x-lecture-js">' + b.code.replace(/<\//g, '<\\/') + '<\/script>' +
          (b.sliders.length ? '<div class="lec-sliders" style="max-width:' + b.w + 'px">' + b.sliders.map(function (s) {
            return '<label class="lec-slider"><span>' + (s.name.length === 1 ? tex(s.name, false) : GREEK.test(s.name) ? tex('\\' + s.name, false) : esc(s.name)) + '</span><input type="range" data-name="' + s.name + '" aria-label="' + s.name + '" min="' + s.min + '" max="' + s.max + '" step="' + s.step + '" value="' + s.start + '"><output></output></label>';
          }).join('') + '</div>' : '') +
          (b.hint ? '<p class="lec-hint">' + inline(b.hint) + '</p>' : '') +
          (b.caption ? '<figcaption class="lec-caption">' + esc(b.caption) + '</figcaption>' : '') +
          '</figure>';
      case 'group': return renderBlocks(b.blocks);
      default: return '';
    }
  }
  function clock(t) {
    var n = Math.max(0, Math.ceil(t)), m = Math.floor(n / 60), sec = n - 60 * m;
    return m + ':' + (sec < 10 ? '0' : '') + sec;
  }
  // a count of seconds alone, or m:ss; counting up shows the seconds that are over
  function timerText(t, up, plain) { var n = Math.max(0, up ? Math.floor(t) : Math.ceil(t)); return plain ? String(n) : clock(n); }
  function timerHTML(secs, from, to, start, boxed, up, plain, size) {
    return '<div class="lec-timer-wrap"' + (from === undefined ? '' : gate(from, to)) + '>' +
      '<button type="button" class="lec-timer" data-timer="' + secs + '"' + (start ? ' data-start="' + start + '"' : '') + (boxed ? ' data-boxed="1"' : '') + (up ? ' data-up="1"' : '') + (plain ? ' data-plain="1"' : '') +
      ' aria-label="' + (up ? 'Stopwatch' : 'Timer, ' + clock(secs)) + '. Press to start, pause, or restart.">' +
      '<span class="lec-timer-digits" role="timer"' + (size && size !== 1 ? ' style="--tz:' + size + '"' : '') + '>' + timerText(up ? 0 : secs, up, plain) + '</span>' +
      '<span class="lec-timer-track" aria-hidden="true"' + (secs ? '' : ' hidden') + '><span class="lec-timer-fill"></span></span></button>' +
      '<span class="lec-sr" aria-live="polite"></span></div>';
  }

  // Text for screen readers: formulas and commands reduced to their words.
  function plainText(s) {
    return String(s || '').replace(/\$([^$]*)\$/g, '$1').replace(/\\[a-zA-Z]+\*?/g, ' ').replace(/[{}]/g, '').replace(/\s+/g, ' ').trim();
  }
  function plotAlt(cfg) {
    if (cfg.alt) return cfg.alt;
    var s = 'Graph of y = ' + cfg.f + (cfg.label ? ' (labeled ' + cfg.label.tex + ')' : '') +
      (cfg.f2 ? ' and y = ' + cfg.f2 + (cfg.label2 ? ' (labeled ' + cfg.label2.tex + ')' : '') : '') +
      ' for x from ' + fmt(cfg.domain[0]) + ' to ' + fmt(cfg.domain[1]);
    var also = [];
    if (cfg.tangent) also.push('the tangent line at x = ' + fmt(cfg.a));
    if (cfg.secant) also.push('the secant line from x = ' + fmt(cfg.a) + ' to x = ' + fmt(cfg.a + cfg.hval));
    if (cfg.riemann) also.push(cfg.riemann + (cfg.riemann === 1 ? ' rectangle' : ' rectangles'));
    return s + (also.length ? ', with ' + also.join(' and ') : '');
  }

  function onlyOf(blocks, type) {
    var out = [];
    (function walk(bs) { bs.forEach(function (b) { if (b.type === type) out.push(b); if (b.blocks) walk(b.blocks); if (b.cols) b.cols.forEach(walk); }); })(blocks);
    return out;
  }
  function coverHTML(slide, o, side) {
    var words = slide.kind !== 'body' || slide.title || slide.blocks.some(function (b) { return b.type !== 'view' && b.type !== 'mark' && b.type !== 'space'; });
    var shade = o.shade !== undefined ? o.shade : words && !side ? 0.55 : 0;
    var views = [{ from: 0, to: null, zoom: o.zoom || 1, at: o.focus || [0.5, 0.5] }].concat(onlyOf(slide.blocks, 'view').map(function (v) { return { from: v.from, to: isFinite(v.to) ? v.to : null, zoom: v.zoom || 1, at: v.at || [0.5, 0.5] }; }));
    return '<figure class="lec-cover' + (side ? ' lec-cover--' + side : '') + '" data-file="' + escAttr(o.image) + '"' + (/\.(jpe?g|avif)([?#]|$)/i.test(o.image) ? ' data-photo="1"' : '') + ' data-fit="' + (o.fit || 'cover') + '" data-views="' + escAttr(JSON.stringify(views)) + '"><div class="lec-look">' +
      '<img src="' + escAttr(graphicURL(o.image)) + '" alt="' + escAttr(o.alt || '') + '" draggable="false">' +
      onlyOf(slide.blocks, 'mark').map(function (b) {
        var c = b.color ? boxColor(b.color) : cssv('accent'), at = 'left:' + b.at[0] * 100 + '%;top:' + b.at[1] * 100 + '%;', s = b.side || (b.at[0] > 0.6 ? 'left' : 'right');
        return '<div' + gate(b.from, b.to) + '>' + '<span class="lec-ring' + (b.size ? '' : ' lec-ring--dot') + '" data-ring="' + (b.size || 0) + '" style="--ring:' + c + ';' + at + '"></span>' +
          (b.text ? '<span class="lec-tag" data-side="' + s + '" style="' + at + '">' + inline(b.text) + '</span>' : '') + '</div>';
      }).join('') + '</div>' + (shade ? '<div class="lec-shade" style="opacity:' + shade + '"></div>' : '') + (o.credit ? '<figcaption class="lec-credit">' + inline(o.credit) + '</figcaption>' : '') + '</figure>';
  }

  // The formulas of one slide that KaTeX cannot read, in words
  function formulaErrors(slide, meta) {
    var out = [], el = document.createElement('template');
    el.innerHTML = slideHTML(slide, meta);
    el.content.querySelectorAll('.katex-error').forEach(function (e) {
      var msg = (e.getAttribute('title') || '').replace(/^ParseError: KaTeX parse error: /, '').split(' at position')[0];
      var f = e.textContent.replace(/\s+/g, ' ');
      out.push('formula ' + (f.length > 40 ? f.slice(0, 39) + '\u2026' : f) + ': ' + msg);
    });
    el.content.querySelectorAll('.katex-html [style*="#cc0000"]').forEach(function (e) {
      var msg = 'formula: ' + e.textContent + ' is not a command';
      if (/^\\[a-zA-Z]+$/.test(e.textContent) && out.indexOf(msg) < 0) out.push(msg);
    });
    return out;
  }

  function slideHTML(slide, meta) {
    if (meta && meta.macros) { DECK_MACROS = meta.macros; OWN = meta.words || {}; }   // another deck may have been read since
    var o = slide.opts || {};
    var k = Math.round(SC * (o.scale || 1) * 1000) / 1000;
    var vars = themeStyle(meta && meta.themeColors);
    // figures with a clear background are drawn for paper: on a dark theme they get a white sheet
    var dark = contrastRatio(((meta && meta.themeColors) || DEFAULT_THEME).background, '#FFFFFF') > 4.5;
    // a section slide in a strong color: its small label and text take the section color too
    var col = (meta && meta.themeColors) || DEFAULT_THEME, inv = contrastRatio(col.kicker, col['divider.fill']) < 2.9;
    var side = o.image && o.panel ? o.panel[0] : '', wide = side && (o.panel[1] ? clamp(+o.panel[1], 15, 70) : /left|right/.test(side) ? 36 : 28) / 100 * (/left|right/.test(side) ? 1920 : 984);
    if (side) vars += (vars ? ';' : '') + '--panel:' + Math.round(wide) + 'px';
    var open = function (kind) {
      return '<div class="lec-slide lec-slide--' + kind + (side ? ' lec-panel--' + side : '') + (dark ? ' lec-dark' : '') + (inv && kind === 'divider' ? ' lec-inv' : '') + '"' +
        ' style="--k:' + k + ';--kt:' + SC + (vars ? ';' + vars : '') + '">' + (o.image ? coverHTML(slide, o, side) : '');
    };
    if (slide.kind === 'title') {
      return open('title') +
        '<div class="lec-kicker">' + esc(meta.subtitle || '') + '</div>' +
        '<h1 class="lec-title">' + inline(meta.title || '') + '</h1>' +
        '<div class="lec-title-gap"></div>' +
        '<div class="lec-author">' + esc(meta.author || '') + '</div>' +
        '<div class="lec-date">' + esc(meta.date || '') + '</div>' +
        renderBlocks(slide.blocks) + placedHTML(slide.blocks) + '</div>';
    }
    if (slide.kind === 'divider') {
      return open('divider') +
        '<div class="lec-kicker">Section</div>' +
        '<h2 class="lec-divider-title">' + inline(slide.title) + '</h2>' +
        renderBlocks(slide.blocks) + placedHTML(slide.blocks) + '</div>';
    }
    var fill = slide.blocks.some(function (b) { return b.type === 'space' && b.size === 'fill'; });
    var body = 'lec-body' + (fill ? ' lec-body--fill' : '') + (o.valign === 'center' ? ' lec-body--center' : o.valign === 'bottom' ? ' lec-body--bottom' : '') +
      (o.align === 'center' ? ' lec-body--align-center' : o.align === 'right' ? ' lec-body--align-right' : '');
    return open('body') +
      (slide.title ? '<h2 class="lec-h">' + inline(slide.title) + '</h2>' : '') +
      '<div class="lec-flow" data-flow="1"><div class="' + body + '">' + renderBlocks(slide.blocks) + '</div></div>' + placedHTML(slide.blocks) + '</div>';
  }

  /* ---------- axes for js figures ----------
     const g = axes({ x: [-2, 2], y: [-1, 4] }) draws a grid, axes and tick labels in the theme's colors, with one
     unit the same length both ways (equal: false stretches the window instead), and returns:
     g.X(x) g.Y(y)  numbers to pixels      g.x(px) g.y(py)  pixels to numbers      g.x0 g.x1 g.y0 g.y1  the window
     g.curve(f) g.area(f, a, b) g.line(x1, y1, x2, y2) g.dot(x, y) g.text(words, x, y)   each with { color, width, dash, ... } */
  function arrowOn(ctx, a, b, c, d, color, wd) {
    var L = Math.hypot(c - a, d - b), k = Math.min(wd * 4.2, L * .6); if (!(L > .5)) return;
    var u = (c - a) / L, v = (d - b) / L;
    ctx.setLineDash([]); ctx.strokeStyle = ctx.fillStyle = color; ctx.lineWidth = wd; ctx.lineCap = 'butt';
    ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(c - u * k * .8, d - v * k * .8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(c, d); ctx.lineTo(c - u * k - v * k * .45, d - v * k + u * k * .45); ctx.lineTo(c - u * k + v * k * .45, d - v * k - u * k * .45); ctx.closePath(); ctx.fill();
  }
  // matrix([[1, 2], [3, 4]], px, py) writes a matrix on a figure with its left middle at (px, py), and returns its width.
  // Numbers are rounded to 2 places; colors: one name for each column.
  function matrixOn(ctx, T) {
    return function (rows, px, py, o) {
      o = o || {}; var size = o.size || 32, gap = size * .8, lh = size * 1.35, ink = o.color ? T[o.color] || o.color : T.ink;
      if (!Array.isArray(rows[0])) rows = rows.map(function (v) { return [v]; });
      ctx.save(); ctx.setLineDash([]); ctx.font = size + 'px ' + (T.fonts ? T.fonts.code : FM); ctx.textBaseline = 'middle'; ctx.textAlign = 'right';
      var show = rows.map(function (r) { return r.map(function (v) { return typeof v === 'number' ? String(+v.toFixed(o.places === undefined ? 2 : o.places)).replace('-', '\u2212') : String(v); }); });
      var wide = show[0].map(function (_, j) { return Math.max.apply(null, show.map(function (r) { return ctx.measureText(r[j]).width; })); });
      var x = px + size * .45, H = lh * show.length + size * .15;
      wide.forEach(function (wj, j) { ctx.fillStyle = o.colors && o.colors[j] ? T[o.colors[j]] || o.colors[j] : ink; show.forEach(function (r, i) { ctx.fillText(r[j], x + wj, py + (i - (show.length - 1) / 2) * lh + size * .06); }); x += wj + gap; });
      var end = x - gap + size * .45, t = size * .24;
      ctx.strokeStyle = ink; ctx.lineWidth = Math.max(2.5, size / 11); ctx.beginPath();
      ctx.moveTo(px + t, py - H / 2); ctx.lineTo(px, py - H / 2); ctx.lineTo(px, py + H / 2); ctx.lineTo(px + t, py + H / 2);
      ctx.moveTo(end - t, py - H / 2); ctx.lineTo(end, py - H / 2); ctx.lineTo(end, py + H / 2); ctx.lineTo(end - t, py + H / 2); ctx.stroke();
      ctx.restore(); return end - px;
    };
  }
  var figureClock = 0;
  function axesOn(ctx, w, h, T) {
    return function (o) {
      o = o || {};
      // box: [left, top, width, height] puts the axes in a part of the canvas, for two graphs in one figure
      var at = o.box || [0, 0, w, h], pad = o.pad === undefined ? 36 : +o.pad, pw = at[2] - 2 * pad, ph = at[3] - 2 * pad, size = o.size || 26;
      var left = at[0] + pad, top = at[1] + pad, right = left + pw, low = top + ph;
      var x0 = o.x ? +o.x[0] : -5, x1 = o.x ? +o.x[1] : 5, y0, y1, sx = pw / (x1 - x0), sy;
      if (o.y) { y0 = +o.y[0]; y1 = +o.y[1]; } else { y1 = ph / sx / 2; y0 = -y1; }
      if (!(x1 > x0) || !(y1 > y0)) throw new Error('axes needs x: [least, greatest] and y: [least, greatest]');
      sy = ph / (y1 - y0);
      if (o.equal !== false) {
        var s = Math.min(sx, sy), ex = pw / s - (x1 - x0), ey = ph / s - (y1 - y0);
        x0 -= ex / 2; x1 += ex / 2; y0 -= ey / 2; y1 += ey / 2; sx = sy = s;
      }
      function X(x) { return left + (x - x0) * sx; }
      function Y(y) { return low - (y - y0) * sy; }
      function col(c, d) { return c === undefined ? T[d] : T[c] || c; }
      function pen(p, c, wd) { ctx.strokeStyle = col(p.color, c); ctx.lineWidth = p.width || wd; ctx.setLineDash(p.dash === true ? [12, 8] : p.dash || []); }
      function inside(f) { ctx.save(); ctx.beginPath(); ctx.rect(left, top, pw, ph); ctx.clip(); f(); ctx.restore(); }
      function fun(f) { if (typeof f !== 'string') return f; var c = compile(f); if (c.error) throw new Error('cannot read the formula ' + f + ': ' + c.error.message); return c; }
      function trace(f, a, b) {
        var up = false, was = 0, n = 600;
        for (var k = 0; k <= n; k++) {
          var x = a + (b - a) * k / n, y = f(x), py = Y(y);
          if (!isFinite(py) || up && Math.abs(py - was) > 2 * h) { up = false; if (!isFinite(py)) continue; }
          py = clamp(py, -20 * h, 20 * h);
          if (up) ctx.lineTo(X(x), py); else ctx.moveTo(X(x), py);
          up = true; was = py;
        }
      }
      var gx = o.ticks > 0 && o.ticks !== true ? +o.ticks : niceStep(x1 - x0, clamp(pw / 110, 3, 10)), gy = o.ticks > 0 && o.ticks !== true ? +o.ticks : o.equal !== false ? gx : niceStep(y1 - y0, clamp(ph / 90, 3, 8));
      var ax = clamp(X(0), left, right), ay = clamp(Y(0), top, low), k, v;
      ctx.save(); ctx.setLineDash([]);
      if (o.grid !== false) {
        ctx.strokeStyle = T.grid; ctx.lineWidth = 1.5; ctx.beginPath();
        for (k = Math.ceil(x0 / gx - 1e-9); (v = k * gx) <= x1 + 1e-9; k++) { ctx.moveTo(X(v), top); ctx.lineTo(X(v), low); }
        for (k = Math.ceil(y0 / gy - 1e-9); (v = k * gy) <= y1 + 1e-9; k++) { ctx.moveTo(left, Y(v)); ctx.lineTo(right, Y(v)); }
        ctx.stroke();
      }
      ctx.strokeStyle = T.axis; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(left, ay); ctx.lineTo(right, ay); ctx.moveTo(ax, top); ctx.lineTo(ax, low); ctx.stroke();
      // tick labels, with a rim of background so that they can be read over a slope field
      function labels() {
        if (o.ticks === false) return;
        ctx.save(); ctx.setLineDash([]); ctx.strokeStyle = T.background; ctx.lineWidth = 8; ctx.lineJoin = 'round';
        var write = function (t, x, y) { ctx.strokeText(t, x, y); ctx.fillText(t, x, y); };
        ctx.fillStyle = T.text; ctx.font = size + 'px ' + (T.fonts ? T.fonts.code : FM);
        ctx.textAlign = 'center'; ctx.textBaseline = 'top';
        var under = ay + 8 + size > at[1] + at[3] ? ay - size - 6 : ay + 8;
        for (k = Math.ceil(x0 / gx - 1e-9); (v = k * gx) <= x1 + 1e-9; k++) if (k && X(v) > at[0] + size && X(v) < at[0] + at[2] - size) write(fmtTick(v, gx), X(v), under);
        ctx.textBaseline = 'middle';
        var inner = ax - at[0] < 70; ctx.textAlign = inner ? 'left' : 'right';
        for (k = Math.ceil(y0 / gy - 1e-9); (v = k * gy) <= y1 + 1e-9; k++) if (k) write(fmtTick(v, gy), inner ? ax + 10 : ax - 10, Y(v));
        ctx.restore();
      }
      labels();
      ctx.restore();
      return {
        X: X, Y: Y, x: function (p) { return x0 + (p - left) / sx; }, y: function (p) { return y0 + (low - p) / sy; }, x0: x0, x1: x1, y0: y0, y1: y1,
        curve: function (f, p) { p = p || {}; f = fun(f); inside(function () { pen(p, 'curve', 5); ctx.lineJoin = 'round'; ctx.beginPath(); trace(f, p.from === undefined ? x0 : p.from, p.to === undefined ? x1 : p.to); ctx.stroke(); }); },
        area: function (f, a, b, p) { p = p || {}; f = fun(f); inside(function () { ctx.globalAlpha = p.alpha || .7; ctx.fillStyle = col(p.color, 'area'); ctx.beginPath(); ctx.moveTo(X(a), Y(0)); for (var k = 0; k <= 300; k++) { var x = a + (b - a) * k / 300; ctx.lineTo(X(x), Y(f(x))); } ctx.lineTo(X(b), Y(0)); ctx.closePath(); ctx.fill(); }); },
        line: function (a, b, c, d, p) {
          p = p || {};
          inside(function () {
            var ux = X(a), uy = Y(b), vx = X(c), vy = Y(d), L = Math.hypot(vx - ux, vy - uy) || 1, e = p.extend ? 2 * (w + h) / L : 0;
            pen(p, 'tangent', 4); ctx.beginPath(); ctx.moveTo(ux - (vx - ux) * e, uy - (vy - uy) * e); ctx.lineTo(vx + (vx - ux) * e, vy + (vy - uy) * e); ctx.stroke();
          });
        },
        path: function (pts, p) { p = p || {}; inside(function () { ctx.beginPath(); pts.forEach(function (q, k) { ctx[k ? 'lineTo' : 'moveTo'](X(q[0]), Y(q[1])); }); if (p.close || p.fill) ctx.closePath(); if (p.fill) { ctx.globalAlpha = p.alpha || .5; ctx.fillStyle = col(p.fill); ctx.fill(); ctx.globalAlpha = 1; } if (!p.fill || p.color) { pen(p, 'curve', 4); ctx.lineJoin = 'round'; ctx.stroke(); } }); },
        arrow: function (a, b, c, d, p) { p = p || {}; ctx.save(); arrowOn(ctx, X(a), Y(b), X(c), Y(d), col(p.color, 'curve'), p.width || 5); ctx.restore(); },
        // short strokes along a slope f(x, y), or arrows along a vector [u, v] = f(x, y)
        field: function (f, p) {
          p = p || {}; var n = p.n || 18, gap = pw / n, m = Math.max(2, Math.round(ph / gap)), c = col(p.color, 'text');
          ctx.save(); ctx.globalAlpha = p.alpha || .75;
          for (var i = 0; i < n; i++) for (var j = 0; j < m; j++) {
            var px = left + (i + .5) * pw / n, py = top + (j + .5) * ph / m, v = f(x0 + (px - left) / sx, y0 + (low - py) / sy), vec = Array.isArray(v);
            var dx = (vec ? v[0] : 1) * sx, dy = -(vec ? v[1] : v) * sy, L = Math.hypot(dx, dy); if (L !== L) continue; if (!isFinite(L)) { dx = 0; dy = 1; L = 1; } if (!L) { if (vec) continue; dx = L = 1; }
            var r = gap * .36; dx *= r / L; dy *= r / L;
            if (vec) arrowOn(ctx, px - dx, py - dy, px + dx, py + dy, c, p.width || 2.5);
            else { ctx.strokeStyle = c; ctx.lineWidth = p.width || 3; ctx.beginPath(); ctx.moveTo(px - dx, py - dy); ctx.lineTo(px + dx, py + dy); ctx.stroke(); }
          }
          ctx.restore(); labels();
        },
        // the curve through (a, b): of y' = f(x, y), or of (x, y)' = f(x, y) when f gives a vector. Returns its points.
        solution: function (f, a, b, p) {
          p = p || {}; var vec = Array.isArray(f(a, b)), F = vec ? f : function (x, y) { return [1, f(x, y)]; }, out = [[a, b]], far = 3 * (y1 - y0 + x1 - x0);
          var go = function (s, to) {
            var x = a, y = b, side = [], n = 1500, dt = s * to / n;
            for (var k = 0; k < n; k++) {
              var k1 = F(x, y), k2 = F(x + dt / 2 * k1[0], y + dt / 2 * k1[1]), k3 = F(x + dt / 2 * k2[0], y + dt / 2 * k2[1]), k4 = F(x + dt * k3[0], y + dt * k3[1]);
              x += dt / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]); y += dt / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]);
              if (!isFinite(x + y) || Math.abs(x) + Math.abs(y) > far) break; side.push([x, y]);
            }
            return side;
          };
          var ahead = p.time !== undefined ? p.time : vec ? 12 : x1 - a, back = p.back !== undefined ? p.back : vec ? 0 : a - x0;
          if (back > 0) out = go(-1, back).reverse().concat(out); if (ahead > 0) out = out.concat(go(1, ahead));
          this.path(out, p); return out;
        },
        dot: function (x, y, p) { p = p || {}; ctx.save(); ctx.setLineDash([]); ctx.beginPath(); ctx.arc(X(x), Y(y), p.r || 11, 0, 2 * Math.PI); ctx.fillStyle = p.open ? T.background : col(p.color, 'point'); ctx.fill(); if (p.open) { ctx.strokeStyle = col(p.color, 'point'); ctx.lineWidth = 4; ctx.stroke(); } ctx.restore(); },
        text: function (t, x, y, p) { p = p || {}; ctx.save(); ctx.font = (p.size || 30) + 'px ' + (T.fonts ? p.font === 'text' ? T.fonts.text : T.fonts.code : FM); ctx.fillStyle = col(p.color, 'ink'); ctx.textAlign = p.align || 'left'; ctx.textBaseline = 'middle'; if (p.rim !== false) { ctx.setLineDash([]); ctx.strokeStyle = T.background; ctx.lineWidth = 8; ctx.lineJoin = 'round'; ctx.strokeText(t, X(x) + (p.dx || 0), Y(y) + (p.dy || 0)); } ctx.fillText(t, X(x) + (p.dx || 0), Y(y) + (p.dy || 0)); ctx.restore(); }
      };
    };
  }

  /* ---------- plot drawing ---------- */
  function niceStep(span, target) {
    var raw = span / target, mag = Math.pow(10, Math.floor(Math.log(raw) / Math.LN10)), n = raw / mag;
    return (n < 1.5 ? 1 : n < 3 ? 2 : n < 7 ? 5 : 10) * mag;
  }
  function fmt(v) {
    if (Math.abs(v) < 1e-9) return '0';
    var a = Math.abs(v);
    return (a < 0.01 ? v.toExponential(1) : a < 1 ? v.toFixed(2) : a < 10 ? String(Math.round(v * 100) / 100) : String(Math.round(v * 10) / 10));
  }
  function fmtTick(v, step) {
    if (Math.abs(v) < step * 1e-6) return '0';
    var d = Math.max(0, Math.min(6, Math.ceil(-Math.log(step) / Math.LN10) + 0.0001 | 0));
    if (step < 1) d = Math.max(d, 1);
    return v.toFixed(d).replace(/^-/, '\u2212');
  }
  // "c1, dashed, 3": a color (theme role, palette name, or hex), a dash, and a width in pixels
  function plotStyle(spec, T, color, width, dash) {
    var out = { color: color, width: width, dash: DASHES[dash] };
    String(spec || '').split(',').forEach(function (part) {
      var p = part.trim();
      if (!p) return;
      if (DASHES.hasOwnProperty(p)) out.dash = DASHES[p];
      else if (/^\d+(\.\d+)?$/.test(p)) out.width = clamp(+p, 1, 12);
      else { var c = plotColor(p, T); if (c) out.color = c; }
    });
    return out;
  }
  var DASHES = { solid: [], dashed: [12, 8], dotted: [2, 9] };
  function plotColor(name, T) {
    T = T || DEFAULT_THEME;
    if (T.hasOwnProperty(name) && !/fill$|^background$|^edge$/.test(name)) return T[name];
    if (T.hasOwnProperty('plot.' + name)) return T['plot.' + name];
    return colorValue(name);
  }
  // each line of a plot: the setting that styles it, and its color, width, and dash without one
  var PLOT_LINES = { 'style': ['plot.curve', 4, 'solid'], 'style2': ['plot.curve2', 3, 'dashed'], 'tangent.style': ['plot.tangent', 3, 'dashed'], 'secant.style': ['plot.secant', 4, 'solid'] };
  function drawPlot(canvas, cfg) {
    var T = cfg.themeColors || DEFAULT_THEME;
    function own(key, spec) { var d = PLOT_LINES[key]; return plotStyle(spec, T, T[d[0]], d[1], d[2]); }
    var S = {
      f: own('style', cfg.style),
      f2: own('style2', cfg.style2),
      secant: own('secant.style', cfg.secantStyle),
      tangent: own('tangent.style', cfg.tangentStyle)
    };
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var W = cfg.w, H = cfg.h;
    canvas.width = W * dpr; canvas.height = H * dpr;
    var g = canvas.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);

    var f = compile(cfg.f), f2 = cfg.f2 ? compile(cfg.f2) : null;
    var x0 = cfg.domain[0], x1 = cfg.domain[1];
    var h = cfg.hval, nR = cfg.riemann;

    var y0, y1, yr = cfg.range || autoRange(f, f2, x0, x1);
    y0 = yr[0]; y1 = yr[1];

    var M = plotMargins(cfg.readout);
    var pw = W - M.l - M.r, ph = H - M.t - M.b;
    function X(x) { return M.l + (x - x0) / (x1 - x0) * pw; }
    function Y(y) { return M.t + ph - (y - y0) / (y1 - y0) * ph; }

    // grid
    var sx = cfg.xticks > 0 && (x1 - x0) / cfg.xticks <= 60 ? cfg.xticks : niceStep(x1 - x0, 8);
    var sy = cfg.yticks > 0 && (y1 - y0) / cfg.yticks <= 60 ? cfg.yticks : niceStep(y1 - y0, 6);
    g.font = pxk(19, cfg.k) + 'px ' + (T['font.code'] ? fontStack(T['font.code'], true) : FM);
    if (cfg.grid) {
      g.strokeStyle = T['plot.grid']; g.lineWidth = 1;
      for (var jx = Math.ceil(x0 / sx - 1e-9), gx = jx * sx; gx <= x1 + 1e-9; jx++, gx = jx * sx) {
        g.beginPath(); g.moveTo(X(gx), M.t); g.lineTo(X(gx), M.t + ph); g.stroke();
      }
      for (var jy = Math.ceil(y0 / sy - 1e-9), gy = jy * sy; gy <= y1 + 1e-9; jy++, gy = jy * sy) {
        g.beginPath(); g.moveTo(M.l, Y(gy)); g.lineTo(M.l + pw, Y(gy)); g.stroke();
      }
    }

    // riemann / area
    var sum = 0;
    if (nR) {
      var alo = cfg.area ? cfg.area[0] : x0, ahi = cfg.area ? cfg.area[1] : x1;
      var dw = (ahi - alo) / nR;
      for (var r = 0; r < nR; r++) {
        var xl = alo + r * dw;
        var xs = cfg.rtype === 'right' ? xl + dw : cfg.rtype === 'mid' ? xl + dw / 2 : xl;
        var hv = f(xs); if (!isFinite(hv)) continue;
        sum += hv * dw;
        g.globalAlpha = 0.55; g.fillStyle = T['plot.area'];
        g.fillRect(X(xl), Y(Math.max(hv, 0)), X(xl + dw) - X(xl), Math.abs(Y(hv) - Y(0)));
        g.globalAlpha = 1; g.strokeStyle = T['plot.curve2']; g.lineWidth = 1;
        g.strokeRect(X(xl), Y(Math.max(hv, 0)), X(xl + dw) - X(xl), Math.abs(Y(hv) - Y(0)));
      }
    } else if (cfg.area) {
      g.beginPath(); g.moveTo(X(cfg.area[0]), Y(0));
      for (var q = 0; q <= 200; q++) { var ax = cfg.area[0] + (cfg.area[1] - cfg.area[0]) * q / 200; g.lineTo(X(ax), Y(f(ax))); }
      g.lineTo(X(cfg.area[1]), Y(0)); g.closePath();
      g.globalAlpha = 0.6; g.fillStyle = T['plot.area']; g.fill(); g.globalAlpha = 1;
    }

    // axes
    g.strokeStyle = T['plot.axis']; g.lineWidth = 2;
    var yAxis = (0 >= y0 && 0 <= y1) ? Y(0) : M.t + ph;
    var xAxis = (0 >= x0 && 0 <= x1) ? X(0) : M.l;
    g.beginPath(); g.moveTo(M.l, yAxis); g.lineTo(M.l + pw, yAxis); g.stroke();
    g.beginPath(); g.moveTo(xAxis, M.t); g.lineTo(xAxis, M.t + ph); g.stroke();
    g.fillStyle = T['plot.text']; g.textAlign = 'center'; g.textBaseline = 'top';
    for (var ix = Math.ceil(x0 / sx - 1e-9), tx = ix * sx; tx <= x1 + 1e-9; ix++, tx = ix * sx) {
      if (Math.abs(tx) < 1e-9) continue;
      g.beginPath(); g.moveTo(X(tx), yAxis - 5); g.lineTo(X(tx), yAxis + 5); g.strokeStyle = T['plot.axis']; g.stroke();
      g.fillText(cfg.xticksPi ? piLabel(tx) : fmtTick(tx, sx), X(tx), yAxis + 10);
    }
    g.textAlign = 'right'; g.textBaseline = 'middle';
    for (var iy = Math.ceil(y0 / sy - 1e-9), ty = iy * sy; ty <= y1 + 1e-9; iy++, ty = iy * sy) {
      if (Math.abs(ty) < 1e-9) continue;
      g.beginPath(); g.moveTo(xAxis - 5, Y(ty)); g.lineTo(xAxis + 5, Y(ty)); g.strokeStyle = T['plot.axis']; g.stroke();
      g.fillText(cfg.yticksPi ? piLabel(ty) : fmtTick(ty, sy), xAxis - 12, Y(ty));
    }
    g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    g.fillStyle = T['plot.text']; g.font = 'italic ' + pxk(22, cfg.k) + 'px ' + (T['font.text'] ? fontStack(T['font.text']) : FT);
    g.fillText(cfg.xlabel, M.l + pw - 4, yAxis - 14);
    g.fillText(cfg.ylabel, xAxis + 12, M.t + 4);

    // curves
    function curve(fn, color, width, dash) {
      g.save(); g.beginPath(); g.setLineDash(dash || []); g.lineCap = 'round'; g.strokeStyle = color; g.lineWidth = width;
      g.rect(M.l, M.t, pw, ph); g.clip(); g.beginPath();
      var started = false;
      for (var s = 0; s <= 900; s++) {
        var xv = x0 + (x1 - x0) * s / 900, yv = fn(xv);
        if (!isFinite(yv)) { started = false; continue; }
        if (!started) { g.moveTo(X(xv), Y(yv)); started = true; } else g.lineTo(X(xv), Y(yv));
      }
      g.stroke(); g.restore();
    }
    if (f2) curve(f2, S.f2.color, S.f2.width, S.f2.dash);
    curve(f, S.f.color, S.f.width, S.f.dash);

    function dot(x, y, color, r) {
      g.beginPath(); g.arc(X(x), Y(y), r || 9, 0, 6.284);
      g.fillStyle = color; g.fill(); g.strokeStyle = T.background; g.lineWidth = 3; g.stroke();
    }
    function line(px, py, slope, color, width, dash) {
      g.save(); g.beginPath(); g.rect(M.l, M.t, pw, ph); g.clip();
      g.setLineDash(dash || []); g.lineCap = 'round'; g.strokeStyle = color; g.lineWidth = width;
      g.beginPath(); g.moveTo(X(x0), Y(py + slope * (x0 - px))); g.lineTo(X(x1), Y(py + slope * (x1 - px))); g.stroke();
      g.restore();
    }

    var a = cfg.a, fa = f(a), mSec = NaN, mTan = NaN;
    if (cfg.tangent) {
      var eh = 1e-5; mTan = (f(a + eh) - f(a - eh)) / (2 * eh);
      line(a, fa, mTan, S.tangent.color, S.tangent.width, S.tangent.dash);
    }
    if (cfg.secant) {
      var fb = f(a + h); mSec = (fb - fa) / h;
      line(a, fa, mSec, S.secant.color, S.secant.width, S.secant.dash);
      // h bracket
      g.strokeStyle = S.secant.color; g.lineWidth = 2; g.setLineDash([4, 4]);
      g.beginPath(); g.moveTo(X(a + h), Y(fb)); g.lineTo(X(a + h), Y(fa)); g.lineTo(X(a), Y(fa)); g.stroke();
      g.setLineDash([]);
      dot(a + h, fb, S.secant.color);
    }
    if (cfg.secant || cfg.tangent || cfg.points && cfg.hasA) dot(a, fa, T['plot.point']);
    // open circles where a curve has a hole, at the limit of its values from both sides
    function hole(fn, list, color) {
      String(list || '').split(/[;,]/).forEach(function (p) {
        var x = numExpr(p, NaN);
        if (!isFinite(x)) return;
        var y = fn(x);
        if (!isFinite(y)) { var e = (x1 - x0) * 1e-6; y = (fn(x - e) + fn(x + e)) / 2; }
        if (!isFinite(y)) return;
        g.beginPath(); g.arc(X(x), Y(y), 9, 0, 6.284);
        g.fillStyle = T.background; g.fill(); g.strokeStyle = color; g.lineWidth = 3; g.setLineDash([]); g.stroke();
      });
    }
    hole(f, cfg.holes, S.f.color);
    if (f2) hole(f2, cfg.holes2, S.f2.color);
    (cfg.points || '').split(/[;,]/).forEach(function (p) {
      var v = numExpr(p, NaN); if (isFinite(v)) dot(v, f(v), T['plot.point'], 7);
    });

    if (cfg.readout) {
      g.font = pxk(24, cfg.k) + 'px ' + (T['font.code'] ? fontStack(T['font.code'], true) : FM);
      g.textAlign = 'left'; g.textBaseline = 'top';
      var parts = [];
      if (cfg.secant) parts.push(['h = ' + fmt(h), S.secant.color], ['m_sec = ' + fmt(mSec), S.secant.color]);
      if (cfg.tangent) parts.push(["f'(" + fmt(a) + ') = ' + fmt(mTan), S.tangent.color]);
      if (nR) parts.push(['n = ' + nR, T['plot.curve2']], ['sum = ' + fmt(sum), T['plot.curve2']]);
      var cx = M.l;
      parts.forEach(function (p) {
        g.fillStyle = p[1]; g.fillText(p[0], cx, 22); cx += g.measureText(p[0]).width + 46;
      });
    }

    // A formula that cannot be read leaves a message on the plot rather than empty axes.
    var bad = [['f', f], ['f2', f2]].filter(function (q) { return q[1] && q[1].error; });
    if (bad.length) {
      var lh = pxk(22, cfg.k) + 8, y = M.t + 14, maxW = pw - 48;
      g.font = pxk(22, cfg.k) + 'px ' + (T['font.code'] ? fontStack(T['font.code'], true) : FM);
      g.textAlign = 'left'; g.textBaseline = 'top';
      bad.forEach(function (q) {
        var words = (q[0] + ' = ' + (q[0] === 'f' ? cfg.f : cfg.f2) + ' : ' + q[1].error.message).split(' ');
        var lines = [], cur = '';
        words.forEach(function (wd) {
          var trial = cur ? cur + ' ' + wd : wd;
          if (cur && g.measureText(trial).width > maxW) { lines.push(cur); cur = wd; } else cur = trial;
        });
        if (cur) lines.push(cur);
        g.globalAlpha = 0.92; g.fillStyle = T.background;
        g.fillRect(M.l + 8, y - 6, pw - 16, lines.length * lh + 12);
        g.globalAlpha = 1; g.fillStyle = T.alert;
        lines.forEach(function (ln, k) { g.fillText(ln, M.l + 24, y + k * lh); });
        y += lines.length * lh + 18;
      });
    }
    return { X: X, Y: Y, x0: x0, x1: x1, y0: y0, y1: y1, W: W, H: H, f: f, f2: f2 };
  }

  /* ---------- mounting ---------- */
  // Text size for the whole deck: \scale{1.2} in the preamble, or ?scale= in the address of a published file.
  var BASE = 1, FORCED = 0;
  function deckScale(meta) {
    var k = FORCED || parseFloat(meta && meta.scale);
    SC = k > 0 ? Math.max(0.8, Math.min(1.6, k)) : BASE;
  }
  function mountSlide(container, slide, meta, opts) {
    opts = opts || {};
    ensureEngineCSS();
    container.innerHTML = slideHTML(slide, meta || {});
    var step = 0, rafs = [], plots = [], jsFigs = [], fitNow = null;
    function refit() { if (fitNow) fitNow(); }

    // A subtle presenter cue: when visible, the next advance leaves this slide.
    // Keeping it inside mountSlide makes it automatically respect every source of
    // overlay steps (\pause, \uncover, plot frames, and JavaScript figure frames).
    // \chevron{off} leaves it out of the deck.
    var advanceCue = document.createElement('div');
    advanceCue.className = 'lec-cue';
    advanceCue.setAttribute('data-advance-cue', '1');
    advanceCue.setAttribute('aria-hidden', 'true');
    advanceCue.textContent = '›';
    if (/^\s*(off|no|false|0)\s*$/i.test((meta && meta.chevron) || '')) advanceCue.style.display = 'none';
    container.appendChild(advanceCue);
    var slideK = SC * ((slide.opts && slide.opts.scale) || 1);
    var palette = figureColors(meta && meta.themeColors);

    // plots
    Array.prototype.forEach.call(container.querySelectorAll('[data-plot]'), function (fig) {
      var cfg = JSON.parse(fig.getAttribute('data-plot'));
      var labels = Array.prototype.slice.call(fig.querySelectorAll('.lec-plot-label'));
      cfg.k = slideK;
      cfg.themeColors = (meta && meta.themeColors) || DEFAULT_THEME;
      var canvas = fig.querySelector('canvas');
      // Curve labels sit just above their curve, near the right end or at the x they name.
      function place(geo) {
        labels.forEach(function (el) {
          var which = el.getAttribute('data-curve'), fn = which === 'f2' ? geo.f2 : geo.f;
          var spec = which === 'f2' ? cfg.label2 : cfg.label, sty = which === 'f2' ? cfg.style2 : cfg.style;
          el.style.color = plotStyle(sty, cfg.themeColors, cfg.themeColors[which === 'f2' ? 'plot.curve2' : 'plot.curve'], 1, 'solid').color;
          var x = spec.at, y = NaN, span = geo.x1 - geo.x0, pad = (geo.y1 - geo.y0) * 0.04;
          var inside = function (t) { var v = fn(t); return isFinite(v) && v >= geo.y0 + pad && v <= geo.y1 - pad; };
          if (x === null || x === undefined || !isFinite(x)) {
            for (var k = 0; k <= 60; k++) { var t = geo.x1 - span * (0.03 + 0.9 * k / 60); if (inside(t)) { x = t; break; } }
            el.style.transform = 'translate(-100%, -115%)';
          } else el.style.transform = 'translate(-50%, -120%)';
          if (x !== null && x !== undefined && isFinite(x)) y = fn(x);
          if (!isFinite(y)) { el.style.display = 'none'; return; }
          el.style.display = '';
          el.style.left = (geo.X(x) / geo.W * 100) + '%';
          el.style.top = (geo.Y(y) / geo.H * 100) + '%';
        });
      }
      function draw() { place(drawPlot(canvas, cfg)); }
      plots.push({ again: draw });
      draw();
    });

    // js figures: the code runs only while the figure is inside its interval, and again
    // only when its frame changes. local counts frames from the start of the interval.
    Array.prototype.forEach.call(container.querySelectorAll('[data-js]'), function (fig, figNo) {
      var canvas = fig.querySelector('canvas');
      var code = (fig.querySelector('script') || {}).textContent || '';
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var w = +canvas.getAttribute('data-w'), hh = +canvas.getAttribute('data-h');
      var from = +fig.getAttribute('data-js-from'), toA = fig.getAttribute('data-js-to');
      var to = toA === null || toA === 'Infinity' ? Infinity : +toA;
      var frames = Math.max(1, +fig.getAttribute('data-frames') || 1);
      canvas.width = w * dpr; canvas.height = hh * dpr;
      var ctx = canvas.getContext('2d');
      var live = [], shown = null, state = {}, input = {}, heard = null, soon = 0, last = 0;
      var body = null, compileErr = null;
      try {
        // the braces let the code declare a name of its own that is also one of these
        body = new Function('canvas', 'ctx', 'w', 'h', 'step', 'onFrame', 'colors', 'plot', 'local', 'frames', 'state', 'input', 'axes', 'onPointer', 'redraw', 'matrix', 'fonts',
          '{' + (opts.prepare ? opts.prepare(code) : code) + '\n}');
      } catch (err) { compileErr = err; }
      function stop() { live.forEach(function (l) { cancelAnimationFrame(l.id); }); live.length = 0; cancelAnimationFrame(soon); soon = 0; heard = null; }
      function clear() { ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.globalAlpha = 1; ctx.setLineDash([]); ctx.clearRect(0, 0, w, hh); }
      function failed(err) {
        stop(); clear();
        ctx.fillStyle = palette.alert; ctx.font = '26px ' + FM.replace(/'/g, '"'); ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
        var line = '', y = 44;
        ('js block error: ' + (err && err.message || err)).split(' ').forEach(function (t) {
          if (line && ctx.measureText(line + t).width > w - 40) { ctx.fillText(line, 20, y); line = ''; y += 36; }
          line += t + ' ';
        });
        ctx.fillText(line, 20, y);
        if (opts.onFigure) opts.onFigure(figNo, err, shown);
      }
      // Every way into the code passes here, so an error anywhere is shown on the figure.
      function enter(f) { figureClock = performance.now(); try { f(); return true; } catch (err) { failed(err); return false; } }
      function onFrame(cb) {
        var t0 = performance.now(), l = { id: 0 };
        // on paper, still=8 shows the animation as it is after 8 seconds
        if (opts.paper && fig.getAttribute('data-still') !== null) {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          enter(function () { cb(+fig.getAttribute('data-still')); });
          return;
        }
        live.push(l);
        (function loop(now) {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          if (enter(function () { cb(Math.max(0, now - t0) / 1000); }) && live.indexOf(l) >= 0) l.id = requestAnimationFrame(loop);
        })(t0);
      }
      function onPointer(cb) { heard = cb; canvas.style.touchAction = 'none'; canvas.style.cursor = 'pointer'; }
      function redraw() { if (!soon) soon = requestAnimationFrame(function () { soon = 0; run(last, true); }); }
      function run(st, again) {
        last = st;
        var on = st >= from && st <= to;
        if (!on) {
          if (shown !== null) { stop(); clear(); }
          shown = null;
          return;
        }
        var local = clamp(st - from, 0, frames - 1);
        if (local === shown && !again) return;
        shown = local;
        stop(); clear();
        enter(function () {
          if (compileErr) throw compileErr;
          body(canvas, ctx, w, hh, st, onFrame, palette, { compile: compile, draw: drawPlot }, local, frames, state, Object.assign({}, input), axesOn(ctx, w, hh, palette), onPointer, redraw, matrixOn(ctx, palette), palette.fonts);
        });
      }
      var held = false;
      ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'pointerleave'].forEach(function (n) {
        canvas.addEventListener(n, function (e) {
          var type = n === 'pointercancel' ? 'up' : n.slice(7);
          if (!heard) return;
          if (type === 'down') { held = true; try { canvas.setPointerCapture(e.pointerId); } catch (err) { } e.preventDefault(); }
          if (type === 'up') held = false;
          var r = canvas.getBoundingClientRect(), p = { type: type, down: held, x: (e.clientX - r.left) / r.width * w, y: (e.clientY - r.top) / r.height * hh };
          enter(function () { heard(p); });
        });
      });
      Array.prototype.forEach.call(fig.querySelectorAll('.lec-slider input'), function (el) {
        var out = el.parentNode.querySelector('output'), places = (String(el.step).split('.')[1] || '').length;
        function read() { input[el.getAttribute('data-name')] = +el.value; out.textContent = (+el.value).toFixed(places).replace('-', '\u2212'); }
        read();
        el.addEventListener('input', function () { read(); if (shown !== null) redraw(); });
        // after a mouse or a finger, the arrow keys go back to changing slides
        el.addEventListener('pointerup', function () { el.blur(); });
      });
      jsFigs.push({ set: run, again: function () { if (shown !== null) run(last, true); } });
      rafs.push(stop);
    });

    // Timers wait for the next advance (see startOf), reset when hidden again, and start, pause or restart
    // on click or the t key. They count real time, so they keep going with reduced motion.
    var timers = Array.prototype.map.call(container.querySelectorAll('[data-timer]'), function (btn) {
      var total = +btn.getAttribute('data-timer'), wrap = btn.parentNode;
      var digits = btn.querySelector('.lec-timer-digits'), fill = btn.querySelector('.lec-timer-fill');
      var live = wrap.querySelector('.lec-sr');
      // left is the time that is left or, counting up, the time that is over
      var up = btn.hasAttribute('data-up'), plain = btn.hasAttribute('data-plain'), first = up ? 0 : total;
      var tm = { state: 'idle', left: first, t0: 0, raf: 0, shown: '' };
      function paint() {
        var txt = timerText(tm.left, up, plain);
        if (txt !== tm.shown) { digits.textContent = txt; tm.shown = txt; }
        fill.style.width = (total ? 100 * Math.max(0, tm.left) / total : 0) + '%';
        btn.classList.toggle('lec-timer--warn', !up && tm.left <= 30 && tm.left > 10);
        btn.classList.toggle('lec-timer--end', !up && tm.left <= 10);
        btn.classList.toggle('lec-timer--paused', tm.state === 'paused' || tm.state === 'ready');
      }
      function tick(now) {
        var gone = (now - tm.t0) / 1000; tm.left = up ? tm.base + Math.max(0, gone) : tm.base - gone;
        if (up ? total && tm.left >= total : tm.left <= 0) { tm.left = up ? total : 0; tm.state = 'done'; paint(); live.textContent = 'Time is up.'; return; }
        paint();
        tm.raf = requestAnimationFrame(tick);
      }
      function run() { tm.state = 'running'; tm.base = tm.left; tm.t0 = performance.now(); live.textContent = ''; tm.raf = requestAnimationFrame(tick); }
      function stop() { cancelAnimationFrame(tm.raf); }
      function reset() { stop(); tm.state = 'idle'; tm.left = first; live.textContent = ''; paint(); }
      tm.toggle = function () {
        if (tm.state === 'running') { stop(); tm.state = 'paused'; paint(); }
        else if (tm.state === 'done') { tm.left = first; run(); }
        else run();
      };
      var how = btn.getAttribute('data-start') || String((meta && meta.timers) || '').trim() || 'advance', boxed = btn.hasAttribute('data-boxed');
      // by: 1 when an advance is what showed the timer. A \timer on its own then starts at once; the
      // timer of a You Try waits even so, because its problem has only just appeared.
      tm.set = function (visible, by) {
        if (!visible) { if (tm.state !== 'idle') reset(); return; }
        if (tm.state !== 'idle') return;
        if (how === 'auto' || how === 'advance' && by && !boxed) run(); else { tm.state = 'ready'; paint(); }
      };
      tm.waits = function () { return tm.state === 'ready' && how === 'advance'; };
      tm.wrap = wrap; tm.stop = stop;
      btn.addEventListener('click', function (e) { e.stopPropagation(); tm.toggle(); cue(); });
      rafs.push(stop);
      paint();
      return tm;
    });

    // linked images: report what loaded, and show what is missing instead of a broken icon
    Array.prototype.forEach.call(container.querySelectorAll('.lec-graphic img'), function (im) {
      var fig = im.parentNode, file = fig.getAttribute('data-file');
      function tell(ok) { if (opts.onImage) opts.onImage(file, ok, im.naturalWidth, im.naturalHeight); }
      function bad() {
        if (!im.parentNode) return;
        var d = document.createElement('div');
        d.className = 'lec-missing'; d.setAttribute('role', 'img'); d.setAttribute('aria-label', im.alt || 'Missing image');
        d.style.cssText = im.style.cssText + 'display:flex;' + (im.style.width ? '' : 'width:560px;') + (im.style.height ? '' : 'min-height:200px;');
        d.textContent = opts.readonly && im.alt ? im.alt : 'Cannot find ' + file;
        fig.replaceChild(d, im); tell(false); refit();
      }
      if (im.complete && im.naturalWidth) tell(true);
      else { im.addEventListener('load', function () { tell(true); refit(); }, { once: true }); im.addEventListener('error', bad, { once: true }); }
    });

    // the picture behind the slide: as large as its place needs, times the zoom, with the focus as near the middle as it can be
    var covers = Array.prototype.map.call(container.querySelectorAll('.lec-cover'), function (fig) {
      var im = fig.querySelector('img'), look = fig.firstElementChild, views = JSON.parse(fig.getAttribute('data-views')), file = fig.getAttribute('data-file'), contain = fig.getAttribute('data-fit') === 'contain', shown = null;
      function place() {
        var W = fig.offsetWidth, H = fig.offsetHeight, w = im.naturalWidth || W, h = im.naturalHeight || H, v = views[0];
        views.forEach(function (x) { if (step >= x.from && (x.to === null || step <= x.to)) v = x; });
        var k = (contain ? Math.min : Math.max)(W / w, H / h) * v.zoom, a = w * k, b = h * k;
        var put = function (size, room, f) { return size <= room ? (room - size) / 2 : clamp(room / 2 - f * size, room - size, 0); };
        look.style.width = a + 'px'; look.style.height = b + 'px'; look.style.left = put(a, W, v.at[0]) + 'px'; look.style.top = put(b, H, v.at[1]) + 'px';
        Array.prototype.forEach.call(look.querySelectorAll('[data-ring]'), function (r) {
          var d = +r.getAttribute('data-ring') * a, t = r.parentNode.querySelector('.lec-tag'), off = (d ? d / 2 : 13) + 16; if (d) r.style.width = r.style.height = d + 'px';
          if (t) t.style.transform = { right: 'translate(' + off + 'px,-50%)', left: 'translate(calc(-100% - ' + off + 'px),-50%)', top: 'translate(-50%,calc(-100% - ' + off + 'px))', bottom: 'translate(-50%,' + off + 'px)' }[t.getAttribute('data-side')];
        });
        if (shown === null) setTimeout(function () { if (!opts.paper) look.classList.add('lec-look--moves'); }, 60);
        shown = v;
      }
      function tell(ok) { if (opts.onImage) opts.onImage(file, ok, im.naturalWidth, im.naturalHeight); if (ok) { shown = null; look.classList.remove('lec-look--moves'); place(); } }
      function bad() { var d = document.createElement('div'); d.className = 'lec-missing'; d.style.cssText = 'position:absolute;inset:40px'; d.setAttribute('role', 'img'); d.setAttribute('aria-label', im.alt || 'Missing image'); d.textContent = opts.readonly && im.alt ? im.alt : 'Cannot find ' + file; look.style.display = 'none'; fig.appendChild(d); tell(false); }
      if (im.complete && im.naturalWidth) setTimeout(function () { tell(true); }, 0); else { im.addEventListener('load', function () { tell(true); }, { once: true }); im.addEventListener('error', bad, { once: true }); }
      return { set: place };
    });
    // code: the lines each step is about
    var codes = Array.prototype.map.call(container.querySelectorAll('[data-code]'), function (pre) {
      var from = +pre.getAttribute('data-code'), ln = Array.prototype.slice.call(pre.querySelectorAll('.lec-ln')), last = 0;
      ln.forEach(function (l) { l.on = (l.getAttribute('data-hl') || '').split(' ').filter(Boolean).map(Number); });
      var count = (slide.blocks && onlyOf(slide.blocks, 'code')[Array.prototype.indexOf.call(container.querySelectorAll('[data-code]'), pre)] || { parts: [] }).parts.length;
      return { set: function (st) {
        last = clamp(st - from, 0, Math.max(0, count - 1)); var lit = false;
        ln.forEach(function (l) { var on = !opts.paper && count > 0 && l.on.indexOf(last) >= 0; lit = lit || on; l.classList.toggle('lec-on', on); });
        pre.classList.toggle('lec-code--lit', lit);
      } };
    });

    // Hidden content keeps its space and is hidden from screen readers; \only content
    // leaves the layout. Visibility is cleared (not set to visible) when shown, so a
    // hidden parent still hides everything inside it.
    var gated = Array.prototype.slice.call(container.querySelectorAll('[data-from]'));
    function isOn(el, s) {
      var f = +el.getAttribute('data-from');
      var toA = el.getAttribute('data-to');
      var to = toA === null || toA === 'Infinity' ? Infinity : +toA;
      return s >= f && s <= to;
    }
    function applyOnly(s) {
      gated.forEach(function (el) {
        if (el.getAttribute('data-hide') === 'none') el.style.display = isOn(el, s) ? '' : 'none';
      });
    }
    var skip = false;   // came back to this slide: its timers no longer hold up the next advance
    function waiting() { return !skip && timers.some(function (tm) { return tm.waits(); }); }
    function cue() { advanceCue.style.opacity = step >= slide.steps && !waiting() ? '.52' : '0'; }
    function setStep(st, by) {
      step = clamp(st, 0, slide.steps);
      gated.forEach(function (el) {
        var on = isOn(el, step);
        if (el.getAttribute('data-hide') === 'none') { el.style.display = on ? '' : 'none'; return; }
        if (el.getAttribute('data-hide') === 'tint') { el.classList.toggle('lec-off', !on); return; }
        el.style.transition = 'opacity .3s ease';
        el.style.opacity = on ? '1' : '0';
        el.style.visibility = on ? '' : 'hidden';
        if (on) el.removeAttribute('aria-hidden'); else el.setAttribute('aria-hidden', 'true');
      });
      jsFigs.forEach(function (j) { j.set(step); });
      covers.concat(codes).forEach(function (c) { c.set(step); });
      timers.forEach(function (tm) {
        var on = true;
        for (var el = tm.wrap; el && el !== container; el = el.parentNode) {
          if (el.hasAttribute && el.hasAttribute('data-from') && !isOn(el, step)) { on = false; break; }
        }
        tm.set(on, by);
      });
      cue();
    }
    setStep(0);
    // the deck's own fonts may arrive after the slide is drawn: measure and draw again
    var gone = false; rafs.push(function () { gone = true; });
    loadFonts(meta).then(function (fresh) { if (!fresh || gone) return; refit(); plots.concat(jsFigs).forEach(function (f) { f.again(); }); });

    var flow = container.querySelector('[data-flow]');
    var steps = Array.prototype.filter.call(container.querySelectorAll('.lec-math'), function (m) { return m.children.length > 1; });
    function lineUp() {
      steps.forEach(function (m) {
        var left = Array.prototype.map.call(m.children, function (l) { return l.querySelector('.mtable > .col-align-r'); });
        if (!left.some(Boolean)) return;
        var most = Math.max.apply(null, left.map(function (c) { return c ? c.offsetWidth : 0; }));
        Array.prototype.forEach.call(m.children, function (l, i) { if (left[i]) l.style.marginLeft = most - left[i].offsetWidth + 'px'; });
        var how = getComputedStyle(m).alignItems;
        if (how === 'center' || how === 'flex-end') { m.style.alignItems = 'flex-start'; m.style.width = 'fit-content'; m.style.marginLeft = 'auto'; if (how === 'center') m.style.marginRight = 'auto'; }
      });
    }
    if (flow) {
      fitNow = function () { requestAnimationFrame(fitFlow); };
      var fitFlow = function () {
        if (!flow.isConnected) return;
        lineUp();
        // undo any earlier fit so the measurement starts from the natural layout
        flow.style.transform = ''; flow.style.width = ''; flow.style.height = '';
        flow.style.flex = '1 1 auto'; flow.style.overflowY = ''; flow.scrollTop = 0;
        var oldFade = flow.parentNode && flow.parentNode.querySelector('[data-fade]');
        if (oldFade) oldFade.remove();
        var bodyEl = flow.firstElementChild;
        var hasOnly = gated.some(function (el) { return el.getAttribute('data-hide') === 'none'; });
        var tallAll = function () {
          // a step whose math or boxes overflow sideways counts as not fitting
          var wide = function () {
            var els = bodyEl.querySelectorAll('.katex-display, .lec-display, .lec-math, .lec-math-line, .lec-box, .lec-col, .lec-p, .lec-item');
            for (var q = 0; q < els.length; q++) if (els[q].scrollWidth > els[q].clientWidth + 2) return true;
            return bodyEl.scrollWidth > bodyEl.clientWidth + 2;
          };
          var hgt = function () { return wide() ? 1e9 : Math.max(bodyEl.scrollHeight, bodyEl.offsetHeight); };
          var t = hgt();
          if (hasOnly) { for (var s = 0; s <= slide.steps; s++) { applyOnly(s); t = Math.max(t, hgt()); } applyOnly(step); }
          return t;
        };
        // Size the slide once, for its tallest step. Only \only content changes the layout.
        var tall = flow.scrollHeight;
        if (gated.some(function (el) { return el.getAttribute('data-hide') === 'none'; })) {
          for (var s = 0; s <= slide.steps; s++) { applyOnly(s); tall = Math.max(tall, flow.scrollHeight); }
          applyOnly(step);
        }
        var over = tall - flow.clientHeight;
        var k = 1, scrolls = false, minFit = opts.minFit || 0.85;   // paper cannot scroll, so printing shrinks further
        if (over > 26) { // ignore the trailing block margin
          k = flow.clientHeight / tall;
          if (bodyEl) {
            bodyEl.classList.add('lec-measure');
            var box0 = flow.clientHeight, lo2 = minFit, hi2 = 1;
            flow.style.width = (100 / lo2) + '%';
            if (tallAll() * lo2 <= box0 + 26) {
              for (var it2 = 0; it2 < 10; it2++) {
                var m2 = (lo2 + hi2) / 2;
                flow.style.width = (100 / m2) + '%';
                if (tallAll() * m2 <= box0 + 26) lo2 = m2; else hi2 = m2;
              }
              k = Math.max(k, Math.floor(lo2 * 1000) / 1000);
            }
            flow.style.width = '';
            bodyEl.classList.remove('lec-measure');
          }
          if (k < minFit) {
            scrolls = true;
            // past 15% overflow, stop shrinking and let this slide scroll instead of losing content
            k = minFit;
            var box = flow.clientHeight;
            flow.style.overflowY = 'auto';
            flow.style.scrollbarWidth = 'thin';
            // the scale shrinks the painted box, so grow the layout box to fill the slide again
            flow.style.flex = '0 0 auto';
            flow.style.height = Math.round(box / k) + 'px';
            var host = flow.parentNode;
            if (host && !host.querySelector('[data-fade]')) {
              host.style.position = 'relative';
              var fade = document.createElement('div');
              fade.setAttribute('data-fade', '1');
              fade.style.cssText = 'position:absolute;left:0;right:0;top:' +
                Math.round(flow.offsetTop + box - 56) + 'px;height:56px;pointer-events:none;' +
                'opacity:0;transition:opacity .18s ease;' +
                'background:linear-gradient(transparent,var(--lec-background))';
              host.appendChild(fade);
              var sync = function () {
                var left = flow.scrollHeight - flow.clientHeight - flow.scrollTop;
                fade.style.opacity = left > 4 ? '1' : '0';
              };
              if (flow._lecSync) flow.removeEventListener('scroll', flow._lecSync);
              flow._lecSync = sync;
              flow.addEventListener('scroll', sync);
              requestAnimationFrame(sync);
            }
          }
          flow.style.transform = 'scale(' + k + ')';
          flow.style.width = (100 / k) + '%';
        }
        if (opts.onFit) opts.onFit(k, scrolls);
      };
      requestAnimationFrame(function () {
        fitFlow();
        // web fonts (Spectral, JetBrains Mono, and each KaTeX face on first use) may still be
        // loading at this moment; measure again once they arrive so the fit uses real metrics
        if (document.fonts && document.fonts.status !== 'loaded') {
          document.fonts.ready.then(function () { requestAnimationFrame(fitFlow); });
        }
      });
    }

    return {
      setStep: setStep,
      // pause or restart the timers that are showing
      toggleTimers: function () {
        var any = false;
        timers.forEach(function (tm) { if (tm.state !== 'idle') { tm.toggle(); any = true; } });
        cue();
        return any;
      },
      // start the timers that wait for an advance; true when there were some
      startTimers: function () {
        if (!waiting()) return false;
        timers.forEach(function (tm) { if (tm.waits()) tm.toggle(); });
        cue(); return true;
      },
      skipTimers: function () { skip = true; cue(); },
      destroy: function () { rafs.forEach(function (f) { f(); }); container.innerHTML = ''; }
    };
  }

  /* ---------- player: one slide at a time, with its tray and progress bar ----------
     Used by the editor and by every published file, so the two always behave the same. */
  function player(root, opts) {
    opts = opts || {};
    ensureEngineCSS();
    root.classList.add('lec-player');
    root.innerHTML =
      '<div class="lec-stage-slide" role="region" aria-roledescription="slide"></div>' +
      '<div class="lec-tray">' +
      '<button type="button" class="lec-nav" data-act="prev" aria-label="Previous" title="Previous (\u2190)">\u2190</button>' +
      '<button type="button" class="lec-nav" data-act="next" aria-label="Next" title="Next (\u2192 or space)">\u2192</button>' +
      '<div class="lec-footer"></div><div class="lec-copy"></div><div class="lec-counter"></div></div>' +
      '<div class="lec-bar"></div><div class="lec-track" title="Drag to scrub through the deck"></div>' +
      '<div class="lec-sr" aria-live="polite"></div>';
    var slideEl = root.querySelector('.lec-stage-slide'), tray = root.querySelector('.lec-tray');
    var bar = root.querySelector('.lec-bar'), track = root.querySelector('.lec-track'), sr = root.querySelector('.lec-sr');
    var footer = root.querySelector('.lec-footer'), copy = root.querySelector('.lec-copy'), counter = root.querySelector('.lec-counter');
    var navs = root.querySelectorAll('.lec-nav');
    navs[0].onclick = function () { go(-1); };
    navs[1].onclick = function () { go(1); };
    (opts.extraButtons || []).forEach(function (bt) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'lec-extra';
      b.innerHTML = bt.html; b.title = bt.title || '';
      if (bt.label) b.setAttribute('aria-label', bt.label);
      b.onclick = bt.onClick;
      tray.appendChild(b);
      bt.el = b;
    });

    var slides = [], meta = {}, si = 0, step = 0, ctrl = null, backStack = [];
    function mainCount() { var k = 0; while (k < slides.length && !slides[k].appendix) k++; return Math.max(1, k); }
    var retBtn = document.createElement('button');
    retBtn.type = 'button'; retBtn.className = 'lec-return'; retBtn.style.display = 'none';
    root.appendChild(retBtn);
    function goBack() {
      var b = backStack.pop();
      if (!b) return;
      si = clamp(b.si, 0, slides.length - 1); step = clamp(b.step, 0, slides[si].steps); mount();
    }
    retBtn.onclick = function (e) { e.stopPropagation(); goBack(); };
    slideEl.addEventListener('click', function (e) {
      if (e.target && e.target.closest && e.target.closest('a[href]')) { e.stopPropagation(); return; }
      var a = e.target && e.target.closest ? e.target.closest('[data-goto]') : null;
      if (!a) return;
      var lab = a.getAttribute('data-goto'), k = -1;
      for (var q = 0; q < slides.length; q++) if (slides[q].opts && slides[q].opts.label === lab) { k = q; break; }
      if (k < 0 || k === si) return;
      e.preventDefault(); e.stopPropagation();
      backStack.push({ si: si, step: step });
      si = k; step = 0; mount();
    });
    function settings() {
      [].forEach.call(navs, function (n) { n.style.opacity = opts.arrowOpacity == null ? 0.6 : opts.arrowOpacity; });
    }
    function chrome() {
      var slide = slides[si] || {}, n = slides.length || 1;
      var mode = String(meta.footer || 'section').toLowerCase();
      var label = mode === 'none' ? '' : mode === 'slide' ? (slide.title || meta.title) : mode === 'deck' ? meta.title
        : (slide.section || meta.title);
      footer.innerHTML = inline(label || '');
      copy.textContent = meta.copyright || opts.copyright || '';
      var el = clockStart ? Math.floor((Date.now() - clockStart) / 1000) : 0;
      var mainN = mainCount();
      counter.textContent = (slide.appendix ? 'A' + (si - mainN + 1) : (si + 1) + ' / ' + mainN) +
        (clockOn ? '  \u00b7  ' + Math.floor(el / 60) + ':' + ('0' + el % 60).slice(-2) : '');
      counter.style.display = /^(off|no|false|0)$/i.test(meta.slidenumbers || '') ? 'none' : '';
      var showBar = !/^(off|no|false|0)$/i.test(meta.progressbar || '');
      bar.style.display = showBar ? '' : 'none';
      bar.style.width = (slide.appendix ? 100 : (si + 1) / mainN * 100) + '%';
      slideEl.setAttribute('aria-label', 'Slide ' + (si + 1) + ' of ' + n);
      var top = backStack[backStack.length - 1];
      if (top && top.si !== si) { retBtn.style.display = ''; retBtn.textContent = '\u21A9 Back to slide ' + (slides[top.si] && slides[top.si].appendix ? 'A' + (top.si - mainN + 1) : top.si + 1); }
      else retBtn.style.display = 'none';
    }
    function announce() {
      var slide = slides[si] || {};
      var title = slide.kind === 'title' ? meta.title : slide.title;
      sr.textContent = 'Slide ' + (si + 1) + ' of ' + slides.length + (title ? ': ' + plainText(title) : '');
    }
    function changed() { if (opts.onChange) opts.onChange(si, step); }
    function mount() {
      if (!slides.length) return;
      if (ctrl) ctrl.destroy();
      // the theme's colors, for the tray and everything drawn by the player
      ROLES.forEach(function (r) { root.style.removeProperty(roleVar(r.name)); });
      var tc = meta.themeColors || DEFAULT_THEME;
      ROLES.forEach(function (r) { if (tc[r.name] && tc[r.name] !== r.color) root.style.setProperty(roleVar(r.name), tc[r.name]); });
      if (tc['font.code']) root.style.setProperty('--lec-fm', fontStack(tc['font.code'], true)); else root.style.removeProperty('--lec-fm');
      if (tc['font.text']) root.style.setProperty('--lec-ft', fontStack(tc['font.text'])); else root.style.removeProperty('--lec-ft');
      ctrl = mountSlide(slideEl, slides[si], meta, { readonly: opts.readonly, onFit: opts.onFit, onImage: opts.onImage, prepare: opts.prepare });
      ctrl.setStep(step);
      chrome(); announce(); changed();
    }
    function go(d) {
      var slide = slides[si];
      if (!slide) return;
      if (d > 0) {
        if (ctrl.startTimers()) return;
        if (step < slide.steps) { step++; ctrl.setStep(step, 1); changed(); }
        else if (si < slides.length - 1) { si++; step = 0; mount(); }
      } else {
        if (step > 0) { step--; ctrl.setStep(step); changed(); }
        else if (si > 0) { si--; step = slides[si].steps; mount(); ctrl.skipTimers(); }
      }
    }
    function jump(i) {
      if (!slides.length) return;
      var k = clamp(i, 0, slides.length - 1);
      if (k === si) return;
      si = k; step = 0; mount();
    }

    track.addEventListener('pointerdown', function (e) {
      function pick(cx) {
        var r = track.getBoundingClientRect();
        if (!r.width) return;
        jump(Math.floor(clamp((cx - r.left) / r.width, 0, 0.9999) * mainCount()));
      }
      function move(ev) { ev.preventDefault(); pick(ev.clientX); }
      function up() {
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', up);
        bar.style.height = ''; bar.style.transition = '';
      }
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
      bar.style.height = '10px'; bar.style.transition = 'none';
      pick(e.clientX);
    });

    var typed = '', clockOn = false, clockStart = 0;
    setInterval(function () { if (clockOn) chrome(); }, 1000);
    function onKey(e) {
      if (!/^[0-9g]$/.test(e.key)) typed = '';
      if (opts.keysEnabled && !opts.keysEnabled()) return;
      var t = e.target, tag = t && t.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (t && t.isContentEditable)) return;
      // a focused button already acts on Space and Enter
      if (tag === 'BUTTON' && (e.key === ' ' || e.key === 'Enter')) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown' || e.key === 'Enter') { e.preventDefault(); go(1); }
      else if (e.key === 'ArrowLeft' || e.key === 'PageUp' || e.key === 'Backspace') { e.preventDefault(); go(-1); }
      else if (e.key === 'Home') { e.preventDefault(); jump(0); }
      else if (e.key === 'End') { e.preventDefault(); jump(mainCount() - 1); }
      else if (/^[0-9]$/.test(e.key)) { typed = (typed + e.key).slice(-3); return; }
      else if (e.key === 'g') { e.preventDefault(); if (typed) jump(clamp(parseInt(typed, 10) - 1, 0, mainCount() - 1)); }
      else if (e.key === 'c') { e.preventDefault(); clockOn = !clockOn; if (clockOn && !clockStart) clockStart = Date.now(); chrome(); }
      else if (e.key === 'b') { e.preventDefault(); goBack(); }
      else if (e.key === 't') { if (ctrl && ctrl.toggleTimers()) e.preventDefault(); }
      else if (e.key === 'f') {
        e.preventDefault();
        if (document.fullscreenElement) document.exitFullscreen();
        else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen();
      }
    }
    if (opts.keys !== false) window.addEventListener('keydown', onKey);
    settings();

    return {
      // Show a parsed deck, keeping the position when possible.
      setDeck: function (parsed, atSlide, atStep) {
        // the way back from a \goto belongs to the deck it was taken in
        var same = meta && meta.title === parsed.meta.title;
        slides = parsed.slides; meta = parsed.meta; deckScale(meta);
        backStack = backStack.filter(function (b) { return same && b.si < slides.length; });
        si = clamp(atSlide == null ? si : atSlide, 0, slides.length - 1);
        step = clamp(atStep || 0, 0, slides[si].steps);
        mount();
      },
      go: go, jump: jump, remount: mount,
      setOptions: function (o) { for (var k in o) opts[k] = o[k]; settings(); chrome(); },
      get si() { return si; }, get step() { return step; },
      destroy: function () {
        window.removeEventListener('keydown', onKey);
        if (ctrl) ctrl.destroy();
        root.innerHTML = '';
      }
    };
  }

  /* ---------- printing ----------
     One page per slide at its last step, for the editor's Save PDF. Slides, sections, and title
     slides marked [pdf=off] are left out. The browser drops KaTeX's hidden MathML from a PDF, so
     each formula is given spoken text that it keeps: opts.speak(mathml, tex) returns the words. */
  function inPDF(s) { return !(s.opts && s.opts.pdf === 'off'); }
  function accessiblePage(page, speak) {
    var each = function (sel, f) { Array.prototype.forEach.call(page.querySelectorAll(sel), f); };
    each('.katex', function (k) {
      if (!k.querySelector('.katex-mathml')) return;   // the end of a formula that was split by hold(): its words are with the beginning
      var an = k.querySelector('annotation'), src = an ? an.textContent : '', ma = k.querySelector('math');
      var html = k.querySelector('.katex-html'), ml = k.querySelector('.katex-mathml');
      if (html) html.removeAttribute('aria-hidden');
      if (ml) ml.setAttribute('aria-hidden', 'true');
      k.setAttribute('role', 'img');
      k.setAttribute('aria-label', (speak && ma && speak(ma.outerHTML, src)) || src);
    });
    each('canvas', function (c) { c.setAttribute('role', 'img'); c.removeAttribute('tabindex'); });
    each('figure', function (f) { f.setAttribute('role', 'presentation'); });
    each('img[alt=""]', function (im) { im.setAttribute('role', 'presentation'); });
    each('h1 br, h2 br', function (r) { r.parentNode.insertBefore(document.createTextNode(' '), r); });
  }
  // Each slide is centered on a sheet, at the largest size that fits inside the margin.
  var PAPER = { letter: ['Letter, landscape', 'letter landscape', 11, 8.5, 0.25], a4: ['A4, landscape', 'A4 landscape', 297 / 25.4, 210 / 25.4, 0.25], slide: ['Slide size, no margins', '13.333in 7.5in', 40 / 3, 7.5, 0] };
  // Fills host with .lec-page elements, one to a sheet (opts.paper: letter, a4, or slide). ready resolves once fonts, images, and figures have settled.
  function printPages(parsed, host, opts) {
    opts = opts || {};
    host.innerHTML = ''; deckScale(parsed.meta);
    var P = PAPER[opts.paper] || PAPER.letter, k = Math.min((P[2] - 2 * P[4]) * 96 / 1920, (P[3] - 2 * P[4]) * 96 / 1080);
    var rule = document.createElement('style'); rule.textContent = '@page{size:' + P[1] + ';margin:0}'; document.head.appendChild(rule);
    var ctrls = [], missing = [];
    parsed.slides.forEach(function (s, i) {
      if (!inPDF(s)) return;
      var page = document.createElement('div'), inner = document.createElement('div');
      page.className = 'lec-page';
      inner.style.cssText = 'position:absolute;inset:0';
      var sheet = document.createElement('div');
      // a hair under the page, so that rounding never makes an empty one
      sheet.className = 'lec-sheet'; sheet.style.cssText = 'position:relative;overflow:hidden;width:' + P[2] + 'in;height:' + (P[3] * 96 - 0.5) + 'px';
      // zoom, not a transform: the browser splits and shrinks pages by the size before a transform
      page.style.cssText = 'position:absolute;zoom:' + k + ';left:' + (P[2] * 96 / k - 1920) / 2 + 'px;top:' + (P[3] * 96 / k - 1080) / 2 + 'px' + (P[4] ? ';outline:2px solid #C4CCCF' : '') + ';' + themeStyle(parsed.meta.themeColors);
      sheet.appendChild(page); page.appendChild(inner); host.appendChild(sheet);
      var c = mountSlide(inner, s, parsed.meta, { minFit: 0.4, paper: true, onImage: function (f, ok) { if (!ok && missing.indexOf(f) < 0) missing.push(f); } });
      c.setStep(s.steps); ctrls.push(c);
      accessiblePage(page, opts.speak);
      if (!/^(off|no|false|0)$/i.test(parsed.meta.slidenumbers || '')) {
        var n = document.createElement('div');
        n.className = 'lec-page-num'; n.setAttribute('aria-hidden', 'true'); n.textContent = i + 1; page.appendChild(n);
      }
      if (parsed.meta.copyright) { var cl = document.createElement('div'); cl.className = 'lec-copyline'; cl.textContent = parsed.meta.copyright; page.appendChild(cl); }
    });
    var imgs = Array.prototype.map.call(host.querySelectorAll('img'), function (im) {
      return im.complete ? null : new Promise(function (r) { im.addEventListener('load', r); im.addEventListener('error', r); });
    });
    var wait = Promise.all(imgs.concat(loadFonts(parsed.meta), document.fonts ? document.fonts.ready : null)).then(function () {
      return new Promise(function (r) { setTimeout(r, 1500); });   // a figure that moves runs for a moment first
    });
    return {
      pages: ctrls.length, missing: missing, ready: wait,
      destroy: function () { ctrls.forEach(function (c) { c.destroy(); }); host.innerHTML = ''; rule.remove(); }
    };
  }

  /* ---------- published standalone build ----------
     The engine, KaTeX, and the fonts go inside the file. Images do not: the file asks for them by
     the paths in the source, so it must sit in the folder those paths start from. */
  function scriptSafe(js) { return String(js).replace(/<\/(script)/gi, '<\\/$1'); }
  // opts.assets: { katexJs, katexCss, fontCss, fonts, notice }, all as text
  function STANDALONE(source, opts) {
    opts = opts || {};
    var parsed = parse(source), A = opts.assets;
    return '<!DOCTYPE html>\n<html lang="' + escAttr(parsed.meta.lang || 'en') + '"><head><meta charset="utf-8">' +
      '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">' +
      '<meta name="generator" content="TangentDeck ' + VERSION + '">' +
      '<title>' + esc(plainText(parsed.meta.title) || 'Slides') + '</title>' +
      '<!--\nMade with TangentDeck ' + VERSION + ', ' + HOME + '\nThe slides in this page belong to their author. They are not covered by the licenses of the software below.\n\n' +
      'TangentDeck engine: Copyright 2026 Matthew Badger. Mozilla Public License 2.0, https://mozilla.org/MPL/2.0/. Its source is the last script but one on this page.\n' +
      (A.notice ? A.notice.replace(/--+/g, '-') + '\n' : '') + '-->' +
      '<style>' + A.katexCss + '</style>' +
      '<style>' + A.fontCss + '</style>' +
      '<script>' + scriptSafe(A.katexJs) + '<\/script>' +
      '<style>html,body{margin:0;height:100%;background:' + parsed.meta.themeColors.background + ';overflow:hidden}' +
      '#wrap{position:fixed;inset:0;overflow:hidden}' +
      '#stage{position:absolute;top:0;left:0;width:1920px;height:1080px;transform-origin:top left}</style></head>' +
      '<body><main id="wrap"><div id="stage"></div></main>' +
      '<script>window.LECTURE_SOURCE=' + scriptSafe(JSON.stringify(source)) + '' +
      ';window.LECTURE_FONTS=' + scriptSafe(JSON.stringify(A.fonts || {})) + ';window.LECTURE_SCALE=' + (opts.scale || BASE) + ';window.LECTURE_THEMES=' + scriptSafe(JSON.stringify(publishedThemes(parsed))) + ';<\/script>' +
      '<script>' + scriptSafe(ENGINE_SOURCE) + '<\/script>' +
      '<script>(' + scriptSafe(PLAYER.toString()) + ')();<\/script></body></html>';
  }
  function PLAYER() {
    var q = null, L = window.Lecture;
    try { q = new URLSearchParams(location.search).get('scale'); } catch (e) { }
    L.setScale(window.LECTURE_SCALE || 1);
    if (parseFloat(q) > 0) L.forceScale(parseFloat(q));
    var deck = L.parse(window.LECTURE_SOURCE), start = 0;
    try { var h = parseInt((location.hash || '').slice(1), 10); if (h > 0) start = h - 1; } catch (e) { }
    // measure the first slide once the fonts are in
    L.loadFonts(deck.meta).then(function () { return document.fonts ? document.fonts.ready : 0; }).then(function () {
      var P = L.player(document.getElementById('stage'), { readonly: true });
      P.setDeck(deck, Math.min(start, deck.slides.length - 1), 0);
      L.thumbs(P, document.getElementById('stage'));
    });
  }
  // Fits the stage to the window. On touch screens it adds a button for each thumb: at mid height in
  // the side margins in landscape, and just below the slide in portrait.
  function thumbs(P, stage) {
    var touch = matchMedia('(any-pointer: coarse)').matches || /[?&]touch\b/.test(location.search), bt = [];
    if (touch) {
      document.documentElement.classList.add('lec-touch');
      [['Back', 'M15 5l-7 7 7 7', -1], ['Forward', 'M9 5l7 7-7 7', 1]].forEach(function (d) {
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'lec-thumb'; b.setAttribute('aria-label', d[0]);
        b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + d[1] + '"/></svg>';
        b.onclick = function () { P.go(d[2]); };
        document.body.appendChild(b); bt.push(b);
      });
    }
    function fit() {
      var W = innerWidth, H = innerHeight, s = Math.min(W / 1920, H / 1080), sw = 1920 * s, sh = 1080 * s, B = 56, tall = H - sh > 160;
      var top = touch && tall ? Math.max(0, (H - sh - 100) / 2) : (H - sh) / 2;
      stage.style.transform = 'scale(' + s + ')'; stage.style.left = (W - sw) / 2 + 'px'; stage.style.top = top + 'px';
      if (!touch) return;
      var m = (W - sw) / 2, x = tall ? 24 : Math.max(6, (m - B) / 2), y = tall ? top + sh + 20 : (H - B) / 2;
      bt[0].style.left = x + 'px'; bt[1].style.right = x + 'px';
      bt.forEach(function (b) { b.style.top = y + 'px'; b.style.opacity = !tall && m < B - 6 ? .45 : ''; });
    }
    addEventListener('resize', fit); fit();
  }

  // A theme that comes from a themes/ file is copied in, so the published file stands alone.
  function publishedThemes(parsed) {
    var used = {}, reg = (typeof window !== 'undefined' && window.LECTURE_THEMES) || {};
    (parsed.theme.chain || []).forEach(function (n) { if (!parsed.themes[n] && reg[n]) used[n] = reg[n]; });
    return used;
  }

  var STARTER = "\\tangentdeck{" + DECK_VERSION + "}\n% Lines beginning with % are comments and never appear on a slide.\n\\title{Title}\n\\course{Course or event}\n\\author{Your name}\n\\date{Month D, YYYY}\n\\theme{tangent}\n% You Try timers wait for the next advance. Write auto to start them at once, or click to start them by hand.\n\\timers{advance}\n% The chevron at the right edge shows when the next advance changes the slide. Write off to hide it.\n\\chevron{on}\n\n\\titleslide\n\n\\section{First idea}\n\n\\slide{A slide with steps}\nOne sentence of setup, with a formula $f(x)=x^2$ in it\n\\pause\n\\begin{itemize}\n\\item First point\n\\pause\n\\item Second point, with \\alert{emphasis}\n\\end{itemize}\n\\pause\nThe chevron › at the right edge says that the next advance changes the slide\n\n\\slide{A derivation}\n\\begin{align}\n\\frac{f(a+h)-f(a)}{h} &= \\text{something} \\\\[2pt]\n\\pause\n&= \\text{something simpler}\n\\end{align}\n\\pause\n\\begin{definition}{Name}\nState the definition here\n\\end{definition}\n\n\\slide{A graph}\nDouble-click the graph to change it\n\\begin{plot}\nf = x^2\ndomain = -0.5:3\na = 1\ntangent = true\nsize = 1600x640\n\\end{plot}\n\n\\slide{Two columns}\n\\begin{columns}[1 1]\nText on the left\n\\columnbreak\nText on the right. The Image button puts an image here\n\\end{columns}\n\n\\slide{You Try}\n\\begin{youtry}[60]\nState a short problem here\n\\end{youtry}\n";

  window.Lecture = {
    starter: STARTER,
    setScale: function (k) { BASE = Math.max(0.8, Math.min(1.6, +k || 1)); return SC = BASE; },
    forceScale: function (k) { FORCED = k; },
    getScale: function () { return SC; },
    parse: parse, mountSlide: mountSlide, slideHTML: slideHTML, formulaErrors: formulaErrors, player: player, standalone: STANDALONE, thumbs: thumbs, printPages: printPages, papers: PAPER, inPDF: inPDF,
    graphics: graphics, options: options, setFileResolver: function (fn) { fileResolver = fn || null; }, setFontResolver: function (fn) { fontResolver = fn || null; }, loadFonts: loadFonts, ownFonts: Object.keys(OWN_FONTS), codeEnd: codeEnd, colors: C, fonts: { text: FT, mono: FM }, compile: compile, figureStart: function () { return figureClock; }, figureColors: figureColors,
    compileExpr: compileExpr, version: VERSION, deckVersion: DECK_VERSION, piLabel: piLabel, plotLines: PLOT_LINES, colorOf: plotColor,
    // for the editor's Theme dialog
    themes: {
      isBuiltin: function (n) { return BUILTIN.some(function (t) { return t.name === n; }); },
      roles: ROLES, defaults: DEFAULT_THEME, pairs: contrastPairs(), resolve: resolveTheme, blocks: themeBlocks,
      blockText: blockText, spares: SPARE, spare: function (k, now, background) { return builtinSpare(k, now) ? spareColor(k, now, background) : now; }, contrast: contrastRatio, color: colorValue, style: themeStyle, forPublish: publishedThemes,
      available: function (source) {
        var out = BUILTIN.map(function (t) { return { name: t.name, about: t.about, from: 'built in' }; });
        Object.keys(fileThemes()).forEach(function (n) { out.push({ name: n, from: 'theme file' }); });
        Object.keys(themeBlocks(source)).forEach(function (n) { out.push({ name: n, from: 'this lecture' }); });
        return out;
      },
      fileText: function (name, block) {
        return '(window.LECTURE_THEMES = window.LECTURE_THEMES || {})[' + JSON.stringify(name) + '] = String.raw`' + block + '`;\n';
      },
      suggestions: {
        text: ['#111111', '#000000', '#125A56', '#003D3A', '#00767B', '#2A55B8', '#1E3F8A', '#8E3A8A', '#007358', '#A84506', '#D11807', '#A00000', '#A01813', '#555555'],
        line: ['#125A56', '#238F9D', '#00767B', '#2A55B8', '#8E3A8A', '#007358', '#A84506', '#D11807', '#A01813', '#222222', '#555555'],
        edge: ['#125A56', '#238F9D', '#42A7C6', '#F57634', '#A01813', '#555555', '#2A55B8', '#8E3A8A', '#007358', '#A84506'],
        fill: ['#FFFFFF', '#FAFAFA', '#DEE6E7', '#EEF2F2', '#ECEADA', '#F7F6EE', '#EAF4FB', '#F2F8FC', '#F4EEF6', '#EEF6F1', '#FBF1E8', '#C6DBED', '#E8EFEF']
      }
    }
  };
})();
