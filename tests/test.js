'use strict';
const assert = require('node:assert/strict'), fs = require('fs'), os = require('os'), path = require('path'), { execFileSync } = require('child_process');
const S = require('../desktop/security'), L = require('../desktop/library');
assert(S.siteAllowed('https://accounts.spotify.com/login', 'spotify')); assert(S.siteAllowed('https://accounts.google.com/x', 'ytmusic'));
for (const u of ['http://open.spotify.com/', 'https://evilspotify.com/', 'https://spotify.com.evil.io/', 'https://a@spotify.com/', 'javascript:1', 'https://accounts.google.com.evil.io/']) assert(!S.siteAllowed(u, 'spotify'), u);
assert(!S.siteAllowed('https://open.spotify.com/', 'constructor')); assert(!S.siteAllowed('https://tidal.com/', 'spotify'));
assert.equal(L.range(null, 10), null); assert.deepEqual(L.range('bytes=2-', 10), { start: 2, end: 9 }); assert.deepEqual(L.range('bytes=-3', 10), { start: 7, end: 9 }); assert.deepEqual(L.range('bytes=0-99', 10), { start: 0, end: 9 }); assert.equal(L.range('bytes=10-', 10), false); assert.equal(L.range('x', 10), false);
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
  fs.rmSync(d, { recursive: true }); console.log('Testy: OK');
})();
