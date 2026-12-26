/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/.
 *
 * TangentDeck. Copyright 2026 Matthew Badger
 * SPDX-License-Identifier: MPL-2.0 */
// Where decks live. Each deck has one home, and the button at the top of the source panel always names it:
//   a folder on this computer (Chrome and Edge): the file is saved a few seconds after typing stops
//   a file that was opened, or nothing yet: a draft in this browser, kept by downloading it
// Before a file is changed, what was in it goes to "earlier versions", which are kept in this browser.
const PAUSE = 4000, LONGEST = 30000, KEEP = 30, APART = 10 * 60 * 1000;
const eol = (s) => s.replace(/^\ufeff/, '').replace(/\r\n?/g, '\n');
const clockTime = (t) => { const d = new Date(t), now = new Date(), hm = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); return d.toDateString() === now.toDateString() ? 'today at ' + hm : d.toLocaleDateString([], { month: 'short', day: 'numeric' }) + ' at ' + hm; };

// The browser's own database: the folder to come back to, and earlier versions
const idb = {
  open() {
    return this.db = this.db || new Promise((ok, no) => {
      const r = indexedDB.open('tangentdeck', 1);
      r.onupgradeneeded = () => { r.result.createObjectStore('kv'); r.result.createObjectStore('versions', { keyPath: 'id', autoIncrement: true }).createIndex('deck', 'deck'); };
      r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
    });
  },
  async run(table, mode, f) { const db = await this.open(); return new Promise((ok, no) => { const t = db.transaction(table, mode), q = f(t.objectStore(table)); t.oncomplete = () => ok(q && q.result); t.onerror = t.onabort = () => no(t.error); }); },
  get(k) { return this.run('kv', 'readonly', (s) => s.get(k)).catch(() => undefined); },
  set(k, v) { return this.run('kv', 'readwrite', (s) => s.put(v, k)).catch(() => {}); },
  versions(deck) { return this.run('versions', 'readonly', (s) => s.index('deck').getAll(deck)).catch(() => []); },
  async rename(deck, now) { const all = await this.versions(deck); if (all.length) await this.run('versions', 'readwrite', (s) => { all.forEach((v) => { v.deck = now; s.put(v); }); }).catch(() => {}); },
  async forget(deck) { const all = await this.versions(deck); if (all.length) await this.run('versions', 'readwrite', (s) => { all.forEach((v) => s.delete(v.id)); }).catch(() => {}); },
  async keep(deck, text, why) {
    const all = await this.versions(deck), last = all[all.length - 1];
    if (!text || last && last.text === text) return;
    await this.run('versions', 'readwrite', (s) => { all.slice(0, Math.max(0, all.length + 1 - KEEP)).forEach((v) => s.delete(v.id)); s.add({ deck: deck, time: Date.now(), text: text, why: why || '' }); }).catch(() => {});
  }
};

// A plain .zip: written without compression, read with or without
const zip = {
  crc(b) { let t = zip.t; if (!t) { t = zip.t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ c >>> 1 : c >>> 1; t[n] = c; } } let c = -1; for (let i = 0; i < b.length; i++) c = t[(c ^ b[i]) & 255] ^ c >>> 8; return (c ^ -1) >>> 0; },
  write(files) { // [[path, Uint8Array], ...]
    const parts = [], dir = [], enc = new TextEncoder(); let at = 0; const d = new Date(), time = d.getHours() << 11 | d.getMinutes() << 5 | d.getSeconds() >> 1, date = d.getFullYear() - 1980 << 9 | d.getMonth() + 1 << 5 | d.getDate();
    files.forEach(([path, data]) => {
      const n = enc.encode(path), c = zip.crc(data), head = (sig, extra) => { const v = new DataView(new ArrayBuffer(extra ? 46 : 30)); let o = 0; const w2 = (x) => { v.setUint16(o, x, true); o += 2; }, w4 = (x) => { v.setUint32(o, x, true); o += 4; };
        w4(sig); if (extra) w2(20); w2(20); w2(0x800); w2(0); w2(time); w2(date); w4(c); w4(data.length); w4(data.length); w2(n.length); w2(0); if (extra) { w2(0); w2(0); w2(0); w4(0); w4(at); } return new Uint8Array(v.buffer); };
      dir.push(head(0x02014b50, true), n); parts.push(head(0x04034b50), n, data); at += 30 + n.length + data.length;
    });
    const size = dir.reduce((a, b) => a + b.length, 0), e = new DataView(new ArrayBuffer(22)); e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, size, true); e.setUint32(16, at, true);
    return new Blob(parts.concat(dir, new Uint8Array(e.buffer)), { type: 'application/zip' });
  },
  async read(file) { // -> { path: File }
    const b = new Uint8Array(await file.arrayBuffer()), v = new DataView(b.buffer), dec = new TextDecoder(), out = {}; let e = b.length - 22;
    while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) throw new Error('this is not a zip file');
    let p = v.getUint32(e + 16, true);
    for (let n = v.getUint16(e + 10, true); n--;) {
      const how = v.getUint16(p + 10, true), size = v.getUint32(p + 20, true), nl = v.getUint16(p + 28, true), at = v.getUint32(p + 42, true), name = dec.decode(b.subarray(p + 46, p + 46 + nl));
      p += 46 + nl + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
      if (/\/$/.test(name) || /(^|\/)(__MACOSX|\.)/.test(name)) continue;
      const from = at + 30 + v.getUint16(at + 26, true) + v.getUint16(at + 28, true); let data = b.subarray(from, from + size);
      if (how === 8) data = new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()); else if (how) throw new Error(name + ' is packed in a way this browser cannot read');
      out[name] = new File([data], name.split('/').pop(), { type: /\.svg$/i.test(name) ? 'image/svg+xml' : '' });
    }
    // a zip of one folder: drop the folder's name
    const names = Object.keys(out), top = names.length && names[0].indexOf('/') > 0 ? names[0].split('/')[0] + '/' : '';
    if (top && !IMAGE.test(names[0].replace(top, '')) | names.some((x) => DECK.test(x) && x.indexOf(top) === 0) && names.every((x) => x.indexOf(top) === 0)) { const r = {}; names.forEach((x) => { r[x.slice(top.length)] = out[x]; }); return r; }
    return out;
  }
};

