# This Source Code Form is subject to the terms of the Mozilla Public License, v. 2.0. If a copy of the MPL was not
# distributed with this file, You can obtain one at https://mozilla.org/MPL/2.0/.
# TangentDeck. Copyright 2026 Matthew Badger. SPDX-License-Identifier: MPL-2.0
from common import *
from playwright.sync_api import sync_playwright
ok=lambda n,c,x='':print(('PASS ' if c else 'FAIL ')+n,x if not c else '')
with sync_playwright() as p:
    b=p.chromium.launch(**CHROME);c=b.new_context();pg=c.new_page();W=pg.wait_for_timeout;er=[];pg.on('pageerror',lambda e:er.append(str(e)));A=(OUT/'cp'/'A'/'TangentDeck.html').as_uri();B=(OUT/'cp'/'B'/'TangentDeck.html').as_uri();L=lambda:pg.evaluate('TD.live()')
    go=lambda u:(pg.goto(u),W(900))
    go(A);pg.keyboard.press('e');W(400);pg.fill('[data-ref=taRef]','\\slide{From folder A}\nx');W(1200)
    go(B);ok('B does not see A',"From folder A" not in L());pg.keyboard.press('e');W(400);pg.fill('[data-ref=taRef]','\\slide{From folder B}\nx');W(1200)
    go(A);ok('A keeps its own','From folder A' in L());go(B);ok('B keeps its own','From folder B' in L())
    # folder with mixed files, through the picker used by Firefox
    d=mixed_folder()
    pg.add_init_script("window.showDirectoryPicker=undefined");go(A);pg.keyboard.press('e');W(400)
    with pg.expect_file_chooser() as fc: pg.evaluate('TD.openFolder()')
    fc.value.set_files(d);W(1500);n=pg.evaluate("[...TD.pickRef.current.options].map(o=>o.value)");print('  listed',n);ok('decks only',all(x in n for x in['talk','old']) and 'Lec' not in n and 'lec' not in n and 'notes' not in n and 'paper' not in n)
    out={}
    for k in ['talk','old']:
        pg.evaluate("(k)=>TD.open(k)",k);W(400)
        with pg.expect_download() as dl: pg.evaluate('TD.download()')
        out[k]=(dl.value.suggested_filename,open(dl.value.path(),encoding='utf-8').read()[:30])
    print('  ',out);ok('saved as text',[out[k][0] for k in out]==['talk.txt','old.txt'])
    print(er);b.close()
