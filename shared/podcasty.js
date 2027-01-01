/* Cała Twoja Muzyka by Paker — podcasty. Katalog popularnych podcastów pobiera raz dziennie robot na pakersoft.com (źródło: Podcast Index), program czyta gotowy plik dla wybranego języka.
   Odcinek ma identyfikator „p” + numer i trafia do tej samej kolejki co pliki i Audius. Dźwięk płynie prosto z serwera podcastu. */
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(); else root.PakerPodcasts = factory(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const DIR = 'https://pakersoft.com/podcasty/', ID = /^[1-9]\d{0,14}$/;
  const text = s => (typeof s === 'string' ? s.trim().slice(0, 300) : ''), https = s => (typeof s === 'string' && /^https:\/\/[^\s"'<>\\]+$/.test(s) ? s : ''), num = n => Math.max(0, Math.round(+n || 0));
  const is = id => typeof id === 'string' && id[0] === 'p' && ID.test(id.slice(1)), valid = t => !!t && is(t.id) && !!https(t.url);
  function read(o) {
    const out = [], seen = new Set();
    for (const p of o && Array.isArray(o.p) ? o.p : []) {
      const name = text(p && p.t), cover = https(p && p.c), page = https(p && p.w); if (!name || !ID.test(p.id) || !Array.isArray(p.e)) continue;
      const e = p.e.filter(x => x && ID.test(x.id) && text(x.t) && https(x.u) && !seen.has(x.id) && seen.add(x.id))
        .map(x => ({ id: 'p' + x.id, title: text(x.t), artist: name, aartist: name, album: '', no: 0, disc: 0, year: 0, dur: num(x.s), gain: 0, path: '', net: 1, cover, page, url: x.u, date: num(x.d) }));
      if (e.length) out.push({ key: 'c' + p.id, name, author: text(p.a), e });
    }
    return out;
  }
  async function load(lang) {
    const c = new AbortController(), stop = setTimeout(() => c.abort(), 20000);
    try {
      const r = await fetch(DIR + encodeURIComponent(lang) + '.json', { signal: c.signal, credentials: 'omit' });
      if (r.status === 404) return []; if (!r.ok) throw new Error('Podcasty ' + r.status); return read(await r.json());
    } finally { clearTimeout(stop); }
  }
  return { is, valid, read, load };
});
