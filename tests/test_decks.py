# This Source Code Form is subject to the terms of the Mozilla Public License, v. 2.0. If a copy of the MPL was not
# distributed with this file, You can obtain one at https://mozilla.org/MPL/2.0/.
# TangentDeck. Copyright 2026 Matthew Badger. SPDX-License-Identifier: MPL-2.0
# The list of decks: what is in it, where each one lives, and taking one out
from common import *
from playwright.sync_api import sync_playwright
ok = lambda n, c, x='': print(('PASS ' if c else 'FAIL ') + n, x if not c else '')
FS = "window.showDirectoryPicker=async()=>(await navigator.storage.getDirectory()).getDirectoryHandle('Calculus',{create:true});"
with sync_playwright() as p:
    b = p.chromium.launch(**CHROME); c = b.new_context(viewport={'width': 1600, 'height': 900}); pg = c.new_page(); W = pg.wait_for_timeout; er = []; pg.on('pageerror', lambda e: er.append(str(e)))
    import http.server, threading, functools
    h = http.server.ThreadingHTTPServer(('127.0.0.1', 8124), functools.partial(type('H', (http.server.SimpleHTTPRequestHandler,), {'log_message': lambda *a: None}), directory=str(DEMO))); threading.Thread(target=h.serve_forever, daemon=True).start()
    pg.add_init_script(FS); pg.add_init_script("localStorage.setItem('td-met','1')"); pg.goto('http://127.0.0.1:8124/editor.html'); W(900)
    pg.evaluate("""async()=>{const d=await showDirectoryPicker();const w=async(n,t)=>{const h=await d.getFileHandle(n,{create:true}),s=await h.createWritable();await s.write(t);await s.close()};
      await w('week-1.txt','\\\\slide{Week one}\\nx\\n');await w('week-2.txt','\\\\slide{Week two}\\nx\\n')}""")
    names = lambda: pg.evaluate("[...TD.pickRef.current.options].map(o=>o.value)"); live = lambda: pg.evaluate('TD.live()'); disk = lambda n: pg.evaluate("async(n)=>(await (await (await showDirectoryPicker()).getFileHandle(n)).getFile()).text()", n)
    kept = lambda t: pg.evaluate("(t)=>Object.keys(localStorage).filter(k=>localStorage[k].includes(t)).length", t)
    write = lambda t: (pg.fill('[data-ref=taRef]', t), W(700))
    def new(n): pg.click('[data-onclick=newLecture]'); W(200); pg.keyboard.press('ControlOrMeta+a'); pg.keyboard.type(n); pg.keyboard.press('Enter'); W(500)
    def files(): pg.keyboard.press('Escape') if pg.evaluate('!!TD.dlg') else None; W(150); pg.click('[data-ref=filesRef]'); W(400)
    row = lambda n: pg.locator('.td-decks li').filter(has=pg.locator('b', has_text=n))
    say = lambda: pg.inner_text('.td-decks')
    pg.keyboard.press('e'); W(500); pg.evaluate("TD.open('New lecture')"); W(400); write('\\slide{First hour}\nx')
    new('Second'); write('\\slide{Second hour}\nx'); new('Third'); write('\\slide{Third hour}\nx')
    pg.evaluate('TD.openFolder()'); W(1000); n = names(); ok('a first draft stays in the list when a folder opens', {'New lecture', 'Second', 'Third', 'week-1', 'week-2'} <= set(n), str(n))
    files(); t = say(); pg.screenshot(path='d1.png')
    ok('each deck says where it lives', 'Calculus/week-1.txt' in row('week-1').inner_text() and 'Only in this browser' in row('Second').inner_text(), t)
    ok('files on the disk have no Remove', row('week-1').locator('[data-gone]').count() == 0 and row('Second').locator('[data-gone]').count() == 1)
    row('Second').locator('[data-gone]').click(); W(300); ok('Remove takes a draft out of the list', 'Second' not in names(), str(names())); ok('and out of the browser', kept('Second hour') == 0, str(kept('Second hour')))
    row('Second').locator('[data-back]').click(); W(500); ok('until the panel closes it can be put back', 'Second' in names() and live().startswith('\\slide{Second hour}'), live()[:40])
    row('Second').locator('[data-gone]').click(); W(400); ok('the open deck can be removed', pg.evaluate('TD.lectureName') != 'Second' and 'Second' not in names()); pg.keyboard.press('Escape'); W(300); pg.reload(); W(1300); pg.keyboard.press('e'); W(500)
    ok('and is gone after a reload', 'Second' not in names() and kept('Second hour') == 0, str(names()))
    # a click on a row opens the deck
    files(); row('week-2').locator('[data-open]').click(); W(600); ok('a row opens its deck', pg.evaluate('TD.lectureName') == 'week-2' and not pg.evaluate('!!TD.dlg'))
    # a copy, from the Files panel
    files(); pg.click('[data-do=copy]'); W(300); pg.keyboard.press('Enter'); W(900); ok('a copy becomes a file too', 'Week two' in disk('week-2 copy.txt'), str(names()))
    # closing a folder: files stay as they are, their copies here go, changes that are not in a file stay
    pg.evaluate("TD.open('week-1')"); W(500); pg.evaluate("TD.put('td-src:week-2','\\\\slide{Week two}\\nnot yet in the file')"); files(); pg.click('[data-do=shut]'); W(700); n = names()
    ok('closing the folder takes its decks out of the list', 'week-1' not in n and 'Third' in n and kept('Week one') == 0, str(n)); ok('but not work that is in no file', 'week-2' in n and kept('not yet in the file') > 0, str(n)); ok('and leaves the files alone', disk('week-1.txt') == '\\slide{Week one}\nx\n' and disk('week-2.txt') == '\\slide{Week two}\nx\n')
    pg.reload(); W(1300); pg.keyboard.press('e'); W(500); ok('the folder is not asked for again', pg.evaluate('TD.home().kind') == 'browser', pg.evaluate('TD.home().label'))
    # everything
    files(); pg.click('[data-do=clear]'); W(500); n = names(); ok('all drafts at once', not {'Third', 'week-2'} & set(n) and kept('hour') == 0, str(n)); ok('the panel names the deck that is open now', pg.inner_text('.td-now b') == pg.evaluate('TD.lectureName'), pg.inner_text('.td-now b')); pg.screenshot(path='d2.png'); pg.keyboard.press('Escape'); W(300)
    ok('there is still a deck to write in', bool(live()) and bool(pg.evaluate('TD.slides.length')))
    # a warning can be read
    write('\\title{T}\n\\slide{A}\nHello\\footnote{See Rudin} there'); r = pg.evaluate("(()=>{const e=document.querySelector('[data-text=statusLabel]');return [e.scrollWidth<=e.clientWidth+1,e.getBoundingClientRect().top>innerHeight*.9,getComputedStyle(e).color]})()"); ok('a warning is shown whole, at the foot of the editor', r[0] and r[1], str(r)); pg.screenshot(path='d3.png')
    write('\\title{T}\n\\slide{A}\nHello'); W(300); ok('in a color that a clean deck does not have', pg.evaluate("getComputedStyle(document.querySelector('[data-text=statusLabel]')).color") != r[2])
    # a long name is cut short; it never pushes a button onto a second line
    pg.evaluate("TD.closeDialog&&TD.closeDialog()"); pg.evaluate("TD.state.editor||TD.toggleEditor()"); W(600)
    tops = lambda: pg.evaluate("(()=>{const r=document.querySelector('[data-ref=pickRef]').parentNode,y=[...r.children].filter(e=>e.offsetHeight).map(e=>{const b=e.getBoundingClientRect();return [Math.round(b.top+b.height/2),b.right]});return [Math.max(...y.map(v=>v[0]))-Math.min(...y.map(v=>v[0])),Math.max(...y.map(v=>v[1]))<=innerWidth]})()")
    pg.click('[data-onclick=newLecture]'); W(200); pg.fill('[data-ref=nameRef]', 'Functional analysis 12 - The Hahn-Banach theorem and its many geometric consequences'); a = tops(); pg.click('[data-onclick=commitName]'); W(700); b1 = tops(); pg.click('[data-onclick=newLecture]'); W(300); c1 = tops(); pg.screenshot(path='longname.png'); pg.click('[data-onclick=cancelName]'); W(200); pg.evaluate("TD.setState({naming:'copy'})"); W(300); d1 = tops(); pg.click('[data-onclick=cancelName]'); W(200)
    ok('one row of buttons with a long name', all(t[0] <= 2 and t[1] for t in (a, b1, c1, d1)), str([a, b1, c1, d1]))
    # a deck that lives in this browser can be renamed from the menu of decks; its text and its earlier versions go along
    pg.evaluate("TD.setState({naming:null})"); W(200); write('\\slide{Renamed}\nabc'); old = pg.evaluate('TD.lectureName'); pg.evaluate("idb.keep(TD.deckKey(), 'before', '')"); W(300)
    other = [n for n in names() if n not in (old, '\x01')]; pick = lambda: (pg.select_option('[data-ref=pickRef]', '\x01'), W(300))
    pick(); ok('Rename starts with the name it has', pg.input_value('[data-ref=nameRef]') == old and pg.inner_text('[data-onclick=commitName]') == 'Rename'); pg.fill('[data-ref=nameRef]', 'Week 9'); pg.keyboard.press('Enter'); W(700)
    n = names(); ok('the new name takes the place of the old', 'Week 9' in n and old not in n and pg.evaluate('TD.lectureName') == 'Week 9' and pg.input_value('[data-ref=pickRef]') == 'Week 9', str(n))
    ok('its text and versions go along', live() == '\\slide{Renamed}\nabc' and pg.evaluate("idb.versions(TD.deckKey()).then(v=>v.map(x=>x.text))") == ['before'] and pg.evaluate("(n)=>TD.stored('td-src:'+n)", old) is None)
    if not other: pg.click('[data-onclick=newLecture]'); W(200); pg.fill('[data-ref=nameRef]', 'Other'); pg.keyboard.press('Enter'); W(500); pg.evaluate("TD.open('Week 9')"); W(500); other = ['Other']
    pick(); pg.fill('[data-ref=nameRef]', other[0]); pg.keyboard.press('Enter'); W(400); ok('no two decks share a name', pg.evaluate('TD.lectureName') == 'Week 9' and 'already in use' in pg.inner_text('[data-text=statusLabel]')); pg.click('[data-onclick=cancelName]'); W(200)
    pg.reload(); W(1300); pg.evaluate("TD.state.editor||TD.toggleEditor()"); W(600); ok('the new name is there after a reload', 'Week 9' in names() and pg.evaluate('TD.lectureName') == 'Week 9' and live() == '\\slide{Renamed}\nabc')
    pg.evaluate("TD.closeDialog&&TD.closeDialog();TD.paths['Week 9']='week-9.txt'"); pick(); ok('a deck in a file says how to rename it', not pg.evaluate('TD.state.naming') and 'name of its file' in pg.inner_text('[data-text=statusLabel]')); pg.evaluate("delete TD.paths['Week 9']")
    # the deck of a first visit too, and an empty one is there again when it is asked for
    c2 = b.new_context(viewport={'width': 1600, 'height': 900}); g = c2.new_page(); g.on('pageerror', lambda e: er.append(str(e))); g.goto(pg.url); W(1200); only = "delete TD_DECKS['Linked images'];"; g.evaluate(only + "TD.put('td-met','1');TD.openNext();TD.toggleEditor()"); W(600); first = g.evaluate('TD.live()')
    g.fill('[data-ref=taRef]', '\\slide{Mine}\nabc'); W(700); g.click('[data-ref=filesRef]'); W(400); g.click('[data-do=name]'); W(300); g.fill('[data-ref=nameRef]', 'My talk'); g.keyboard.press('Enter'); W(600)
    opts = lambda: g.evaluate("[...TD.pickRef.current.querySelectorAll('option')].map(o=>o.textContent)"); r = opts(); g.reload(); W(1300)
    ok('the first deck can be renamed', r == ['My talk', 'Rename this deck\u2026'] and g.evaluate("[TD.lectureName,TD.live()||TD.state.source]") == ['My talk', '\\slide{Mine}\nabc'], str(r))
    g.evaluate(only + "TD.gone=[];TD.removeDecks(['My talk'])"); W(600); ok('and the empty deck is still whole', g.evaluate("[TD.lectureName,TD.state.source]") == ['New lecture', first]); c2.close()
    ok('no errors', not er, str(er)); b.close()
