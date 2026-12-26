# This Source Code Form is subject to the terms of the Mozilla Public License, v. 2.0. If a copy of the MPL was not
# distributed with this file, You can obtain one at https://mozilla.org/MPL/2.0/.
# TangentDeck. Copyright 2026 Matthew Badger. SPDX-License-Identifier: MPL-2.0
from common import *
from playwright.sync_api import sync_playwright
ok=lambda n,c,x='':print(('PASS ' if c else 'FAIL ')+n,x if not c else '')
with sync_playwright() as p:
    b=p.chromium.launch(**CHROME);pg=b.new_page(viewport={'width':1600,'height':900});er=[];pg.on('pageerror',lambda e:er.append(str(e)));W=pg.wait_for_timeout;live=lambda:pg.evaluate('TD.live()');G=lambda:[l for l in live().split('\n') if 'includeg' in l]
    pg.add_init_script("localStorage.setItem('td@'+location.pathname.replace(/[^/]*$/,'')+':met','1')");pg.goto(EDITOR);W(900)
    pg.keyboard.press('End');pg.keyboard.press('ArrowLeft');W(300);ok('on slide 4',pg.evaluate('TD.si')==3)
    r=pg.query_selector('[data-ref=playerRef] [data-graphic="2"]').bounding_box();pg.mouse.dblclick(r['x']+80,r['y']+40);W(900);pg.screenshot(path='c0.png')
    ok('double-click opens that image',pg.query_selector('.td-img') is not None and 'first three' in pg.input_value('#im-alt'))
    tabs=[t.inner_text() for t in pg.query_selector_all('#im-tabs button')];print('  tabs',tabs)
    s=pg.query_selector('.td-sel').bounding_box();pg.mouse.move(s['x']+40,s['y']+40);pg.mouse.down();pg.mouse.move(s['x']+10,s['y']+60,steps=5);pg.mouse.up();W(300)
    r=pg.query_selector('.td-edit [data-graphic="3"]').bounding_box();pg.mouse.click(r['x']+60,r['y']+60);W(400);ok('click the other image in the preview','same three' in pg.input_value('#im-alt'),pg.input_value('#im-alt'))
    pg.fill('#im-w','500');W(300);pg.click('#im-tabs [data-tab=new]');W(300);ok('new image tab',pg.input_value('#im-file')=='')
    pg.click('.td-pic >> nth=0');W(500);pg.click('#im-tabs button >> nth=0');W(200);ok('new needs a description','Describe' in pg.inner_text('.td-msg'));pg.fill('#im-alt','A cloud');W(100);pg.screenshot(path='c1.png')
    pg.click('#im-tabs button >> nth=0');W(300);ok('switch commits','first three' in pg.input_value('#im-alt'));pg.click('[data-act=ok]');W(900)
    print('  ',*G(),sep='\n   ');ok('drawer closes again',not pg.evaluate('TD.state.editor'));ok('three on the slide',len(pg.query_selector_all('[data-ref=playerRef] [data-graphic]'))==3)
    pg.keyboard.press('e');W(500)
    pg.evaluate("TD.navTo(1)");W(200);pg.click('[data-onclick=openImage]');W(500);s=pg.query_selector('.td-sel').bounding_box();pg.mouse.move(s['x']+40,s['y']+40);pg.mouse.down();pg.mouse.move(s['x']+100,s['y']+70,steps=6);pg.mouse.up();W(300);ok('dragging lifts an image out of the text',pg.get_attribute('[data-pos=free]','aria-pressed')=='true');pg.click('[data-act=close]');W(300);ok('cancel changes nothing','at=' not in G()[0])
    pg.click('[data-onclick=openImage]');W(400);pg.click('[data-remove]');W(300);pg.click('[data-act=ok]');W(600);ok('remove',len(G())==4,str(len(G())))
    pg.keyboard.press(UNDO);W(600);ok('undo brings it back',len(G())==5)
    # insert
    pg.keyboard.press('ControlOrMeta+k');W(400);pg.screenshot(path='c2.png');pg.keyboard.type('column');W(300);pg.screenshot(path='c3.png');n=len(pg.query_selector_all('.td-it'));print('  matches',n);pg.keyboard.press('Enter');W(500);ok('Ctrl+K inserts','\\begin{columns}[1 1]' in live())
    pg.keyboard.press(UNDO);W(400)
    allk=pg.evaluate("(()=>{const s=TD.snippets();const m=INSERT.flatMap(g=>g[1].map(i=>i[0]));return [Object.keys(s).filter(k=>!m.includes(k)),m.filter(k=>k!='image'&&!s[k]),INSERT.map(g=>[g[0],g[1].length])]})()");print('  not in menu / no snippet / groups',allk)
    bad=pg.evaluate("INSERT.flatMap(g=>g[1]).filter(i=>i[3]).map(i=>[i[0],Lecture.parse('\\\\slide{x}\\n'+i[3]).warnings]).filter(x=>x[1].length)");print('  sample warnings',bad)
    pg.click('[data-onclick=openInsert]');W(200)
    for g in ['Boxes','Figures','Lists & math']: pg.click(f'[data-g="{g}"]');W(120)
    pg.screenshot(path='c4.png');pg.keyboard.press('Escape')
    # themes
    pg.click('[data-onclick=openThemes]');W(1200);pg.screenshot(path='c5.png');pg.click('[data-t=chalkboard]');W(600);ok('theme applied','\\theme{chalkboard}' in live() and pg.evaluate('TD.meta.themeColors.background')=='#1F2E29');pg.keyboard.press('Escape');pg.keyboard.press('Escape');W(600);pg.screenshot(path='c6.png')
    pg.keyboard.press('e');W(400);pg.click('[data-onclick=openThemes]');W(300);pg.click('text=Edit colors…');W(500);ok('color editor',pg.query_selector('.td-hex') is not None);pg.screenshot(path='c7.png');pg.fill('.td-name','mine');pg.dispatch_event('.td-name','change');pg.fill('.td-cell[data-role=title] .td-hex','#FFEECC');W(200);pg.click('[data-act=insert]');W(500);ok('custom from chalkboard','base = chalkboard' in live(),live()[:400])
    pg.click('[data-onclick=newLecture]');W(150);pg.keyboard.type('Fresh');pg.keyboard.press('Enter');W(500);l=live();ok('new deck keeps author and look','Matthew Badger' in l and '\\theme{mine}' in l and 'base = chalkboard' in l,l[:500]);print('  problems',pg.evaluate('TD.parsed.warnings'))
    print(er);b.close()
