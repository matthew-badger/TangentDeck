# This Source Code Form is subject to the terms of the Mozilla Public License, v. 2.0. If a copy of the MPL was not
# distributed with this file, You can obtain one at https://mozilla.org/MPL/2.0/.
# TangentDeck. Copyright 2026 Matthew Badger. SPDX-License-Identifier: MPL-2.0
# One picture of a whole deck:  python3 tests/shots.py "Spanish" [slides, such as 3,5] [scale]
# Prints the problems the engine found, the steps of each slide, and the slides that were shrunk to fit. The picture is tests/out/shots.png.
from common import *
import io
from PIL import Image
from playwright.sync_api import sync_playwright
f = find(sys.argv[1]); only = [int(x) for x in sys.argv[2].split(',')] if len(sys.argv) > 2 and sys.argv[2] else None; S = float(sys.argv[3]) if len(sys.argv) > 3 else .5
with sync_playwright() as p:
    b = p.chromium.launch(**CHROME); pg = b.new_page(viewport={'width': 1600, 'height': 900}); W = pg.wait_for_timeout; er = []; pg.on('pageerror', lambda e: er.append(str(e)))
    pg.goto(EDITOR); W(900); pg.evaluate('(s)=>{TD.load(s,0)}', f.read_text(encoding='utf-8')); W(2500); print(pg.evaluate('TD.parsed.warnings'), pg.evaluate('TD.slides.map(s=>s.steps)')); im = []
    for i in range(pg.evaluate('TD.slides.length')):
        if only and i + 1 not in only: continue
        pg.evaluate('(i)=>{TD.player.jump(i);for(let k=0;k<TD.slides[i].steps;k++)TD.player.go(1)}', i); W(1500 if only else 900)
        t = pg.evaluate("document.querySelector('[data-ref=playerRef] [data-flow]')?.style.transform||''")
        if t: print('slide', i + 1, 'fit', t)
        im.append(Image.open(io.BytesIO(pg.screenshot())).convert('RGB').resize((int(1600 * S), int(900 * S))))
    w, h = im[0].size; c = 3 if len(im) > 4 else min(2, len(im)); o = Image.new('RGB', (c * (w + 8), -(-len(im) // c) * (h + 8)), '#666')
    for i, x in enumerate(im): o.paste(x, ((i % c) * (w + 8), (i // c) * (h + 8)))
    o.save('shots.png'); print(OUT / 'shots.png', er); b.close()