const E0 = { load: Editor.prototype.load, commitName: Editor.prototype.commitName, lectureNames: Editor.prototype.lectureNames, toggleEditor: Editor.prototype.toggleEditor, saveCurrent: Editor.prototype.saveCurrent, watchFolder: Editor.prototype.watchFolder };
Object.assign(Editor.prototype, {
  /* ---------- the home of the open deck ---------- */
  home() {
    const n = this.lectureName, p = this.paths[n], text = this.live(), where = (x) => (this.folderName ? this.folderName + '/' : '') + x;
    if (this.waiting) return { kind: 'waiting', label: 'Reconnect ' + this.waiting.name, warn: true, say: 'Your folder \u201c' + this.waiting.name + '\u201d is not connected yet. Browsers ask again each time a page is opened. Until then, changes are kept in this browser.' };
    if (this.folder && p) {
      if (this.clash && this.clash.name === n) return { kind: 'clash', label: 'Changed in two places', warn: true, say: where(p) + ' was changed outside this editor while you were changing it here. Nothing has been overwritten.' };
      if (this.trouble) return { kind: 'folder', label: 'Not saved', warn: true, say: 'The browser could not write ' + where(p) + ': ' + this.trouble + '. Your changes are safe in this browser.' };
      if (!/\.txt$/i.test(p)) return { kind: 'old', label: 'Read from ' + p.split('/').pop(), warn: text !== this.files[n], say: 'This deck was read from ' + where(p) + ', which is not a .txt file. That file is never changed. Save it as a text file to keep working on it here.' };
      return { kind: 'folder', label: (text === this.files[n] ? 'Saved in ' : 'Saving to ') + where(p), say: 'This deck is the file ' + where(p) + ' on your computer. It is saved a few seconds after you stop typing.' };
    }
    const down = this.stored('td-down:' + n);
    if (this.box) return { kind: 'box', label: down === text || text === this.files[n] ? 'Opened from ' + this.box : 'Changed since last download', warn: text !== this.files[n] && down !== text, say: 'This deck was opened from ' + this.box + '. This browser cannot save back into it' + (window.showDirectoryPicker ? '' : ', since only Chrome and Edge can save into folders') + '. Changes are kept in this browser until you download the deck.' };
    if (down !== null && down !== '') return { kind: 'browser', label: down === text ? 'Downloaded' : 'Changed since last download', warn: down !== text, say: 'You downloaded a copy of this deck' + (down === text ? ', and it is up to date.' : ', and have changed it since. The changes are only in this browser.') };
    return { kind: 'browser', label: 'Only in this browser', warn: true, say: 'This deck is a draft in this browser' + (this.folder ? ', not in the folder ' + this.folderName : '') + '. It is lost if you clear your browsing data.' + (this.folder ? ' Save it into the folder, and from then on it saves itself.' : '') };
  },
  stored(k) { try { return store.getItem(k); } catch (e) { return null; } },
  put(k, v) { try { store.setItem(k, v); return true; } catch (e) { return false; } },
  deckKey(n) { return store.id + '|' + (n || this.lectureName); },
  lectureNames() { // decks of a folder that is waiting to be reconnected are listed too
    const list = E0.lectureNames.call(this), all = list.concat(this.knownNames().filter((n) => list.indexOf(n) < 0 && this.stored('td-src:' + n)));
    return all.length > 1 ? all.filter((n) => n === this.lectureName || !this.isBlank(n)) : all;   // the empty deck of a first visit is not worth a line
  },
  knownNames() { if (this.folder || this.box) return []; try { return JSON.parse(this.stored('td-known') || '[]'); } catch (e) { return []; } },
  isBlank(n) { const S = window.Lecture.starter, src = this.stored('td-src:' + n); return n === 'New lecture' && this.files[n] === S && (!src || src === S) && this.drafts().indexOf(n) < 0; },

  /* ---------- the list of decks ---------- */
  setDrafts(list) { this.put('td-drafts', JSON.stringify(list)); },
  // The deck of a first visit has no name of its own. Once something is written in it, it is a draft like any other.
  saveCurrent() {
    E0.saveCurrent.call(this);
    const n = this.lectureName; if (n !== 'New lecture' || this.paths[n] || this.drafts().indexOf(n) >= 0) return;
    if (this.live() !== window.Lecture.starter) this.setDrafts(this.drafts().concat([n]));
  },
  // Where each deck in the list lives: in a file, or only in this browser
  deckRows() {
    const drafts = this.drafts(), known = this.knownNames(), listed = this.lectureNames(), D = window.TD_DECKS || {};
    const rows = listed.map((n) => {
      const p = this.paths[n], src = n === this.lectureName ? this.live() : this.stored('td-src:' + n), down = this.stored('td-down:' + n);
      if (p) return { n: n, at: 'files', say: (this.folder ? this.folderName + '/' : '') + p };
      if (this.waiting && drafts.indexOf(n) < 0 && known.indexOf(n) >= 0) return { n: n, at: 'files', say: 'in ' + this.waiting.name + ', which is not connected' };
      if (drafts.indexOf(n) < 0 && n !== 'New lecture' && D[n]) return { n: n, at: 'page', say: 'Comes with this page' };
      return { n: n, at: 'browser', blank: this.isBlank(n) && this.live() === window.Lecture.starter, say: !down ? 'Only in this browser' : down === src ? 'Downloaded' : 'Changed since last download' };
    });
    // copies left behind by folders that were open before; those with changes that are in no file are worth a line
    const rest = store.names('td-src:').filter((n) => n && n !== 'default' && listed.indexOf(n) < 0 && !this.isBlank(n)), gone = (this.gone || []).map((g) => g.n);
    const lost = rest.filter((n) => gone.indexOf(n) < 0 && this.unfiled(n));
    lost.forEach((n) => rows.push({ n: n, at: 'browser', lost: true, say: 'From an earlier folder, with changes that are in no file' }));
    return { rows: rows, copies: rest.filter((n) => lost.indexOf(n) < 0 && gone.indexOf(n) < 0) };
  },
  // work that would be lost with this browser's copy
  unfiled(n) { const s = this.stored('td-src:' + n); return !!s && s !== this.stored('td-file:' + n) && s !== this.stored('td-down:' + n) && s !== window.Lecture.starter; },
  // Take a deck out of the list and out of this browser. Files on the computer are never touched.
  forget(n) {
    ['td-src:', 'td-file:', 'td-down:'].forEach((k) => store.removeItem(k + n));
    this.setDrafts(this.drafts().filter((x) => x !== n)); this.put('td-known', JSON.stringify(this.knownNames().filter((x) => x !== n)));
    if (!this.paths[n] && !(window.TD_DECKS || {})[n]) delete this.files[n];
  },
  async removeDecks(names) {
    if (this.pending) this.refresh(); this.saveCurrent();
    names.forEach((n) => { this.gone.push({ n: n, src: this.stored('td-src:' + n) || '', file: this.stored('td-file:' + n), down: this.stored('td-down:' + n) }); this.forget(n); });
    if (names.indexOf(this.lectureName) >= 0) await this.openNext(); else this.setState({});
  },
  async putBack(g) {
    this.gone = this.gone.filter((x) => x !== g);
    if (this.lectureName === g.n) this.lectureName = '';
    this.put('td-src:' + g.n, g.src); if (g.file !== null) this.put('td-file:' + g.n, g.file); if (g.down !== null) this.put('td-down:' + g.n, g.down);
    this.setDrafts(this.drafts().filter((x) => x !== g.n).concat([g.n])); await this.open(g.n);
  },
  // open whatever is left, or an empty deck
  openNext() {
    clearTimeout(this.timer); clearTimeout(this.saver); this.timer = 0; this.pending = false; this.lectureName = '';
    let l = this.lectureNames(); if (!l.length) { this.files['New lecture'] = window.Lecture.starter; l = ['New lecture']; }
    return this.open(l[0]);
  },
  // Let go of the open folder or file. What is in no file yet stays here as a draft.
  async closeFolder() {
    if (this.pending) this.refresh(); await this.saveFile(); this.saveCurrent();
    const was = this.waiting ? this.waiting.name : this.folder ? this.folderName : this.box, names = this.waiting ? this.knownNames() : Object.keys(this.paths), drafts = this.drafts(), stay = names.filter((n) => drafts.indexOf(n) < 0 && this.unfiled(n)), cur = this.lectureName;
    this.lectureName = ''; clearTimeout(this.timer); clearTimeout(this.saver); this.timer = 0; this.since = 0; this.clash = null; this.trouble = '';
    names.forEach((n) => { if (drafts.indexOf(n) < 0 && stay.indexOf(n) < 0) this.forget(n); });
    this.setAssets({}); this.assets = null; this.folder = this.waiting = this.box = null; this.folderName = ''; this.files = {}; this.paths = {};
    this.put('td-known', '[]'); this.setDrafts(this.drafts().concat(stay)); await idb.set('folder:' + store.id, null); await idb.set('box:' + store.id, null);
    if (this.lectureNames().indexOf(cur) >= 0) await this.open(cur); else await this.openNext();
    this.setState({}, () => this.say('closed ' + was + '. Its files are as they were' + (stay.length ? '; ' + stay.length + (stay.length > 1 ? ' decks have' : ' deck has') + ' changes that are only in this browser' : '')));
  },
  decksHTML() {
    const D = this.deckRows(), R = this.rowsNow = D.rows, group = (at) => R.filter((r) => r.at === at), I = (r) => R.indexOf(r), mine = group('browser').filter((r) => !r.blank), place = this.waiting ? 'In the folder ' + this.waiting.name : this.folder ? 'In the folder ' + this.folderName : this.box ? 'Opened from ' + this.box : '';
    const line = (r) => '<li><button type="button" data-open="' + I(r) + '"' + (r.n === this.lectureName ? ' aria-current="true"' : '') + '><b>' + html(r.n) + '</b><span>' + html(r.say) + '</span></button>' + (r.at === 'browser' && !r.blank ? '<button type="button" class="td-rm" data-gone="' + I(r) + '" aria-label="Remove ' + html(r.n) + ' from this browser">Remove</button>' : '') + '</li>';
    const head = (t, act, label) => '<div class="td-place"><span>' + html(t) + '</span>' + (act ? '<button type="button" class="td-link" data-do="' + act + '">' + label + '</button>' : '') + '</div>';
    const gone = (this.gone || []).map((g, i) => '<li class="td-went"><span><b>' + html(g.n) + '</b> Removed</span><button type="button" class="td-rm" data-back="' + i + '" aria-label="Put back ' + html(g.n) + '">Put back</button></li>').join('');
    return (place ? head(place, 'shut', this.folder || this.waiting ? 'Close this folder' : 'Close it') + '<ul class="td-list">' + group('files').map(line).join('') + '</ul>' : '') +
      (group('browser').length || gone ? head('In this browser', mine.length > 1 ? 'clear' : '', 'Remove all ' + mine.length) + '<ul class="td-list">' + group('browser').map(line).join('') + gone + '</ul>' : '') +
      (group('page').length ? head('On this page') + '<ul class="td-list">' + group('page').map(line).join('') + '</ul>' : '') +
      (D.copies.length ? '<p class="td-say">This browser also holds ' + (D.copies.length > 1 ? 'copies of ' + D.copies.length + ' decks' : 'a copy of one deck') + ' from folders you opened before. <button type="button" class="td-link" data-do="copies">Clear ' + (D.copies.length > 1 ? 'them' : 'it') + '</button></p>' : '') +
      '<p class="td-say">Removing a deck here or closing a folder never deletes a file on your computer.</p>';
  },

  /* ---------- opening a deck ---------- */
  async open(name) {
    if (!name) return;
    clearTimeout(this.timer); this.timer = 0;
    if (this.lectureName && this.lectureName !== name) { this.saveCurrent(); await this.saveFile(); }
    this.clash = null; this.trouble = '';
    const a = this.folder && this.paths[name] && this.assets[this.paths[name]];
    if (a && a.handle) try { a.file = await a.handle.getFile(); const d = this.deckFrom(this.paths[name], await a.file.text()); if (d) this.files[name] = this.clean(name, d.source); } catch (e) { }
    const file = this.files[name] || '', draft = this.stored('td-src:' + name) || '', base = this.stored('td-file:' + name) || '';
    let src = draft || file;
    if (file && draft && draft !== file) {
      if (base === file) src = draft;                            // edited here since the file was last read
      else if (!base || draft === base || !this.folder) { src = file; if (draft !== base) idb.keep(this.deckKey(name), draft, 'a draft in this browser'); }   // the file is newer
      else { src = draft; this.clash = { name: name, text: file }; }  // both have changed
    }
    if (file && !this.clash) this.put('td-file:' + name, file);
    this.lectureName = name; this.put('td-current', name);
    this.setState({ lecture: name }, () => { this.load(src, 0); if (this.clash) this.openClash(); });
  },
  clean(name, text) { (this.crlf = this.crlf || {})[name] = /\r\n/.test(text); return eol(text); },

  /* ---------- saving into the folder ---------- */
  load(source, si) { E0.load.call(this, source, si); this.setState({}, () => this.touched()); },
  // after every change: save when typing has stopped for a few seconds, and at least twice a minute
  touched() {
    const n = this.lectureName, h = this.home();
    this.showHome(h);
    if (h.kind !== 'folder' || this.live() === this.files[n]) return;
    if (!this.since) this.since = Date.now();
    clearTimeout(this.saver); this.saver = setTimeout(() => this.saveFile(), Math.max(0, Math.min(PAUSE, this.since + LONGEST - Date.now())));
  },
  async saveFile() {
    clearTimeout(this.saver);
    const n = this.lectureName, p = this.paths[n], a = this.assets && this.assets[p];
    if (!this.folder || !p || !/\.txt$/i.test(p) || this.clash) return;
    if (!a || !a.handle) { if (!this.opening) { this.trouble = 'the file was moved or deleted'; this.showHome(); } return; }
    if (this.saving) { await this.saving; return this.saveFile(); }
    const text = this.live(), was = this.files[n];
    if (text === was) { this.since = 0; return; }
    this.saving = (async () => {
      try {
        const now = eol(await (await a.handle.getFile()).text());
        if (now !== was && now !== text) { if (this.lectureName === n) { this.clash = { name: n, text: now }; if (this.state.editor) this.openClash(); } return; }
        const old = await idb.versions(this.deckKey(n)), last = old[old.length - 1];
        if (!last || Date.now() - last.time > APART) await idb.keep(this.deckKey(n), was, '');
        const w = await a.handle.createWritable(); await w.write((this.crlf || {})[n] ? text.replace(/\n/g, '\r\n') : text); await w.close();
        a.file = await a.handle.getFile(); this.files[n] = text; this.put('td-file:' + n, text); this.trouble = ''; this.since = 0;
      } catch (e) { this.trouble = e && e.name === 'NotAllowedError' ? 'it no longer has permission' : e && e.name === 'NotFoundError' ? 'the file was moved or deleted' : String(e && e.message || e); this.since = 0; }
    })();
    await this.saving; this.saving = null; this.showHome();
    if (!this.trouble && !this.clash && this.lectureName === n && this.live() !== this.files[n]) this.touched();
  },
  // A folder was opened while a deck that is in no file is on the screen. Only a deck with a file saves itself, so ask for its name now
  askHome() {
    const n = this.lectureName, name = this.folderName;
    if (!this.folder || !this.state.editor || !n || this.paths[n]) return;
    let i = 1; while (this.lectureNames().indexOf('Lecture ' + i) >= 0) i++;
    const box = this.openDialog({ title: 'Save this deck in ' + name, width: 1100, ok: 'Save', no: 'Not now', body: '<div class="td-body"><label class="td-fld" style="margin-bottom:16px"><span>Name</span><input id="hm-name" spellcheck="false" autocomplete="off" value="' + html(n === 'New lecture' ? 'Lecture ' + i : n) + '"></label><p>The deck on the screen is only in this browser. As a file in the folder ' + html(name) + ', it saves itself as you type.</p></div>',
      done: () => { const t = q.value.trim(); if (!t) { this.tell('Give the deck a name.', true); q.focus(); return; } this.closeDialog(); this.saveInto(t); } }), q = box.querySelector('#hm-name');
    q.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); this.dlg.done(); } });
    q.focus(); q.select();
  },
  // Give the open deck a text file in the folder, under its own name or a new one
  saveInto(name) { return this.alone(() => this.writeInto(name)); },
  async writeInto(name) {
    const n = this.lectureName, from = this.paths[n], stem = from ? from.replace(/\.(js|tex|html)$/i, '') : ((name || n).replace(/[\\/:*?"<>|\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').replace(/^[. ]+|[. ]+$/g, '') || 'deck');
    let path = stem + '.txt'; const taken = (p) => Object.keys(this.assets).some((q) => q.toLowerCase() === p.toLowerCase());
    for (let k = 2; taken(path); k++) path = stem + '-' + k + '.txt';   // never write over another file
    const text = this.live();
    try { await this.writeFile(path, text); } catch (e) { this.say('could not save: ' + e.message); return; }
    // from now on the deck goes by the name of its file
    const m = path.split('/').pop().replace(/\.txt$/, '');
    this.setAssets(await this.scan()); delete this.files[n]; delete this.paths[n]; this.paths[m] = path; this.files[m] = text;
    if (!from && m !== n) { ['td-src:', 'td-file:', 'td-down:'].forEach((k) => store.removeItem(k + n)); await idb.rename(this.deckKey(n), this.deckKey(m)); }   // no second copy under the old name
    this.put('td-drafts', JSON.stringify(this.drafts().filter((x) => x !== n))); this.put('td-src:' + m, text); this.put('td-file:' + m, text); this.put('td-current', m); this.lectureName = m;
    this.known(); this.setState({ lecture: m }, () => { if (this.pickRef.current) this.pickRef.current.value = m; this.touched(); });
    this.say('saved as ' + this.folderName + '/' + path);
  },
  // Ctrl+S, and the Save button in the Files panel
  async saveToFile() {
    if (this.pending) this.refresh();
    const k = this.home().kind;
    if (k === 'waiting') return this.reconnect();
    if (k === 'clash') return this.openClash();
    if (k === 'folder') { this.trouble = ''; await this.saveFile(); if (!this.trouble && !this.clash) this.say('saved ' + this.paths[this.lectureName]); return; }
    if (this.folder) return this.saveInto();
    this.openFiles();
  },
  // A deck in a file goes by the name of its file, so only one that lives in this browser can be renamed here.
  ownName(n) { return !this.paths[n] && this.knownNames().indexOf(n) < 0 && (n === 'New lecture' || !(window.TD_DECKS || {})[n]); },
  askRename() {
    const n = this.lectureName, p = this.paths[n];
    if (this.ownName(n)) this.startNaming('rename');
    else this.say(p ? 'this deck goes by the name of its file; rename ' + p + ' on your computer' : 'this deck cannot be renamed here');
  },
  async renameDeck(name) {
    const n = this.lectureName; name = name.trim();
    if (!name) { this.setState({ status: 'give the deck a name' }); return; }
    if (name === n) { this.setState({ naming: null }); return; }
    if (this.lectureNames().indexOf(name) >= 0 || this.stored('td-src:' + name) !== null) { this.setState({ status: 'that name is already in use' }); return; }
    if (this.pending) this.refresh(); this.saveCurrent();
    if (!this.put('td-src:' + name, this.live())) { this.setState({ status: 'could not rename: this browser has no room left' }); return; }
    ['td-file:', 'td-down:'].forEach((k) => { const v = this.stored(k + n); if (v !== null) this.put(k + name, v); });
    const d = this.drafts(), at = d.indexOf(n); if (at < 0) d.push(name); else d[at] = name;
    this.setDrafts(d); this.put('td-current', name); this.lectureName = name; if (n !== 'New lecture') delete this.files[n];
    ['td-src:', 'td-file:', 'td-down:'].forEach((k) => store.removeItem(k + n));
    this.setState({ lecture: name, naming: null }, () => { this.showHome(); this.say('renamed to ' + name); });
    await idb.rename(this.deckKey(n), this.deckKey(name));
  },
  commitName() { if (this.state.naming === 'rename') { this.renameDeck(this.nameRef.current.value); return; } const before = this.lectureName; E0.commitName.call(this); if (this.folder && this.lectureName !== before) { this.clash = null; this.setState({}, () => this.setState({}, () => this.saveInto())); } else this.showHome(); },
  known() { this.put('td-known', JSON.stringify(Object.keys(this.paths))); },

  /* ---------- folders ---------- */
  async openFolder() {
    if (!window.showDirectoryPicker) { this.pickFiles((list) => {
      const map = {};
      Array.prototype.forEach.call(list, (f) => { const p = f.webkitRelativePath.split('/').slice(1).join('/'); if ((IMAGE.test(p) || DECK.test(p) || FONT.test(p)) && !/(^|\/)(\.|node_modules\/)/.test(p)) map[p] = { file: f }; });
      this.folderName = list[0] ? list[0].webkitRelativePath.split('/')[0] : ''; this.box = 'the folder ' + this.folderName;
      this.useFolder(map);
    }); return; }
    let f; try { f = await window.showDirectoryPicker({ mode: 'readwrite', id: store.id }); } catch (e) { return; }
    await this.connect(f); this.setState({}, () => this.askHome());
  },
  // The window gets the focus back when the folder window closes, and would look at the folder again (lookAgain) in the middle of a job
  // that changes the list of files. While one runs, it does not look, and what a look under way has found no longer counts
  async alone(job) { this.turn = (this.turn || 0) + 1; this.opening = true; try { return await job(); } finally { this.opening = false; } },
  connect(f) {
    return this.alone(async () => {
      await this.saveFile(); this.folder = f; this.folderName = f.name || 'open'; this.waiting = null; this.box = null; idb.set('folder:' + store.id, f); idb.set('box:' + store.id, null);
      await this.useFolder(await this.scan());
    });
  },
  async reconnect() {
    const f = this.waiting; if (!f) return;
    let ok = false; try { ok = await f.requestPermission({ mode: 'readwrite' }) === 'granted'; } catch (e) { }
    if (ok) try { await this.connect(f); this.setState({}, () => this.askHome()); } catch (e) { this.folder = null; this.waiting = null; this.showHome(); this.say('that folder was moved or deleted'); } else this.say('the folder was not opened');
  },
  async lastFolder() {
    // a deck that came in a zip is opened again with its pictures
    const z = !this.folder && !this.box && await idb.get('box:' + store.id);
    if (z && !this.folder && !this.box) { const m = {}; z.files.forEach(([p, f]) => { m[p] = { file: f }; }); this.box = this.folderName = z.name; await this.useFolder(m); return; }
    const f = window.showDirectoryPicker && await idb.get('folder:' + store.id); if (!f || this.folder || this.box) return;
    let p = 'prompt'; try { p = await f.queryPermission({ mode: 'readwrite' }); } catch (e) { }
    if (p === 'granted') try { await this.connect(f); return; } catch (e) { }
    this.waiting = f; this.showHome();
  },
  async useFolder(map) {
    this.saveCurrent(); this.setAssets(map);
    const d = await this.readDecks(), n = Object.keys(d.files).length;
    const was = this.lectureName; let mine = this.live();
    // a deck being worked on that has no file yet stays open beside those of the folder
    const loose = was && d.files[was] === undefined && mine && mine !== this.files[was] && mine !== this.stored('td-file:' + was) && this.drafts().indexOf(was) < 0;
    if (loose) this.put('td-drafts', JSON.stringify(this.drafts().concat([was])));
    this.files = d.files; this.paths = d.paths; this.known(); if (!n && !this.drafts().length) this.files['New lecture'] = window.Lecture.starter;
    const names = this.lectureNames(), last = this.stored('td-current'), keep = [was, last].find((x) => x && names.indexOf(x) >= 0) || names[0];
    this.lectureName = '';
    await this.open(keep);
    this.setState({}, () => this.say((n ? n + (n > 1 ? ' decks' : ' deck') : 'no decks yet') + ' and ' + Object.keys(map).filter((p) => IMAGE.test(p)).length + ' images in ' + this.folderName));
  },
  async readFolder() { this.setAssets(await this.scan()); const d = await this.readDecks(); this.files = d.files; this.paths = d.paths; this.known(); },
  // Coming back to this window: look for figures exported again, new decks, and changes to this one
  async lookAgain() {
    if (!this.folder || this.opening || this.scanning || this.saving) return;
    this.scanning = true;
    try {
      const f = this.folder, turn = this.turn, n = this.lectureName, p = this.paths[n], moved = () => this.opening || this.turn !== turn || this.folder !== f || this.lectureName !== n, decks = () => Object.keys(this.assets).filter((x) => DECK.test(x)).join('\n'), before = decks();
      const found = await this.scan(); if (moved()) return;   // another folder or deck was opened in the meantime
      const redraw = this.setAssets(found);
      if (decks() !== before) { const keep = this.files[n]; const d = await this.readDecks(); if (moved()) return; this.files = d.files; this.paths = d.paths; if (this.files[n] !== undefined && keep !== undefined) this.files[n] = keep; this.known(); this.stay(n); this.setState({}); }
      if (p && this.assets[p] && !this.clash) {
        const t = await this.assets[p].file.text(); if (moved()) return;
        const d = this.deckFrom(p, t), now = d && eol(d.source), mine = this.live();
        if (d && now !== this.files[n]) {
          if (mine === this.files[n]) { await idb.keep(this.deckKey(n), mine, 'before a change made outside'); if (moved() || this.live() !== mine) return; this.files[n] = now; this.put('td-file:' + n, now); this.load(now, this.si); this.say('read again from ' + p + ', which was changed outside'); }
          else if (now !== mine) { this.clash = { name: n, text: now }; this.showHome(); if (this.state.editor && !this.dlg) this.openClash(); } else { this.files[n] = now; }
        }
      }
      if (redraw) this.mount();
    } catch (e) { } finally { this.scanning = false; this.showHome(); }
  },
  // The deck on the screen has no file, or no longer has one: keep it in the list
  stay(n) {
    if (!n || this.files[n] !== undefined || this.drafts().indexOf(n) >= 0) return;
    if (n === 'New lecture' && this.live() === window.Lecture.starter) this.files[n] = window.Lecture.starter; else this.setDrafts(this.drafts().concat([n]));
  },
  watchFolder() {
    E0.watchFolder.call(this);
    window.addEventListener('focus', () => this.lookAgain());
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { this.saveCurrent(); this.saveFile(); } });
    window.addEventListener('pagehide', () => this.saveCurrent());
    this.lastFolder();
  },

  /* ---------- one deck file ---------- */
  pickDeck() {
    const i = document.createElement('input'); i.type = 'file'; i.id = 'td-one'; i.accept = '.txt,.zip,.tex,.html'; i.style.display = 'none';
    i.onchange = () => { const f = i.files[0]; i.remove(); if (f) this.openDeck(f); };
    const old = document.getElementById('td-one'); if (old) old.remove(); document.body.appendChild(i); i.click();
  },
  async openDeck(f) {
    let map = {}, note = '';
    try { if (/\.zip$/i.test(f.name)) { const z = await zip.read(f); Object.keys(z).forEach((p) => { if (IMAGE.test(p) || DECK.test(p) || FONT.test(p)) map[p] = { file: z[p] }; }); } else map[f.name] = { file: f }; } catch (e) { note = e.message; }
    if (!Object.keys(map).some((p) => DECK.test(p))) { this.tell(note || 'There is no deck in ' + f.name + '.', true); return; }
    await this.saveFile(); this.closeDialog(); this.saveCurrent();
    const old = { assets: this.assets, folder: this.folder }; this.folder = null; this.assets = map; const d = await this.readDecks(), names = Object.keys(d.files); this.assets = old.assets; this.folder = old.folder;
    if (!names.length) { this.say(f.name + ' does not look like a deck'); return; }
    this.folder = null; this.waiting = null; this.box = f.name; this.folderName = f.name;
    idb.set('box:' + store.id, { name: f.name, files: Object.keys(map).map((p) => [p, map[p].file]) });
    await this.useFolder(map);
    this.setState({}, () => this.open(names[0]).then(() => this.say('opened ' + f.name)));
  },
  send(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); },
  // The deck alone, or with its images and theme in a zip that opens here or unpacks anywhere
  async download(packed) {
    if (this.pending) this.refresh();
    const n = this.lectureName, text = this.live(), stem = (this.paths[n] || n).split('/').pop().replace(/\.(txt|js|tex|html)$/i, '').replace(/[\\/:*?"<>|]/g, ' ').trim() || 'deck', out = [], left = [];
    if (packed) {
      out.push([stem + '.txt', new TextEncoder().encode(text)]);
      for (const e of this.images()) { const p = bare(e.file), a = this.assets && this.assets[p]; if (onWeb(e.file)) continue; if (a) out.push([p, new Uint8Array(await a.file.arrayBuffer())]); else left.push(e.file); }
      const T = window.Lecture.themes.forPublish(this.parsed); Object.keys(T).forEach((k) => out.push(['themes/' + k + '.js', new TextEncoder().encode(window.Lecture.themes.fileText(k, T[k]))]));
    }
    const name = stem + (packed ? '.zip' : '.txt');
    this.send(packed ? zip.write(out) : new Blob([text], { type: 'text/plain' }), name);
    if (!left.length) this.put('td-down:' + n, text);
    this.showHome();
    if (left.length) this.tell(name + ' was made without ' + left.join(', ') + '. Open the folder that holds ' + (left.length > 1 ? 'them' : 'it') + ', then download again.', true); else { if (this.dlg) this.closeDialog(); this.say('downloaded ' + name); }
  },

  /* ---------- the Files panel ---------- */
  showHome(h) {
    const el = this.homeRef && this.homeRef.current; if (!el) return; h = h || this.home();
    const t = el.querySelector('span:last-child'), dot = el.firstElementChild; if (t.textContent !== h.label) t.textContent = h.label;
    dot.classList.toggle('ed-warn', !!h.warn); el.title = h.say;
    // when something waits for an answer, the Files button asks for it by name
    const b = this.filesRef.current, ask = h.kind === 'waiting' ? h.label : h.kind === 'clash' ? 'Choose a version' : '', word = ask || 'Files';
    if (b.firstElementChild.textContent !== word) b.firstElementChild.textContent = word;
    b.lastElementChild.style.display = ask ? 'none' : ''; b.classList.toggle('ed-ask', !!ask);
  },
  clickHome() { const k = this.home().kind; if (k === 'waiting') this.reconnect(); else if (k === 'clash') this.openClash(); else this.openFiles(); },
  toggleEditor() { E0.toggleEditor.call(this); if (!this.state.editor || this.stored('td-met') || this.folder || this.waiting) return; this.put('td-met', '1'); setTimeout(() => { if (this.state.editor && !this.dlg) this.openFiles(true); }, 420); },
  async openFiles(first) {
    if (this.pending) this.refresh();
    const can = !!window.showDirectoryPicker, B = (act, label, main) => '<button type="button" class="td-btn' + (main ? ' td-btn--primary' : '') + '" data-do="' + act + '">' + label + '</button>';
    const now = () => { // the open deck: where it lives, and what can be done with it
      const h = this.home(), pics = this.images().some((e) => !onWeb(e.file));
      const mine = h.kind === 'folder' ? B('save', 'Save now') : h.kind === 'old' ? B('into', 'Save as a text file', 1) : h.kind === 'waiting' ? B('back', 'Reconnect ' + html(this.waiting.name), 1) : h.kind === 'clash' ? B('clash', 'Choose a version', 1) : this.folder ? B('into', 'Save into ' + html(this.folderName), 1) : '';
      return '<h4>This deck</h4><p><b>' + html(this.lectureName) + '</b><br>' + html(h.say) + '</p><div class="td-ctl">' + mine + B('txt', 'Download as text') + (pics ? B('zip', 'Download with its images') : '') + B('copy', 'Make a copy') + (this.ownName(this.lectureName) ? B('name', 'Rename') : '') + '</div>';
    };
    this.gone = [];
    const box = this.openDialog({
      title: first ? 'Where should your decks live?' : 'Files', width: 1500, close: () => { this.gone.splice(0).forEach((g) => idb.forget(this.deckKey(g.n))); }, body: '<div class="td-body td-files">' + (first ? '' : '<section class="td-now">' + now() + '</section><section><h4>All decks</h4><div class="td-decks">' + this.decksHTML() + '</div></section>') +
        '<section><h4>' + (first ? 'Choose one. You can change it at any time.' : 'Open') + '</h4><div class="td-homes">' +
        '<div class="td-home"><b>A folder on your computer</b><p>' + (can ? 'Your decks are text files in it, with their images beside them. They save as you type, and earlier versions are kept.' : 'This browser can read a folder but not save into it. Use Chrome or Edge to have decks save themselves.') + '</p>' + B('folder', this.folder ? 'Open another folder' : 'Open a folder', first && can) + '</div>' +
        '<div class="td-home"><b>A deck someone sent you</b><p>A text file, or a zip that holds a deck and its images. Download the deck again to keep your changes.</p>' + B('deck', 'Open a deck file') + '</div>' +
        '<div class="td-home"><b>Just this browser</b><p>Good for trying things out. The deck is lost if you clear your browsing data, and other browsers do not see it.</p>' + (first ? B('stay', 'Start here') : '<span class="td-say">Press New lecture</span>') + '</div></div><p class="td-say">Nothing you write is sent anywhere. The editor works without an internet connection.</p></section>' +
        (first ? '' : '<section><h4>Earlier versions</h4><ul class="td-list td-old"><li style="color:var(--td-soft)">Looking\u2026</li></ul></section>') + '<p class="td-say" style="margin-top:20px">TangentDeck ' + window.Lecture.version + ' beta. Free software under the Mozilla Public License 2.0; the decks you make are yours. <button type="button" class="td-link" data-do="about">Licenses</button></p></div>'
    });
    const again = () => { const l = box.querySelector('.td-decks'); if (!l) return; l.innerHTML = this.decksHTML(); box.querySelector('.td-now').innerHTML = now(); };
    box.addEventListener('click', async (e) => {
      const r = e.target.closest('[data-open],[data-gone],[data-back]');
      if (r && r.dataset.open) { const n = this.rowsNow[+r.dataset.open]; this.closeDialog(); if (n.lost) this.setDrafts(this.drafts().concat([n.n])); if (n.n !== this.lectureName) this.open(n.n); return; }
      if (r) { if (r.dataset.gone) await this.removeDecks([this.rowsNow[+r.dataset.gone].n]); else await this.putBack(this.gone[+r.dataset.back]); again(); return; }
      const d = e.target.closest('[data-do]'), v = e.target.closest('[data-v]'); if (!d && !v) return;
      if (v) { this.openVersion(this.old[+v.dataset.v]); return; }
      const a = d.dataset.do;
      if (a === 'txt' || a === 'zip') { this.download(a === 'zip'); return; }
      if (a === 'deck') { this.pickDeck(); return; }
      if (a === 'about') { this.openAbout(); return; }
      if (a === 'clear') { await this.removeDecks(this.rowsNow.filter((x) => x.at === 'browser' && !x.blank).map((x) => x.n)); again(); return; }
      if (a === 'copies') { this.deckRows().copies.forEach((n) => { this.forget(n); idb.forget(this.deckKey(n)); }); again(); return; }
      this.closeDialog();
      if (a === 'save') this.saveToFile(); if (a === 'into') this.saveInto(); if (a === 'back') this.reconnect(); if (a === 'folder') this.openFolder(); if (a === 'clash') this.openClash(); if (a === 'copy') this.startNaming('copy'); if (a === 'name') this.startNaming('rename'); if (a === 'shut') this.closeFolder();
    });
    (box.querySelector('.td-btn--primary') || box.querySelector('.td-files .td-btn')).focus();
    if (first) return;
    const all = this.old = (await idb.versions(this.deckKey())).reverse(), ul = box.querySelector('.td-old');
    ul.innerHTML = all.length ? all.map((v, i) => '<li><button type="button" data-v="' + i + '"><span>' + clockTime(v.time) + '</span><span style="color:var(--td-soft)">' + html([this.sizeOf(v.text), v.why].filter(Boolean).join(', ')) + '</span></button></li>').join('') : '<li style="color:var(--td-soft)">None yet. They are made while a deck saves into a folder, at most every ten minutes.</li>';
  },
  openAbout() {
    this.openDialog({ title: 'TangentDeck ' + window.Lecture.version + ' beta', width: 1300, body: '<div class="td-body"><p>Designed by Matthew Badger. Claude, an AI model made by Anthropic, wrote all of the code under Matthew Badger\u2019s direction, and most of the documentation and the sample lectures.</p><p>The license covers the program. The decks you write with it, and the pages you publish, belong to you. The license of each part follows.</p><pre class="td-code td-diff" tabindex="0"></pre></div>' })
      .querySelector('pre').textContent = document.getElementById('licenses').textContent;
  },
  sizeOf(t) { const n = window.Lecture.parse(t).slides.length; return n + (n === 1 ? ' slide' : ' slides'); },
  // Read a version and take it back, or not. What is replaced becomes an earlier version itself.
  openVersion(v) {
    const now = this.live().split('\n'), has = new Set(now), then = new Set(v.text.split('\n'));
    const box = this.openDialog({ title: 'Version from ' + clockTime(v.time), ok: 'Go back to this version', width: 1500, done: () => this.restore(v.text, 'before going back'),
      body: '<div class="td-body"><p>Lines that the deck no longer has are marked. ' + now.filter((l) => l.trim() && !then.has(l)).length + ' lines were added since.</p><pre class="td-code td-diff">' + v.text.split('\n').map((l) => (l.trim() && !has.has(l) ? '<mark>' + html(l) + '</mark>' : html(l))).join('\n') + '</pre></div>' });
    const m = box.querySelector('mark'); if (m) m.scrollIntoView({ block: 'center' });
  },
  async restore(text, why) { const cur = this.live(); this.closeDialog(); await idb.keep(this.deckKey(), cur, why); this.applyEdit(text, 0); this.refresh(); this.saveFile(); this.say('done. The version you had is in Files, under earlier versions'); },
  openClash() {
    const c = this.clash; if (!c) return;
    const mine = this.live(), a = mine.split('\n'), b = c.text.split('\n'), A = new Set(a), B = new Set(b), only = (l, S) => { const r = l.filter((x) => x.trim() && !S.has(x)); return r.slice(0, 6).map((x) => '<mark>' + html(x.slice(0, 90)) + '</mark>').join('\n') + (r.length > 6 ? '\n\u2026 and ' + (r.length - 6) + ' more lines' : '') || 'Nothing that the other one lacks'; };
    const box = this.openDialog({ title: 'Changed in two places', width: 1500, body: '<div class="td-body"><p>' + html(this.paths[c.name]) + ' was changed outside this editor while you were changing it here. Choose the one to go on with. The other is kept under earlier versions.</p><div class="td-homes" style="grid-template-columns:1fr 1fr">' +
      '<div class="td-home"><b>What you have here</b><p>Only here:</p><pre class="td-code td-diff">' + only(a, B) + '</pre><button type="button" class="td-btn" data-take="mine">Keep mine</button></div><div class="td-home"><b>The file on your computer</b><p>Only in the file:</p><pre class="td-code td-diff">' + only(b, A) + '</pre><button type="button" class="td-btn" data-take="file">Use the file</button></div></div></div>' });
    box.addEventListener('click', async (e) => {
      const t = e.target.closest('[data-take]'); if (!t || !this.clash) return;
      const n = c.name; this.clash = null; this.files[n] = c.text; this.put('td-file:' + n, c.text); this.closeDialog();
      if (t.dataset.take === 'mine') { await idb.keep(this.deckKey(n), c.text, 'changed outside'); await this.saveFile(); this.touched(); } else { await idb.keep(this.deckKey(n), mine, 'your changes'); this.load(c.text, this.si); }
    });
  }
});
