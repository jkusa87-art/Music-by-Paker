'use strict';
/* Czytanie tagów: każdy obsługiwany format, kilka wersji ID3, APE, uszkodzone pliki. Uruchamia je test.js. */
const assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const T = require('../desktop/paker-tagi');
const czytaj = (b, o) => T.czytaj(b.length, async (od, ile) => b.slice(od, od + ile), o || { okladka: true });
module.exports = async function (L, d, cover) {
  const m = path.join(d, 'formaty'), png = fs.readFileSync(cover); fs.mkdirSync(m);
  const ff = (n, ...a) => execFileSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'sine=440:d=12:r=48000', ...a, '-metadata', 'title=Zażółć ♥', '-metadata', 'artist=AC/DC', '-metadata', 'album=Płyta', '-metadata', 'album_artist=Różni', '-metadata', 'track=7/12', '-metadata', 'disc=2', '-metadata', 'date=1999', path.join(m, n)]);
  const F = {
    'a.mp3': [['-b:a', '192k'], 'MP3'], 'a23.mp3': [['-id3v2_version', '3'], 'MP3'], 'vbr.mp3': [['-q:a', '4', '-write_xing', '0'], 'MP3'], 'a.flac': [['-sample_fmt', 's32', '-ar', '96000'], 'FLAC'], 'a.ogg': [['-c:a', 'libvorbis'], 'Ogg Vorbis'], 'a.opus': [['-c:a', 'libopus'], 'Opus'],
    'a.m4a': [['-c:a', 'aac'], 'AAC'], 'alac.m4a': [['-c:a', 'alac', '-sample_fmt', 's32p', '-ar', '96000'], 'ALAC'], 'kawalki.m4a': [['-c:a', 'aac', '-movflags', 'frag_keyframe+empty_moov', '-frag_duration', '2000000'], 'AAC'], 'a.aac': [['-c:a', 'aac'], 'AAC'], 'a.wav': [[], 'WAV'], 'duzy.wav': [['-rf64', 'always'], 'WAV']
  };
  for (const [n, [a]] of Object.entries(F)) ff(n, ...a);
  const l = await L.scan([m], [], path.join(d, 'c2')); assert.equal(l.length, Object.keys(F).length);
  for (const t of l) {
    const n = path.basename(t.path), q = await L.quality(t.path); assert.equal(q && q.codec, F[n][1], n); assert(Math.abs(t.dur - 12) <= 1, n + ': długość ' + t.dur);
    if (n === 'a.aac') continue; // ffmpeg nie zapisuje tu tagów
    assert.deepEqual([t.title, t.artist, t.album, t.no, t.year], ['Zażółć ♥', 'AC/DC', 'Płyta', 7, 1999], n); if (!n.endsWith('.wav')) assert.deepEqual([t.aartist, t.disc], ['Różni', 2], n);
  }
  assert.deepEqual(await L.quality(path.join(m, 'alac.m4a')), { codec: 'ALAC', lossless: true, bits: 24, rate: 96000, kbps: 0 }); assert.deepEqual(await L.quality(path.join(m, 'a.flac')), { codec: 'FLAC', lossless: true, bits: 24, rate: 96000, kbps: 0 });
  // ręcznie złożony ID3v2.3: cały tag „unsynchronised”, UTF-16, okładka ze złym typem, słowa z czasem
  const be = n => Buffer.from([n >>> 24, n >>> 16 & 255, n >>> 8 & 255, n & 255]), s7 = n => Buffer.from([n >> 21 & 127, n >> 14 & 127, n >> 7 & 127, n & 127]), B = (...a) => Buffer.concat(a.map(x => (typeof x === 'string' ? Buffer.from(x, 'latin1') : x)));
  const fr = (id, b) => B(id, be(b.length), '\0\0', b), body = B(fr('TIT2', B('\x01\xff\xfe', Buffer.from('Łąka', 'utf16le'))), fr('TPE1', B('\0AC/DC')), fr('APIC', B('\0JPG\0\x03\0', png)), fr('SYLT', B('\0pol\x02\x01\0', 'Raz\0', be(1000), 'Dwa\0', be(2500))));
  const un = []; for (let i = 0; i < body.length; i++) { un.push(body[i]); if (body[i] === 255 && (i + 1 === body.length || body[i + 1] >= 0xe0 || !body[i + 1])) un.push(0); }
  const mp3 = fs.readFileSync(path.join(m, 'vbr.mp3')), x = await czytaj(B('ID3\x03\0\x80', s7(un.length), Buffer.from(un), mp3.subarray(mp3.indexOf(Buffer.from([0xff, 0xfb])))));
  assert.equal(x.title, 'Łąka'); assert.equal(x.artist, 'AC/DC'); assert.equal(x.picture.type, 'image/png'); assert(png.equals(Buffer.from(x.picture.data))); assert.deepEqual(x.lyrics[0], { sync: [{ t: 1, x: 'Raz' }, { t: 2.5, x: 'Dwa' }] });
  // ucięte i popsute pliki: bez błędu i bez zawieszenia
  let los = 7; const r = n => (los = (los * 48271) % 2147483647) % n, start = Date.now();
  for (const n of Object.keys(F)) { const c = fs.readFileSync(path.join(m, n)).subarray(0, 300000); for (let i = 0; i < 40; i++) { const k = Buffer.from(c.subarray(0, i % 4 ? c.length : r(c.length))); for (let j = 0; j < 12 && k.length; j++) k[r(Math.min(k.length, j % 2 ? 400 : k.length))] = r(256); const w = await czytaj(k); assert(Number.isFinite(w.duration) && typeof w.title === 'string'); } }
  assert(Date.now() - start < 60000, 'za wolno na uszkodzonych plikach'); assert.equal((await czytaj(Buffer.alloc(0))).codec, '');
};
