/* Cała Twoja Muzyka by Paker — podcasty: katalog raz dziennie układa robot na stronie Paker (źródło: Podcast Index), a odcinki grają prosto od autora.
   Odcinek ma identyfikator „p” + numer i trafia do tej samej kolejki co pliki. */
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(); else root.PakerPodcasts = factory(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const BASE = 'https://raw.githubusercontent.com/jkusa87-art/jkusa87-art.github.io/podcasty/', num = v => Number.isSafeInteger(v) && v > 0;
  const is = id => typeof id === 'string' && /^p\d{1,16}$/.test(id);
  const text = s => (typeof s === 'string' ? s.trim().slice(0, 300) : ''), https = s => (typeof s === 'string' && /^https:\/\/[^\s"'<>]+$/.test(s) ? s : '');
  function read(o) {
    return (o && Array.isArray(o.feeds) ? o.feeds : []).map(f => {
      if (!f || !num(f.i) || !text(f.t)) return null;
      const name = text(f.t), cover = https(f.c), page = 'https://podcastindex.org/podcast/' + f.i;
      const eps = (Array.isArray(f.e) ? f.e : []).filter(e => e && num(e.i) && text(e.t) && https(e.u)).map(e => ({ id: 'p' + e.i, title: text(e.t), artist: name, aartist: name, album: '', no: 0, disc: 0, year: 0, dur: Math.max(0, +e.d || 0), gain: 0, path: '', net: 1, pod: 1, cover, page, url: e.u, when: num(e.s) ? e.s : 0 }));
      return eps.length ? { key: String(f.i), name, author: text(f.a), cover, page, eps } : null;
    }).filter(Boolean);
  }
  async function list(lang) {
    const c = new AbortController(), stop = setTimeout(() => c.abort(), 20000);
    try { const r = await fetch(BASE + lang + '.json', { signal: c.signal, credentials: 'omit', referrerPolicy: 'no-referrer' }); if (!r.ok) throw new Error('Podcasty ' + r.status); return read(await r.json()); }
    finally { clearTimeout(stop); }
  }
  return { is, read, list };
});
