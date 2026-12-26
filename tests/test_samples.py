# This Source Code Form is subject to the terms of the Mozilla Public License, v. 2.0. If a copy of the MPL was not
# distributed with this file, You can obtain one at https://mozilla.org/MPL/2.0/.
# TangentDeck. Copyright 2026 Matthew Badger. SPDX-License-Identifier: MPL-2.0
# Every sample: no problems, no errors, nothing too tall, a hint under each figure that can be used. Then the figures are used.
from common import *
import base64
from playwright.sync_api import sync_playwright
ok = lambda n, c, x='': print(('PASS ' if c else 'FAIL ') + n, x if not c else '')
AUDIO = "(()=>{const A=window.AudioContext;window.live=0;window.AudioContext=class extends A{createOscillator(){const o=super.createOscillator(),s=o.start.bind(o);o.start=(...a)=>{window.live++;o.addEventListener('ended',()=>window.live--);return s(...a)};return o}}})()"
with sync_playwright() as p:
    b = p.chromium.launch(**CHROME); pg = b.new_page(viewport={'width': 1600, 'height': 900}); W = pg.wait_for_timeout; er = []
    pg.on('pageerror', lambda e: er.append(str(e))); pg.add_init_script(AUDIO); pg.goto(EDITOR); W(900)
    text = lambda f: find(f).read_text(encoding='utf-8')
    def load(f): pg.evaluate('(s)=>{TD.load(s,0)}', text(f)); W(400)
    def jump(n): pg.evaluate('n=>TD.player.jump(n-1)', n); W(500)
    def at(x, y, w, h): r = pg.query_selector('[data-ref=playerRef] canvas').bounding_box(); return r['x'] + r['width'] * x / w, r['y'] + r['height'] * y / h
    look = lambda: pg.evaluate("document.querySelector('[data-ref=playerRef] canvas').toDataURL()")
    for f in sorted(SAMPLES.glob('*.txt')):
        load(str(f)); W(2200); n = pg.evaluate('TD.slides.length'); bad = pg.evaluate('TD.parsed.warnings'); tall = []
        for i in range(n):
            pg.evaluate('(i)=>{TD.player.jump(i);for(let k=0;k<TD.slides[i].steps;k++)TD.player.go(1)}', i); W(120)
            t = pg.evaluate("(()=>{const f=document.querySelector('[data-ref=playerRef] [data-flow]');if(!f)return 0;const p=f.parentNode;return p.scrollHeight-p.clientHeight})()")
            if t > 4 and pg.evaluate("getComputedStyle(document.querySelector('[data-ref=playerRef] [data-flow]').parentNode).overflowY!=='hidden'"): tall.append(i + 1)
        main = pg.evaluate('TD.slides.filter(s=>!s.appendix).length')
        ok(f.stem + ': clean', not bad and not tall and not er and 15 <= main <= 20 and 'CC0 1.0' in f.read_text(encoding='utf-8')[:200], str([bad, tall, er, main])); er.clear()
        if not f.stem.startswith('Music'):   # its figures say how to use them on the canvas
            H = [l for k, l in enumerate(f.read_text(encoding='utf-8').split('\n')) if '\\begin{js}' in l]
            blocks = f.read_text(encoding='utf-8').split('\\begin{js}')[1:]
            ok(f.stem + ': hints', all('hint=' in l for l, c in zip(H, blocks) if 'sliders=' in l or 'onPointer' in c.split('\\end{js}')[0]))
    # figures
    load('Linear'); jump(2); a = look(); pg.mouse.click(*at(1440, 330, 1680, 640)); W(200); ok('matrix entry', look() != a)
    load('Music'); jump(2); pg.mouse.click(*at(50, 600, 1680, 660)); pg.mouse.click(*at(500, 600, 1680, 660)); W(150); ok('two notes sound', pg.evaluate('live') == 2)
    pg.mouse.click(*at(50, 600, 1680, 660)); W(500); ok('one stops', pg.evaluate('live') == 1); W(6000)
    jump(6); pg.mouse.move(*at(600, 430, 1680, 600)); pg.mouse.down(); W(200); ok('held notes', pg.evaluate('live') == 2); pg.mouse.move(80, 20); pg.mouse.up(); W(600); ok('stop when released elsewhere', pg.evaluate('live') == 0)
    live = lambda: pg.evaluate('live'); W(300)
    for n, x, y, w, h, many in ((3, 500, 300, 1120, 700, 1), (4, 100, 320, 1680, 640, 1), (8, 500, 300, 1120, 720, 2), (9, 500, 300, 1120, 700, 2), (12, 1390, 350, 1680, 660, 3), (15, 300, 150, 940, 660, 3)):
        jump(n); a = look(); pg.mouse.click(*at(x, y, w, h)); W(250); b1, c1 = look(), live(); pg.mouse.click(*at(x, y, w, h)); W(600)
        ok(f'music, slide {n}: press to play, press again to stop, and the sign follows', b1 != a and c1 == many and look() == a and live() == 0, str([b1 != a, c1, look() == a, live()]))
    pg.mouse.click(*at(300, 150, 940, 660)); W(200); pg.mouse.click(*at(300, 500, 940, 660)); W(600); ok('the other tuning takes over', live() == 3); jump(14); W(900); ok('sound stops with its slide', live() == 0, str(live()))
    jump(3); a = look(); pg.mouse.click(*at(500, 300, 1120, 700)); W(6500); ok('the sign goes back when the sound ends', look() == a and live() == 0)
    load('First'); jump(4)
    for v in (50, 55, 60, 65, 90): pg.mouse.click(*at(50 + (v - 20) * 15.8, 300, 1680, 720))
    W(200); a = look(); pg.mouse.click(*at(50 + 70 * 15.8, 592, 1680, 720)); W(150); ok('data comes and goes', look() != a)
    jump(3); dig = lambda: pg.inner_text('[data-ref=playerRef] .lec-timer-digits'); a = dig(); pg.keyboard.press('ArrowRight'); W(2300); ok('stopwatch counts up', a == '0' and dig() == '2', a + dig()); pg.keyboard.press('ArrowRight'); W(300); ok('then moves on', pg.evaluate('TD.si') == 3)
    load('Spanish'); jump(12); a = look(); pg.mouse.click(*at(850, 560, 1680, 720)); W(200); ok('the cat moves', look() != a)
    load('Calculus'); jump(3); W(3000); a = look(); pg.mouse.click(*at(800, 300, 1680, 740)); W(200); ok('animation starts again', look() != a and pg.evaluate('TD.si') == 2)
    # a deck with pictures: out as a zip, in again, and still whole after a reload
    for stem in ('Art history - The Great Wave', 'History - The map and the pump'):
        files = [stem + '.txt'] + ['figures/' + q.name for q in (SAMPLES / 'figures').iterdir() if q.suffix != '.md']
        c = b.new_context(accept_downloads=True); q = c.new_page(); q.goto(EDITOR); q.wait_for_timeout(900)
        q.evaluate("""async([stem,files])=>{const m={};for(const [p,t] of files)m[p]={file:new File([Uint8Array.from(atob(t),c=>c.charCodeAt(0))],p.split('/').pop())};await TD.useFolder(m);await TD.open(stem)}""", [stem, [[x, base64.b64encode((SAMPLES / x).read_bytes()).decode()] for x in files]]); q.wait_for_timeout(900)
        with q.expect_download() as d: q.evaluate('TD.download(true)')
        d.value.save_as(OUT / 'zip' / (stem + '.zip')); c.close()
        c = b.new_context(); q = c.new_page(); q.goto((OUT / 'cp' / 'A' / 'TangentDeck.html').as_uri()); q.wait_for_timeout(900); q.evaluate('TD.toggleEditor()'); q.wait_for_timeout(700); q.evaluate('TD.dlg||TD.openFiles()'); q.wait_for_timeout(300)
        with q.expect_file_chooser() as ch: q.click('text=Open a deck file')
        ch.value.set_files(OUT / 'zip' / (stem + '.zip')); q.wait_for_timeout(1800); r = lambda: q.evaluate('[TD.lectureName,TD.missing().length]'); a = r(); q.reload(); q.wait_for_timeout(1800); ok(stem + ': zip, and after a reload', a == [stem, 0] and r() == [stem, 0], str([a, r()])); c.close()
    print(er); b.close()
