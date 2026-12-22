'use strict';
/* Blokada reklam w oknach serwisów, ta sama co w programie „Całe Twoje Wideo”: listy uBlock/EasyList i silnik Ghostery.
   Pełne filtrowanie (także elementów strony) ma YouTube Music; pozostałe serwisy mają filtr sieciowy. */
const fs = require('fs'), path = require('path');
const URLS = { urls: ['http://*/*', 'https://*/*', 'ws://*/*', 'wss://*/*'] };
const RAW = 'https://raw.githubusercontent.com/uBlockOrigin/uAssets/master/', BASE = 'https://filters.adtidy.org/extension/ublock/filters/2.txt';
const LISTS = [RAW + 'filters/filters.txt', RAW + 'filters/quick-fixes.txt', RAW + 'filters/unbreak.txt', RAW + 'filters/badware.txt', BASE, 'https://easylist.to/easylist/easyprivacy.txt'];
class AdBlock {
  constructor({ file, main, fetcher, enabled }) { Object.assign(this, { file, main, fetcher, enabled }); this.engine = null; this.seen = new Set(); this.stop = new AbortController(); }
  /* filtr sieciowy sesji serwisu; można go bezpiecznie dodać wiele razy */
  attach(ses) {
    if (ses === this.main || this.seen.has(ses)) return; this.seen.add(ses);
    ses.webRequest.onBeforeRequest(URLS, (d, cb) => (this.enabled && this.engine ? this.engine.onBeforeRequest(d, cb) : cb({ cancel: false })));
    ses.webRequest.onHeadersReceived(URLS, (d, cb) => (this.enabled && this.engine ? this.engine.onHeadersReceived(d, cb) : cb({ responseHeaders: d.responseHeaders })));
  }
  sync() {
    if (!this.engine) return; const on = this.engine.isBlockingEnabled(this.main);
    if (this.enabled && !on) this.engine.enableBlockingInSession(this.main); else if (!this.enabled && on) this.engine.disableBlockingInSession(this.main);
  }
  use(next) { if (this.engine && this.engine !== next && this.engine.isBlockingEnabled(this.main)) this.engine.disableBlockingInSession(this.main); this.engine = next; this.sync(); }
  set(on) { this.enabled = !!on; this.sync(); }
  async list(url) {
    const r = await this.fetcher(url, { signal: AbortSignal.any([this.stop.signal, AbortSignal.timeout(20000)]), credentials: 'omit', cache: 'no-store', redirect: 'follow' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const t = await r.text(); if (t.length < 1000 || t.length > 20e6 || /^\s*</.test(t)) throw new Error('zła lista');
    return new Response(t);
  }
  async start() {
    const { ElectronBlocker } = require('@ghostery/adblocker-electron'); let fresh = false;
    try { const st = fs.statSync(this.file); this.use(ElectronBlocker.deserialize(fs.readFileSync(this.file))); fresh = Date.now() - st.mtimeMs < 12 * 3600e3; }
    catch { this.use(ElectronBlocker.parse(fs.readFileSync(path.join(__dirname, 'adblock-baseline.txt'), 'utf8'))); }
    if (fresh) return;
    const get = u => (u === BASE ? this.list(u).catch(e => { if (this.stop.signal.aborted) throw e; return this.list('https://easylist.to/easylist/easylist.txt'); }) : this.list(u));
    try { const next = await ElectronBlocker.fromLists(get, LISTS); if (this.stop.signal.aborted) return; this.use(next); try { fs.writeFileSync(this.file, next.serialize()); } catch { /* bez pamięci podręcznej */ } }
    catch { /* zostają reguły z pamięci albo z paczki */ }
  }
}
module.exports = { AdBlock };
