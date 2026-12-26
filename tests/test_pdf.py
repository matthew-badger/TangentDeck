# This Source Code Form is subject to the terms of the Mozilla Public License, v. 2.0. If a copy of the MPL was not
# distributed with this file, You can obtain one at https://mozilla.org/MPL/2.0/.
# TangentDeck. Copyright 2026 Matthew Badger. SPDX-License-Identifier: MPL-2.0
# A tagged PDF of every sample, into tests/out/pdf: one page for each slide that is not marked pdf=off, and every formula has words
from common import *
from playwright.sync_api import sync_playwright
ok = lambda n, c, x='': print(('PASS ' if c else 'FAIL ') + n, x if not c else '')
(OUT / 'pdf').mkdir(exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch(**CHROME); pg = b.new_page(viewport={'width': 1600, 'height': 900}); W = pg.wait_for_timeout; er = []; pg.on('pageerror', lambda e: er.append(str(e)))
    pg.add_init_script(MET + ';window.print=()=>{window.printed=1}'); pg.goto(EDITOR); W(900); pg.keyboard.press('e'); W(300)
    for f in sorted(SAMPLES.glob('*.txt')):
        pg.evaluate('(s)=>{TD.load(s,0)}', f.read_text(encoding='utf-8')); W(500); n = pg.evaluate("TD.slides.filter(s=>!(s.opts&&s.opts.pdf==='off')).length")
        pg.click('[data-onclick=openPdf]'); W(300); pg.click('[data-act=ok]'); pg.wait_for_function('window.printed', timeout=60000); pg.evaluate('window.printed=0')
        q = pg.evaluate("[...document.querySelectorAll('.lec-page .katex[role=img]')].filter(k=>!k.getAttribute('aria-label')).length"); m = pg.evaluate("document.querySelectorAll('.lec-page').length")
        pg.pdf(path='pdf/' + f.stem + '.pdf', prefer_css_page_size=True, print_background=True, tagged=True, outline=True); pg.evaluate("dispatchEvent(new Event('afterprint'))"); W(300)
        raw = open('pdf/' + f.stem + '.pdf', 'rb').read(); ok(f.stem, m == n and q == 0 and b'/StructTreeRoot' in raw and raw.count(b'/Type /Page\n') in (0, n), str([m, n, q, raw.count(b'/Type /Page\n')]))
    print(er); b.close()
