// Prawdziwy Audius w zbudowanej wersji webowej: node tests/audius.mjs. Sprawdza, czy utwór naprawdę gra i czy dźwięk przechodzi przez korektor.
import { chromium } from 'playwright-core'; import http from 'http'; import fs from 'fs'; import path from 'path';
const root = path.resolve('dist-web'), T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp' };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); if (!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f)); }).listen(0, '127.0.0.1');
await new Promise(r => srv.on('listening', r)); const w = ms => new Promise(r => setTimeout(r, ms)); fs.mkdirSync('shots', { recursive: true });
// serwer Audius bywa niedostępny: wtedy to tylko informacja, a nie błąd programu
const up = await fetch('https://api.audius.co/v1/tracks/trending?limit=1&app_name=PakerMusic', { signal: AbortSignal.timeout(20000) }).then(r => r.status).catch(e => String(e));
if (up !== 200) { console.log('::warning::Audius nie odpowiada: ' + up); process.exit(0); }
const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, channel: process.env.CHROMIUM_PATH ? undefined : 'chrome', headless: true, args: ['--no-sandbox'] });
const pg = await b.newPage({ viewport: { width: 1180, height: 760 }, locale: 'pl-PL' }); pg.on('console', m => { if (m.type() === 'error') console.log('KONSOLA ' + m.text()); });
// podsłuch: miernik na każdym wyjściu (zwykłym i pogłosu), żeby odróżnić grający zegar od ciszy
await pg.addInitScript(() => { window.mierniki = []; const old = AudioNode.prototype.connect; AudioNode.prototype.connect = function (d, ...a) { if (d instanceof AudioDestinationNode) { const m = this.context.createAnalyser(); window.mierniki.push(m); old.call(this, m); } return old.call(this, d, ...a); }; });
await pg.goto(`http://127.0.0.1:${srv.address().port}/`); await pg.click('[data-k=net]'); await pg.waitForSelector('#grid .st', { timeout: 30000 });
let bad = 0; const ok = (n, v) => { console.log((v ? 'OK   ' : 'BLAD ') + n); if (!v) bad++; }; ok('popularne: ' + await pg.textContent('#cnt'), true);
await pg.locator('.st').first().click(); let loud = 0; for (let i = 0; i < 40 && loud < 0.005; i++) { await w(500); loud = Math.max(loud, await pg.evaluate(() => { const a = new Float32Array(2048); return Math.max(0, ...window.mierniki.map(m => { m.getFloatTimeDomainData(a); return Math.max(...a.map(Math.abs)); })); })); }
await w(2500); ok('gra i słychać, poziom ' + loud.toFixed(3) + ', czas ' + await pg.textContent('#a'), loud >= 0.005 && await pg.textContent('#a') !== '0:00');
ok('okładka', await pg.evaluate(() => { const i = document.querySelector('#player img'); return !i || i.naturalWidth > 0; })); await pg.screenshot({ path: 'shots/audius-prawdziwy.png' });
await pg.fill('#q', 'lofi'); await w(5000); ok('szukanie: ' + await pg.textContent('#cnt'), await pg.locator('#grid .st').count() > 0);
// podcasty: prawdziwy katalog, gdy robot już go ułożył; pojedynczy serwer może nie odpowiadać
if (await fetch('https://raw.githubusercontent.com/jkusa87-art/jkusa87-art.github.io/podcasty/pl.json').then(r => r.ok).catch(() => false)) {
  await pg.click('[data-k=pod]'); await pg.waitForSelector('#grid .st', { timeout: 30000 }); ok('podcasty po polsku: ' + await pg.textContent('#cnt'), true); await pg.screenshot({ path: 'shots/podcasty-prawdziwe.png' }); let gra = 0;
  for (let i = 0; i < 6; i++) { await pg.locator('#grid .st').nth(i).click(); await pg.locator('#grid .st').first().click(); await w(7000); const t = await pg.textContent('#a'); if (t !== '0:00') gra++; console.log('INFO ' + await pg.textContent('.now .np') + ' ' + t); await pg.click('[data-a=back]'); }
  ok('podcasty grają: ' + gra + ' z 6', gra >= 4);
} else console.log('::warning::Katalog podcastów jeszcze nie powstał');
await b.close(); srv.close(); process.exit(bad ? 1 : 0);
