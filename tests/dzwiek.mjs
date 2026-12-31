// Dźwięk, kolejka, pełny ekran i statystyki w prawdziwym Chromium: node tests/dzwiek.mjs (po tools/build-web.mjs, wymaga ffmpeg)
import { chromium } from 'playwright-core'; import { execFileSync } from 'child_process'; import http from 'http'; import fs from 'fs'; import path from 'path'; import os from 'os';
const root = path.resolve('dist-web'), T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp' }, d = fs.mkdtempSync(path.join(os.tmpdir(), 'md-')), w = ms => new Promise(r => setTimeout(r, ms));
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); if (!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0, '127.0.0.1');
await new Promise(r => srv.on('listening', r)); const url = `http://127.0.0.1:${srv.address().port}/`;
let bad = 0; const ok = (n, v) => { console.log((v ? 'OK   ' : 'BLAD ') + n); if (!v) bad++; }; fs.mkdirSync('shots', { recursive: true });
// pięć utworów po 12 s z okładkami; pierwszy 24 bit / 96 kHz i z tekstem
const N = ['Światła miasta', 'Deszczowy poranek', 'Ostatni pociąg', 'Północny wiatr', 'Złota godzina'], C = ['c0392b,1b2a6b', '1f7a8c,022b3a', 'e08e0b,5b1a18', '3a5a40,dad7cd', '7b2cbf,ff9e00'];
N.forEach((n, i) => {
  const [a, b] = C[i].split(','), e = i ? 'mp3' : 'flac';
  execFileSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', `gradients=s=300x300:c0=0x${a}:c1=0x${b}:n=2:d=1`, '-frames:v', '1', `${d}/c.png`, '-y']);
  execFileSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', `sine=frequency=${220 + 60 * i}:duration=12:sample_rate=${i ? 44100 : 96000}`, '-i', `${d}/c.png`, '-map', '0', '-map', '1', '-disposition:v', 'attached_pic', ...(i ? ['-b:a', '320k'] : ['-sample_fmt', 's32', '-c:v', 'copy']), '-metadata', 'title=' + n, '-metadata', 'artist=Zespół Próbny', '-metadata', 'album=Album ' + (i + 1), `${d}/${i}.${e}`]);
});
fs.unlinkSync(d + '/c.png'); fs.writeFileSync(d + '/0.lrc', ['Pierwsza linia tekstu', 'Druga linia, trochę dłuższa od pierwszej', 'Trzecia linia', 'Czwarta linia', 'Piąta linia', 'Szósta linia'].map((x, i) => `[00:0${i * 1.5}]${x}`).join('\n').replace(/\[00:0(\d)(\.\d)?\]/g, (m, a, b) => `[00:0${a}${b || '.0'}0]`));
const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, channel: process.env.CHROMIUM_PATH ? undefined : 'chrome', headless: true, args: ['--autoplay-policy=user-gesture-required'] }), errs = [];
async function open(vp, theme, lang) {
  const c = await b.newContext({ viewport: vp, locale: lang || 'pl-PL', colorScheme: theme }); await c.route(u => u.origin !== new URL(url).origin && u.protocol !== 'blob:', r => r.abort()); await c.addInitScript(() => { window.showDirectoryPicker = undefined; });
  const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED|404/.test(m.text())) errs.push(m.text()); }); await p.goto(url); await p.click('[data-k=trk]');
  const [f] = await Promise.all([p.waitForEvent('filechooser'), p.click('.empty [data-a=files]')]); await f.setFiles(fs.readdirSync(d).map(n => path.join(d, n))); await p.waitForFunction(() => document.querySelector('#cnt').textContent === '5', null, { timeout: 15000 }); return p;
}
const p = await open({ width: 1100, height: 720 }, 'dark'), song = () => p.textContent('.now b'), q = () => p.locator('.qt b').allTextContents(), tile = n => p.locator('#grid .st', { hasText: n });
/* tor dźwięku policzony próbka po próbce */
const m = await p.evaluate(async () => {
  const S = window.PakerSound, run = async (amp, set, sec = 2) => { const c = new OfflineAudioContext(2, 48000 * sec, 48000), h = new S.Chain(c), o = c.createOscillator(), g = c.createGain(); o.frequency.value = 1000; g.gain.value = amp; o.connect(g).connect(h.pre); o.start(); o.stop(1); set(h); const x = (await c.startRendering()).getChannelData(0), rms = (a, z) => { let s = 0; for (let i = Math.round(a * 48000); i < Math.round(z * 48000); i++) s += x[i] * x[i]; return Math.sqrt(s / ((z - a) * 48000)); }; return { on: 20 * Math.log10(rms(0.6, 0.95) / (amp / Math.SQRT2)), after: rms(1.1, 1.4), max: x.reduce((a, v) => Math.max(a, Math.abs(v)), 0) }; };
  const eq = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0]; return { flat: await run(0.5, h => h.eq(eq)), quiet: await run(0.02, h => h.night(true)), loud: await run(0.9, h => h.night(true)), hall: await run(0.5, h => h.reverb(0.6)), boost: await run(0.9, h => { h.eq(eq.map((_, i) => (i === 5 ? 12 : 0))); }) };
});
console.log(JSON.stringify(m)); ok('bez efektów dźwięk się nie zmienia', Math.abs(m.flat.on) < 0.1 && m.flat.after < 1e-4); ok('tryb nocny: ciche głośniej niż głośne', m.quiet.on - m.loud.on > 8); ok('tryb nocny nie przesterowuje', m.loud.max <= 1); ok('pogłos wybrzmiewa', m.hall.after > 0.005 && m.hall.max <= 1); ok('korektor nie przesterowuje', m.boost.max <= 1.01);
/* granie i jakość */
await tile(N[0]).click(); await p.waitForFunction(() => /24 bit/.test(document.querySelector('#player .ql').textContent), null, { timeout: 5000 }).catch(() => {}); ok('jakość pliku: ' + await p.textContent('#player .ql'), await p.textContent('#player .ql') === 'FLAC 24 bit / 96 kHz'); await p.screenshot({ path: 'shots/n-utwory.png' });
/* pełny ekran */
await p.click('#player .logo.big'); await w(2600); ok('pełny ekran z tekstem, który idzie za muzyką', /linia/.test(await p.locator('.full .lyr .on').textContent().catch(() => ''))); ok('kolory z okładki', /hsl/.test(await p.evaluate(() => document.querySelector('.full').style.getPropertyValue('--c1')))); await p.screenshot({ path: 'shots/n-pelny.png' });
await p.click('.full [data-a=next]'); await w(900); ok('pełny ekran idzie za utworem', await p.textContent('.fcov h2') === await song()); await p.screenshot({ path: 'shots/n-pelny-bez-tekstu.png' }); await p.keyboard.press('Escape');
/* kolejka */
const add = async (n, a) => { await tile(n).locator('[data-a=addl]').click(); await p.click(`[data-a=${a}]`); }; await tile(N[1]).click(); await p.click('#player [data-a=que]'); const q0 = await q();
await p.locator('[data-a=qdn]').first().click(); const q1 = await q(); ok('niżej w kolejce', q1[1] === q0[2] && q1[2] === q0[1] && q1[0] === q0[0]);
{ const g = p.locator('.qi:not(.on) .grip'), n = await g.count(), a = await g.nth(n - 1).boundingBox(), z = await g.nth(0).boundingBox(); await p.mouse.move(a.x + 9, a.y + 9); await p.mouse.down(); await p.mouse.move(z.x + 9, z.y + 30, { steps: 5 }); await p.mouse.move(z.x + 9, z.y - 4, { steps: 5 }); await p.mouse.up(); await w(200); const q2 = await q(); ok('przeciągnięcie na początek', q2[1] === q1[q1.length - 1] && q2.length === q1.length); }
await p.screenshot({ path: 'shots/n-kolejka.png' }); const q3 = await q(); await p.locator('[data-a=qrm]').first().click(); ok('usunięcie z kolejki', String(await q()) === String(q3.filter((_, i) => i !== 1))); await p.keyboard.press('Escape');
await add(N[4], 'qnext'); await add(N[0], 'qlast'); await p.click('#player [data-a=que]'); const q4 = await q(); ok('następny i na koniec', q4[1] === N[4] && q4[q4.length - 1] === N[0]);
await p.click('[data-a=qlist]'); await p.fill('#nln', 'Z kolejki'); await p.press('#nln', 'Enter'); await p.click('[data-k=lst]'); ok('kolejka zapisana jako lista', await p.locator('[data-a=grp]').count() === 1); await p.click('[data-k=trk]'); await p.click('#player [data-a=next]'); await w(400); ok('gra dodany utwór', await song() === N[4]);
/* dźwięk */
await p.click('#player [data-a=eq]'); await p.screenshot({ path: 'shots/n-dzwiek.png' }); await p.click('[data-a=mood][data-i="1"]'); ok('znacznik włączonego efektu', await p.locator('#player [data-a=eq].on').count() === 1);
const pos = () => p.evaluate(() => document.querySelector('#sk').value * 12 / 1000); { const a = await pos(); await w(2000); const r = (await pos() - a) / 2; ok('wolniejsze tempo: ' + r.toFixed(2), r > 0.72 && r < 0.98); }
const [pf] = await Promise.all([p.waitForEvent('filechooser'), p.click('[data-a=prof]')]); await pf.setFiles({ name: 'Moje słuchawki.txt', mimeType: 'text/plain', buffer: Buffer.from('Preamp: -6.2 dB\nFilter 1: ON LSC Fc 105 Hz Gain 5.5 dB Q 0.70\nFilter 2: ON PK Fc 2000 Hz Gain -3.0 dB Q 1.40') }); await w(300); ok('profil słuchawek', +(await p.inputValue('[data-eq="6"]')) < -2);
await p.locator('.sbody').evaluate(e => { e.scrollTop = 9999; }); await p.check('#fxn'); await p.screenshot({ path: 'shots/n-dzwiek2.png' }); await p.click('[data-a=mood][data-i="0"]');
/* płynne przejście: oba utwory grają naraz, a potem zostaje jeden */
await p.locator('#fxb').fill('3'); await p.keyboard.press('Escape'); await tile(N[2]).click(); await w(300); const was = await song(); await p.locator('#sk').evaluate(e => { e.value = 700; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); });
await p.waitForFunction(x => document.querySelector('.now b').textContent !== x, was, { timeout: 6000 }).catch(() => {}); await w(400); const s2 = await song(), t2 = await pos(); ok('płynne przejście przed końcem: ' + was + ' → ' + s2, s2 !== was && t2 < 2.5); await w(4500); ok('po przejściu gra dalej ten sam utwór', await song() === s2 && await pos() > t2 + 3);
/* statystyki: połowa z 12 s */
await w(1500); await p.click('[data-a=stat]'); ok('najczęściej słuchane', await p.locator('.tp').count() >= 1); await p.screenshot({ path: 'shots/n-statystyki.png' }); await p.keyboard.press('Escape');
/* telefon, jasny motyw i długie tłumaczenia */
for (const [n, vp, th, lg] of [['tel', { width: 360, height: 740 }, 'light', 'de-DE'], ['tel390', { width: 390, height: 780 }, 'dark', 'pl-PL'], ['bok', { width: 780, height: 360 }, 'dark', 'pl-PL']]) {
  const t = await open(vp, th, lg); await t.locator('#grid .st').nth(1).click(); await w(600); await t.screenshot({ path: `shots/n-${n}-utwory.png` });
  ok(n + ': odtwarzacz się mieści', await t.evaluate(() => [...document.querySelectorAll('#player button, #bar button')].filter(x => x.offsetParent).every(x => { const r = x.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth + 1; })));
  ok(n + ': przyciski w jednym rzędzie', await t.evaluate(() => new Set([...document.querySelectorAll('#player .ic')].filter(x => x.offsetParent).map(x => { const r = x.getBoundingClientRect(); return Math.round((r.top + r.bottom) / 20); })).size) === 1);
  for (const a of ['que', 'eq', 'full']) { await t.click(`#player [data-a=${a}]`); await w(700); await t.screenshot({ path: `shots/n-${n}-${a}.png` }); ok(`${n}: ${a} bez wychodzenia poza ekran`, await t.evaluate(() => { const x = document.querySelector('#dlg .box'), r = x.getBoundingClientRect(); return r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1 && x.scrollWidth <= x.clientWidth + 1; })); await t.keyboard.press('Escape'); }
  await t.context().close();
}
ok('bez błędów strony ' + errs.join(' | '), !errs.length); await b.close(); srv.close(); fs.rmSync(d, { recursive: true }); console.log(bad ? 'NIEUDANE: ' + bad : 'WSZYSTKO OK'); process.exit(bad ? 1 : 0);
