# This Source Code Form is subject to the terms of the Mozilla Public License, v. 2.0. If a copy of the MPL was not
# distributed with this file, You can obtain one at https://mozilla.org/MPL/2.0/.
# TangentDeck. Copyright 2026 Matthew Badger. SPDX-License-Identifier: MPL-2.0
# Shared by every test: builds a copy of the editor with a small deck of pictures, and works inside tests/out.
import os, sys, json, shutil, subprocess
from pathlib import Path
TESTS = Path(__file__).resolve().parent
ROOT = TESTS.parent
SAMPLES = ROOT / 'samples'
OUT = TESTS / 'out'
DEMO = OUT / 'demo'
EDITOR = (DEMO / 'editor.html').as_uri()
MET = "localStorage.setItem('td@'+location.pathname.replace(/[^/]*$/,'')+':met','1')"   # skips the first-time panel
MAC = sys.platform == 'darwin'
UNDO, REDO, END = 'ControlOrMeta+z', 'ControlOrMeta+Shift+z', 'Meta+ArrowDown' if MAC else 'Control+End'
# TD_CHROME: the path of a Chrome or Chromium. Without it, the Chrome installed on this computer.
CHROME = {'executable_path': os.environ['TD_CHROME']} if os.environ.get('TD_CHROME') else {'channel': 'chrome'}


def build():
    for d in (DEMO / 'figures', OUT / 'pub', OUT / 'zip', OUT / 'cp' / 'A', OUT / 'cp' / 'B'): d.mkdir(parents=True, exist_ok=True)
    for f in list((TESTS / 'fixtures' / 'figures').iterdir()) + [f for f in (SAMPLES / 'figures').iterdir() if f.suffix != '.md']: shutil.copy(f, DEMO / 'figures')
    extra = OUT / 'extra.js'
    extra.write_text("window.TD_DECKS={'Linked images':%s,'New lecture':undefined};" % json.dumps((TESTS / 'fixtures' / 'images.txt').read_text(encoding='utf-8')).replace('</', '<\\/'), encoding='utf-8')
    subprocess.run(['node', 'build.mjs'], cwd=ROOT, check=True, stdout=subprocess.DEVNULL, env=dict(os.environ, TD_OUT=str(DEMO / 'editor.html'), TD_EXTRA='@' + str(extra)))
    for k in 'AB': shutil.copy(DEMO / 'editor.html', OUT / 'cp' / k / 'TangentDeck.html')


def mixed_folder():  # decks of every kind, beside files that are not decks
    d = OUT / 'cp' / 'mix'; shutil.rmtree(d, ignore_errors=True); (d / 'figures').mkdir(parents=True)
    for name, text in {
        'talk.txt': '\\title{T}\n\\slide{Talk}\nhi', 'notes.txt': 'buy milk', 'paper.tex': '\\documentclass{article}\n\\section{Intro}', 'old.tex': '\\slide{Old tex}\nx',
        'lec.js': '(window.LECTURES_V2 = window.LECTURES_V2 || {})["Lec"] = String.raw`\\slide{JS}\nx`;\n', 'talk.tex': '\\slide{Older talk}\nx' }.items(): (d / name).write_text(text, encoding='utf-8')
    return str(d)


def find(words):  # a sample by the start of its name, or a path
    p = Path(words)
    if p.exists(): return p
    m = sorted(SAMPLES.glob(words + '*.txt'))
    if not m: sys.exit('no sample starts with ' + words)
    return m[0]


OUT.mkdir(exist_ok=True)
if not os.environ.get('TD_BUILT'): build()
os.chdir(OUT)
