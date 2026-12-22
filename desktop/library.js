'use strict';
/* Biblioteka własnych plików: skanowanie folderów, tagi, okładki. Ścieżki nie opuszczają procesu głównego. */
const fs = require('fs'), path = require('path');
const { createHash } = require('crypto');
const EXT = { '.mp3': 'audio/mpeg', '.flac': 'audio/flac', '.m4a': 'audio/mp4', '.aac': 'audio/aac', '.ogg': 'audio/ogg', '.oga': 'audio/ogg', '.opus': 'audio/ogg', '.wav': 'audio/wav' };
const idOf = p => createHash('sha1').update(p).digest('hex').slice(0, 16);
const mime = p => EXT[path.extname(p).toLowerCase()] || null;
async function walk(dir, out, depth = 0) {
  if (depth > 24) return out;
  let list; try { list = await fs.promises.readdir(dir, { withFileTypes: true }); } catch { return out; }
  for (const e of list) {
    if (e.name.startsWith('.')) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) await walk(p, out, depth + 1);
    else if (e.isFile() && mime(p)) out.push(p);
  }
  return out;
}
const str = v => (typeof v === 'string' ? v.replace(/\0/g, '').trim().slice(0, 300) : '');
/* Wyrównanie głośności z tagów ReplayGain (dB), ograniczone tak, żeby szczyt nagrania nie został przesterowany. */
function gainOf(c) {
  const g = c.replaygain_track_gain && c.replaygain_track_gain.dB, p = c.replaygain_track_peak && c.replaygain_track_peak.ratio;
  if (!Number.isFinite(g)) return 0;
  return Math.round(Math.max(-24, Math.min(g, p > 0 ? -20 * Math.log10(p) : 0, 12)) * 100) / 100;
}
async function readTrack(p, st, coverDir) {
  const t = { id: idOf(p), path: p, mtime: st.mtimeMs, size: st.size, title: path.basename(p, path.extname(p)), artist: '', album: '', aartist: '', no: 0, disc: 0, year: 0, dur: 0, cover: '', gain: 0 };
  try {
    const { parseFile } = await import('music-metadata');
    const m = await parseFile(p, { duration: false });
    const c = m.common || {};
    t.title = str(c.title) || t.title; t.artist = str(c.artist); t.album = str(c.album); t.aartist = str(c.albumartist) || t.artist;
    t.no = (c.track && c.track.no) || 0; t.disc = (c.disk && c.disk.no) || 0; t.year = c.year || 0; t.dur = Math.round((m.format && m.format.duration) || 0);
    t.gain = gainOf(c);
    const pic = c.picture && c.picture[0];
    if (pic && pic.data && pic.data.length < 12e6 && /^image\/(jpe?g|png|webp)$/i.test(pic.format)) {
      const h = createHash('sha1').update(pic.data).digest('hex').slice(0, 20), f = path.join(coverDir, h);
      if (!fs.existsSync(f)) await fs.promises.writeFile(f, pic.data);
      t.cover = h;
    }
  } catch { /* plik bez tagów albo uszkodzony: zostaje nazwa pliku */ }
  return t;
}
async function scan(folders, old, coverDir, progress) {
  fs.mkdirSync(coverDir, { recursive: true });
  const prev = new Map((old || []).map(t => [t.path, t])), files = [];
  for (const f of folders) await walk(f, files);
  const uniq = [...new Set(files)], out = new Array(uniq.length); let i = 0, n = 0;
  await Promise.all(Array.from({ length: 4 }, async () => {
    while (i < uniq.length) {
      const k = i++, p = uniq[k];
      try {
        const st = await fs.promises.stat(p), o = prev.get(p);
        out[k] = o && o.mtime === st.mtimeMs && o.size === st.size && 'gain' in o ? o : await readTrack(p, st, coverDir);
      } catch { /* plik zniknął w trakcie */ }
      if (++n % 20 === 0 && progress) progress(n, uniq.length);
    }
  }));
  return out.filter(Boolean);
}
/* Zakres bajtów z nagłówka Range; null = cały plik, false = błędny zakres */
function range(h, size) {
  if (!h) return null;
  const m = /^bytes=(\d*)-(\d*)$/.exec(h); if (!m || (!m[1] && !m[2])) return false;
  let a, b;
  if (!m[1]) { a = Math.max(0, size - +m[2]); b = size - 1; } else { a = +m[1]; b = m[2] ? Math.min(+m[2], size - 1) : size - 1; }
  return a > b || a >= size ? false : { start: a, end: b };
}
/* Teksty: LRC ze znacznikami czasu albo zwykły tekst. Stare pliki bywają w Windows-1250. */
function decode(b) {
  if (b[0] === 0xff && b[1] === 0xfe) return new TextDecoder('utf-16le').decode(b);
  try { return new TextDecoder('utf-8', { fatal: true }).decode(b); } catch { return new TextDecoder('windows-1250').decode(b); }
}
function parseLrc(s) {
  const sync = [], plain = []; let off = 0;
  for (const raw of String(s).split(/\r?\n/)) {
    const o = /^\s*\[offset:\s*([+-]?\d+)\s*\]/i.exec(raw); if (o) { off = +o[1] / 1000; continue; }
    if (/^\s*\[(ar|ti|al|au|by|re|ve|length|la|#):?[^\]]*\]\s*$/i.test(raw)) continue;
    const m = /^\s*((?:\[\d+:\d{1,2}(?:[.:]\d{1,3})?\]\s*)+)(.*)$/.exec(raw), x = (m ? m[2] : raw).replace(/<\d+:\d{1,2}(?:[.:]\d{1,3})?>/g, '').trim();
    if (m) for (const k of m[1].matchAll(/\[(\d+):(\d{1,2})(?:[.:](\d{1,3}))?\]/g)) sync.push({ t: Math.max(0, +k[1] * 60 + +k[2] + (k[3] ? +('0.' + k[3]) : 0) - off), x });
    plain.push(x);
  }
  return sync.length ? { sync: sync.sort((a, b) => a.t - b.t).slice(0, 5000) } : { text: plain.join('\n').trim().slice(0, 100000) };
}
async function lyrics(p) {
  for (const e of ['.lrc', '.LRC']) try {
    const f = p.slice(0, -path.extname(p).length) + e; if ((await fs.promises.stat(f)).size > 1e6) continue;
    const r = parseLrc(decode(await fs.promises.readFile(f))); if (r.sync || r.text) return r;
  } catch { /* brak pliku obok */ }
  try {
    const { parseFile } = await import('music-metadata'), l = ((await parseFile(p, { duration: false, skipCovers: true })).common || {}).lyrics || [];
    for (const y of l) if (y.syncText && y.syncText.length && y.syncText[0].timestamp !== undefined) return { sync: y.syncText.map(k => ({ t: k.timestamp / 1000, x: str(k.text) })) };
    for (const y of l) { const r = parseLrc(typeof y === 'string' ? y : y.text || ''); if (r.sync || r.text) return r; }
  } catch { /* plik bez tekstu */ }
  return null;
}
/* Listy M3U/M3U8: ścieżki względne liczą się od folderu listy. */
function readM3u(buf, dir) {
  return decode(buf).replace(/^\ufeff/, '').split(/\r?\n/).map(l => l.trim()).filter(l => l && !l.startsWith('#') && !/^https?:/i.test(l)).slice(0, 50000).map(l => {
    if (/^file:/i.test(l)) try { return require('url').fileURLToPath(l); } catch { return ''; }
    return path.resolve(dir, path.sep === '/' ? l.replace(/\\/g, '/') : l);
  });
}
const writeM3u = list => '#EXTM3U\r\n' + list.map(t => `#EXTINF:${t.dur || -1},${[t.artist, t.title].filter(Boolean).join(' - ').replace(/[\r\n]/g, ' ')}\r\n${t.path}\r\n`).join('');
const pub = t => { const { path: _p, mtime: _m, size: _s, ...r } = t; return r; };
module.exports = { scan, mime, range, pub, idOf, parseLrc, lyrics, readM3u, writeM3u };
