'use strict';
const assert = require('node:assert/strict'), fs = require('fs'), os = require('os'), path = require('path'), { execFileSync } = require('child_process');
const S = require('../desktop/security'), L = require('../desktop/library');
assert(S.siteAllowed('https://accounts.spotify.com/login', 'spotify')); assert(S.siteAllowed('https://accounts.google.com/x', 'ytmusic'));
for (const u of ['http://open.spotify.com/', 'https://evilspotify.com/', 'https://spotify.com.evil.io/', 'https://a@spotify.com/', 'javascript:1', 'https://accounts.google.com.evil.io/']) assert(!S.siteAllowed(u, 'spotify'), u);
assert(!S.siteAllowed('https://open.spotify.com/', 'constructor')); assert(!S.siteAllowed('https://tidal.com/', 'spotify'));
assert.equal(L.range(null, 10), null); assert.deepEqual(L.range('bytes=2-', 10), { start: 2, end: 9 }); assert.deepEqual(L.range('bytes=-3', 10), { start: 7, end: 9 }); assert.deepEqual(L.range('bytes=0-99', 10), { start: 0, end: 9 }); assert.equal(L.range('bytes=10-', 10), false); assert.equal(L.range('x', 10), false);
for (const u of ['https://accounts.google.pl/accounts/SetSID', 'https://accounts.google.co.uk/x']) assert(S.siteAllowed(u, 'ytmusic'), u);
for (const u of ['https://accounts.google.evil.io/', 'https://accounts.google.pl.evil.io/', 'https://www.google.pl/']) assert(!S.siteAllowed(u, 'ytmusic'), u);
// Audius: tylko utwory, które naprawdę zagrają, i tylko bezpieczne adresy
{ const A = require('../shared/audius'), r = { id: 'Al6w0qR', title: ' Waiting Game ', duration: 230, is_streamable: true, access: { stream: true }, permalink: '/zonii/waiting-game', artwork: { '480x480': 'https://a.example/480.jpg' }, user: { name: 'Zonii' } };
  const [t] = A.read({ data: [r, r] }); assert.deepEqual([t.id, t.title, t.artist, t.dur, t.cover, t.page], ['xAl6w0qR', 'Waiting Game', 'Zonii', 230, 'https://a.example/480.jpg', 'https://audius.co/zonii/waiting-game']); assert.equal(A.read({ data: [r, r] }).length, 1);
  for (const z of [{ is_stream_gated: true }, { is_delete: true }, { access: { stream: false } }, { id: '../x' }, { title: '' }]) assert.equal(A.read({ data: [{ ...r, ...z }] }).length, 0, JSON.stringify(z));
  const [w] = A.read({ data: [{ ...r, artwork: { '480x480': 'javascript:1' }, permalink: '//zle.example/x' }] }); assert.equal(w.cover, ''); assert.equal(w.page, 'https://audius.co/'); assert.deepEqual(A.read(null), []);
  assert(A.is('xAl6w0qR') && !A.is('m12') && !A.is('0123456789abcdef') && !A.is('x../a')); assert.equal(A.url('xAl6w0qR'), 'https://api.audius.co/v1/tracks/Al6w0qR/stream?app_name=PakerMusic'); }
// podcasty: tylko odcinki z bezpiecznym adresem, bez powtórek
{ const O = require('../shared/podcasty'), e = { id: 11, t: ' Odcinek ', d: 1767225600, s: 1800, u: 'https://a.example/1.mp3?x=1&y=2' }, p = { id: 5, t: 'Podcast', a: 'Ktoś', c: 'https://a.example/c.jpg', w: 'javascript:1', e: [e, e, { ...e, id: 12, u: 'http://a.example/2.mp3' }, { ...e, id: '../x' }, null] };
  const r = O.read({ v: 1, p: [p, { ...p, id: 6, e: [] }, null] }); assert.equal(r.length, 1); assert.equal(r[0].e.length, 1); const t = r[0].e[0]; assert.deepEqual([t.id, t.title, t.artist, t.dur, t.url, t.page, t.net], ['p11', 'Odcinek', 'Podcast', 1800, e.u, '', 1]);
  assert(O.is('p11') && !O.is('p') && !O.is('x11') && !O.is('p1/2') && O.valid(t) && !O.valid({ ...t, url: 'javascript:1' })); assert.deepEqual(O.read(null), []); }
