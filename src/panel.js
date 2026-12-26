/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/.
 *
 * TangentDeck. Copyright 2026 Matthew Badger
 * SPDX-License-Identifier: MPL-2.0 */
// Drafts are kept per folder. Chrome lets every local page share one storage, so without this a copy of
// the editor in one folder would open with the drafts of a copy in another. Settings stay shared.
const store = (() => {
  const dir = location.protocol === 'file:' ? location.pathname.replace(/[^/]*$/, '') : '', key = (k) => (dir ? 'td@' + dir + ':' + k.slice(3) : k);
  const get = (k) => localStorage.getItem(key(k)), set = (k, v) => localStorage.setItem(key(k), v), drop = (k) => localStorage.removeItem(key(k));
  const names = (start) => Object.keys(localStorage).filter((k) => k.indexOf(key(start)) === 0).map((k) => k.slice(key(start).length));   // what follows 'td-src:', for example
  let n = 0; for (const c of dir) n = (n * 31 + c.charCodeAt(0)) >>> 0;
  return { getItem: get, setItem: set, removeItem: drop, names: names, id: 'td' + n };
})();
// Connects the markup in editor.html to the editor. The markup names what it needs:
//   data-ref="taRef"  data-onclick="publish"  data-text="statusLabel"  data-title=  data-if=  data-options=
// and renderVals() supplies the values. setState redraws them.
function createRef() { return { current: null }; }
class Panel {
  constructor(props) { this.props = props; this.state = {}; this.after = []; }
  attach(root) {
    const all = (sel, f) => Array.prototype.forEach.call(root.querySelectorAll(sel), f);
    this.vals = this.renderVals();
    all('[data-ref]', (el) => { this[el.dataset.ref].current = el; });
    all('*', (el) => Array.prototype.forEach.call(el.attributes, (a) => {
      const m = a.name.match(/^data-on(\w+)$/), name = a.value;
      if (!m) return;
      el.addEventListener(m[1], (e) => this.vals[name](e));
      if (m[1] === 'click' && !/^(TEXTAREA|SELECT)$/.test(el.tagName)) button(el);
    }));
    this.bound = [];
    all('[data-text]', (el) => this.bound.push(() => { const v = String(this.vals[el.dataset.text]); if (el.textContent !== v) el.textContent = v; }));
    all('[data-title]', (el) => this.bound.push(() => { el.title = this.vals[el.dataset.title]; }));
    all('[data-if]', (el) => this.bound.push(() => { el.style.display = this.vals[el.dataset.if] ? 'contents' : 'none'; }));
    all('[data-options]', (el) => this.bound.push(() => {
      const list = this.vals[el.dataset.options], key = list.join('\n');
      if (el.dataset.key === key) return;
      el.dataset.key = key; el.textContent = '';
      list.forEach((n) => { const o = document.createElement('option'); o.value = o.textContent = n; el.appendChild(o); });
      if (el.dataset.more) { const g = document.createElement('optgroup'), o = document.createElement('option'); g.label = 'This deck'; o.value = '\u0001'; o.textContent = el.dataset.more; g.appendChild(o); el.appendChild(g); }
      if (this.lectureName) el.value = this.lectureName;
    }));
    // the editor's buttons are divs: let the keyboard reach them too
    function button(el) {
      el.setAttribute('role', 'button'); el.tabIndex = 0;
      if (!el.getAttribute('aria-label') && el.title && el.textContent.trim().length < 2) el.setAttribute('aria-label', el.title);
      el.addEventListener('keydown', (e) => { if (e.target === el && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); el.click(); } });
    }
    this.draw(); this.componentDidMount();
  }
  draw() { this.vals = this.renderVals(); this.bound.forEach((f) => f()); }
  setState(patch, cb) {
    Object.assign(this.state, patch);
    if (cb) this.after.push(cb);
    if (this.queued) return;
    this.queued = true;
    Promise.resolve().then(() => {
      this.queued = false; this.draw();
      this.after.splice(0).forEach((f) => f());
      this.componentDidUpdate();
    });
  }
  forceUpdate() { this.setState({}); }
}
