/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/.
 *
 * TangentDeck. Copyright 2026 Matthew Badger
 * SPDX-License-Identifier: MPL-2.0 */

// npm install && npm run build  ->  dist/TangentDeck.html, one file that needs nothing else.
// For the tests: TD_OUT (where to write), TD_EXTRA (script run before the editor starts, or @ and a file that holds it).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), at = (...p) => path.join(here, ...p);
const N = [at('node_modules'), at('..', 'node_modules')].find((p) => fs.existsSync(path.join(p, 'katex')));
if (!N) { console.error('Run npm install first.'); process.exit(1); }
const given = process.env.TD_EXTRA || '', extra = given[0] === '@' ? fs.readFileSync(given.slice(1), 'utf8') : given;
const pkg = JSON.parse(fs.readFileSync(at('package.json'), 'utf8')), read = (p) => fs.readFileSync(p, 'utf8'), lib = (p) => read(path.join(N, p)), b64 = (p) => fs.readFileSync(path.join(N, p)).toString('base64');
const stamp = (s) => s.replace(/__VERSION__/g, pkg.version).replace(/__HOME__/g, pkg.homepage), src = (f) => stamp(read(at('src', f))), safe = (s) => s.replace(/<\/(script)/gi, '<\\/$1');

// ---------- fonts and math styles, inside the file ----------
const face = (name, file, weight, style) => `@font-face{font-family:'${name}';font-style:${style};font-weight:${weight};font-display:block;src:url(data:font/woff2;base64,${b64('@fontsource/' + file + '.woff2')}) format("woff2")}`;
const slideFonts = [['Spectral', 'spectral', 400, 'normal'], ['Spectral', 'spectral', 400, 'italic'], ['Spectral', 'spectral', 600, 'normal'], ['Spectral', 'spectral', 600, 'italic'], ['JetBrains Mono', 'jetbrains-mono', 400, 'normal'], ['JetBrains Mono', 'jetbrains-mono', 600, 'normal']];
const sansFonts = [[400, 'normal'], [400, 'italic'], [600, 'normal'], [600, 'italic']].map(([w, st]) => ['Source Sans 3', 'source-sans-3', w, st]);
const faces = (list) => list.map(([a, f, w, s]) => face(a, `${f}/files/${f}-latin-${w}-${s}`, w, s)).join('\n');
const katexCss = lib('katex/dist/katex.min.css').replace(/src:url\(fonts\/([^)]+?\.woff2)\) format\("woff2"\)(,url\([^)]*\) format\("[^"]*"\))*/g, (m, f) => `src:url(data:font/woff2;base64,${b64('katex/dist/fonts/' + f)}) format("woff2")`);

// ---------- licenses ----------
const tidy = (s) => s.replace(/(Copyright[^\n]*?)( \S+\.ttf: Copyright[^\n]*)+/g, '$1').trim();
const L = (f) => tidy(read(at('licenses', f + '.txt'))), rule = '\n\n' + '-'.repeat(70) + '\n\n';
const ofl = L('spectral').split(/\n/).slice(1).join('\n').trim(), who = (f) => L(f).split('\n')[0];
const deckNotice = `KaTeX ${JSON.parse(lib('katex/package.json')).version}, typesetting of formulas\n\n${L('KaTeX')}\n\nFonts, where they are used: Spectral (${who('spectral')}), JetBrains Mono (${who('jetbrains-mono')}), and Source Sans 3 (${who('source-sans-3')}), under the SIL Open Font License 1.1, https://openfontlicense.org`;
const all = [`TangentDeck ${pkg.version}\nCopyright 2026 Matthew Badger\n\n${read(at('LICENSE')).trim()}`,
  `KaTeX\n\n${L('KaTeX')}`,
  `Fonts\n\nSpectral: ${who('spectral')}\nJetBrains Mono: ${who('jetbrains-mono')}\nSource Sans 3: ${who('source-sans-3')}\n\n${ofl}`,
  `Speech Rule Engine\n\n${L('speech-rule-engine')}`, `xmldom, part of Speech Rule Engine\n\n${L('xmldom')}`, `wicked-good-xpath, part of Speech Rule Engine\n\n${L('wicked-good-xpath')}`].join(rule);

// ---------- the logo ----------
// the drawings of the web site, written into the page; their inner names get a prefix, so that no slide's picture can share them
const drawing = (f) => read(at('docs', 'images', f)).replace(/<!--[\s\S]*?-->/g, '').trim(), logo = drawing('logo-with-name-dark.svg').replace(/\bid="/g, 'id="td-').replace(/url\(#/g, 'url(#td-').replace(/href="#/g, 'href="#td-');
const icon = 'data:image/svg+xml;base64,' + Buffer.from(drawing('icon.svg')).toString('base64');

// ---------- the page ----------
const page = `<!DOCTYPE html>
<!--
TangentDeck ${pkg.version}, ${pkg.homepage}
Copyright 2026 Matthew Badger

This Source Code Form is subject to the terms of the Mozilla Public License, v. 2.0. If a copy of the MPL was not
distributed with this file, You can obtain one at https://mozilla.org/MPL/2.0/.

The slides you make are yours: the license covers the program, not the decks written with it.
KaTeX, Speech Rule Engine, and the fonts in this file have their own licenses. All of them are given in full in the
element with id "licenses" below, and in the editor under Files.
-->
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>TangentDeck</title><link rel="icon" type="image/svg+xml" href="${icon}"><meta name="generator" content="TangentDeck ${pkg.version}">
<style id="font-css">${faces(slideFonts)}</style><style id="font-css-sans">${faces(sansFonts)}</style><style id="katex-css">${katexCss}</style><style>${src('page.css')}</style>
<script type="text/plain" id="licenses">${safe(all)}</script>
<script type="text/plain" id="deck-notice">${safe(deckNotice)}</script>
<script id="katex-js">${safe(lib('katex/dist/katex.min.js'))}</script>
<script>${safe(src('engine.js'))}</script></head><body>
<div id="editor">${src('editor.html').replace('<!-- logo -->', () => logo)}</div>
<script type="text/plain" id="sre-js">${safe(lib('speech-rule-engine/lib/sre.js'))}</script>
<script type="text/plain" id="sre-base">${safe(lib('speech-rule-engine/lib/mathmaps/base.json'))}</script>
<script type="text/plain" id="sre-en">${safe(lib('speech-rule-engine/lib/mathmaps/en.json'))}</script>
<script>window.TD_DECKS={'New lecture':undefined};${extra}</script>
<script>${['panel.js', 'editor.js', 'tools.js', 'figure.js', 'graph.js', 'box.js', 'files.js'].map((f) => safe(src(f))).join('\n')}
window.TD_DECKS['New lecture'] = window.Lecture.starter;
const editor = window.TD = new Editor({ textScale: 1.2, copyright: '', showSourceButton: true, arrowOpacity: 0.6 });
window.addEventListener('afterprint', () => editor.donePdf());
editor.attach(document.getElementById('editor'));</script></body></html>`;
const out = process.env.TD_OUT || at('dist', 'TangentDeck.html');
fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, page);
console.log(out, (page.length / 1024 | 0) + ' KB');