(async () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'mu-')), m = path.join(d, 'm', 'Zażółć'); fs.mkdirSync(m, { recursive: true });
  const cover = path.join(__dirname, '..', 'art', 'icon.png');
  execFileSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'sine=440:d=2', '-i', cover, '-map', '0', '-map', '1', '-metadata', 'title=Pieśń', '-metadata', 'artist=Łąka', '-metadata', 'album=Próba', '-metadata', 'track=3', path.join(m, 'a.mp3')]);
  execFileSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'sine=440:d=1', path.join(m, 'bez tagów.flac')]);
  fs.writeFileSync(path.join(m, 'zepsuty.mp3'), 'x'); fs.writeFileSync(path.join(m, 'x.txt'), 'x');
  const t = await L.scan([path.join(d, 'm')], [], path.join(d, 'c')); assert.equal(t.length, 3);
  const a = t.find(x => x.title === 'Pieśń'); assert.equal(a.artist, 'Łąka'); assert.equal(a.no, 3); assert.equal(a.dur, 2); assert(fs.existsSync(path.join(d, 'c', a.cover)));
  assert(t.some(x => x.title === 'bez tagów') && t.some(x => x.title === 'zepsuty')); assert(!('path' in L.pub(a)));
  const again = await L.scan([path.join(d, 'm')], t, path.join(d, 'c')); assert(again.every(x => t.includes(x)), 'niezmienione pliki nie są czytane ponownie');
  // teksty, listy M3U i wyrównanie głośności
  assert.deepEqual(L.parseLrc('[ar:x]\n[offset:500]\n[00:02.50][00:10]Raz\n[00:01.5]<00:01.6>Dwa').sync, [{ t: 1, x: 'Dwa' }, { t: 2, x: 'Raz' }, { t: 9.5, x: 'Raz' }]);
  assert.deepEqual(L.parseLrc('Zwykły\ntekst'), { text: 'Zwykły\ntekst' });
  fs.writeFileSync(path.join(m, 'a.lrc'), Buffer.from([0x5b, 0x30, 0x30, 0x3a, 0x30, 0x31, 0x5d, 0xb3, 0xb9, 0x6b, 0x61])); assert.deepEqual(await L.lyrics(a.path), { sync: [{ t: 1, x: 'łąka' }] });
  execFileSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'sine=440:d=1', '-metadata', 'lyrics=Tekst w tagu', '-metadata', 'REPLAYGAIN_TRACK_GAIN=-6.50 dB', '-metadata', 'REPLAYGAIN_TRACK_PEAK=0.9', path.join(m, 'g.flac')]);
  const g = (await L.scan([path.join(d, 'm')], [], path.join(d, 'c'))).find(x => x.title === 'g'); assert.equal(g.gain, -6.5); assert.deepEqual(await L.lyrics(g.path), { text: 'Tekst w tagu' }); assert.equal(await L.lyrics(path.join(m, 'zepsuty.mp3')), null);
  const l = L.readM3u(Buffer.from(L.writeM3u([a, g])), d); assert.deepEqual(l, [a.path, g.path]); assert.deepEqual(L.readM3u(Buffer.from('\ufeff#EXTM3U\nm/x.mp3\nhttps://x/y.mp3\n'), d), [path.join(d, 'm', 'x.mp3')]);
  // jakość pliku i profile słuchawek
  assert.deepEqual(await L.quality(g.path), { codec: 'FLAC', lossless: true, bits: 16, rate: 44100, kbps: 0 }); const mp = await L.quality(a.path); assert.equal(mp.codec, 'MP3'); assert(!mp.lossless && mp.kbps > 0); assert.equal(await L.quality(path.join(m, 'zepsuty.mp3')), null);
  const Z = require('../shared/sound'), pr = Z.readProfile('Preamp: -6 dB\nFilter 1: ON PK Fc 1000 Hz Gain 5,0 dB Q 1.41\nFilter 2: OFF PK Fc 100 Hz Gain 9 dB Q 1'), cv = Z.curve(pr); assert(Math.abs(cv[5] - 5) < 0.6 && Math.abs(cv[1]) < 0.6, String(cv));
  const ge = Z.curve(Z.readProfile('GraphicEQ: 20 -4; 200 -4; 2000 2; 20000 2')); assert(Math.abs(ge[1] + 4) < 1 && Math.abs(ge[7] - 2) < 1, String(ge)); assert.equal(Z.readProfile('to nie profil'), null); assert(Z.readProfile('Filter 1: ON PK Fc 60 Hz Gain 40 dB Q 0.1').every(x => Math.abs(x) <= 12));
  // ikony serwisów: wybór najlepszej, odrzucenie nieobrazu, zapis
  const { Icons, find } = require('../desktop/icons'), png = fs.readFileSync(cover);
  assert.deepEqual(find('<link rel="icon" href="/m.png" sizes="32x32"><link href=//cdn.x.io/d.png rel=apple-touch-icon><link rel=icon href="http://zle/a.png"><link rel=stylesheet href=/a.css>', 'https://x.io/a/'), ['https://cdn.x.io/d.png', 'https://x.io/m.png', 'https://x.io/apple-touch-icon.png', 'https://x.io/favicon.ico']);
  let zm = 0; const asked = [], ic = new Icons(path.join(d, 'i'), async u => { asked.push(u); return new Response(u.endsWith('ok.png') ? png : u.includes('spotify') ? '<link rel="apple-touch-icon" href="/zle.png"><link rel="icon" href="/ok.png">' : 'x', { status: u.includes('spotify') ? 200 : 404 }); }, () => zm++);
  await ic.refresh(); assert.deepEqual(Object.keys(ic.list()), ['spotify']); assert.equal(ic.read('spotify').type, 'image/png'); assert.equal(ic.read('tidal'), null); assert.equal(ic.read('../x'), null); assert.equal(zm, 1);
  const n = asked.length; await ic.refresh(); assert(!asked.slice(n).some(u => u.includes('spotify')), 'świeża ikona nie jest pobierana ponownie');
  fs.rmSync(d, { recursive: true }); console.log('Testy: OK');
})();
