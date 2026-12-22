// Test wersji webowej w prawdziwym Chromium: node tests/web.mjs <folder z muzyką> (po tools/build-web.mjs)
import { chromium } from 'playwright-core'; import http from 'http'; import fs from 'fs'; import path from 'path'; import os from 'os';
const music = process.argv[2], root = path.resolve('dist-web'), T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); if (!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f)); }).listen(0, '127.0.0.1');
await new Promise(r => srv.on('listening', r)); const url = `http://127.0.0.1:${srv.address().port}/`, w = ms => new Promise(r => setTimeout(r, ms));
let bad = 0; const ok = (n, v) => { console.log((v ? 'OK   ' : 'BLAD ') + n); if (!v) bad++; }; fs.mkdirSync('shots', { recursive: true });
const c = await chromium.launchPersistentContext(fs.mkdtempSync(path.join(os.tmpdir(), 'mw-')), { executablePath: process.env.CHROMIUM_PATH || undefined, channel: process.env.CHROMIUM_PATH ? undefined : 'chrome', headless: true, viewport: { width: 1180, height: 760 }, args: ['--autoplay-policy=user-gesture-required', '--no-sandbox'], locale: 'pl-PL' });
const files = fs.readdirSync(music).map(n => [n, fs.readFileSync(path.join(music, n)).toString('base64')]), errs = [];
await c.route(u => u.origin !== new URL(url).origin, r => r.abort());
// prawdziwy uchwyt folderu (prywatny dysk przeglądarki) zamiast okna wyboru, którego test nie kliknie
await c.addInitScript(() => { window.showDirectoryPicker = async () => (await navigator.storage.getDirectory()).getDirectoryHandle('Moja muzyka', { create: true }); });
const pg = await c.newPage(); pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED|404/.test(m.text())) errs.push(m.text()); });
await pg.goto(url); await pg.evaluate(async l => { const d = await (await navigator.storage.getDirectory()).getDirectoryHandle('Moja muzyka', { create: true }); for (const [n, b] of l) { const s = await (await d.getFileHandle(n, { create: true })).createWritable(); await s.write(Uint8Array.from(atob(b), x => x.charCodeAt(0))); await s.close(); } }, files);
ok('dziewięć serwisów', await pg.locator('.sv').count() === 9); ok('bez przycisków okna programu', await pg.locator('[data-a=alt],[data-a=wipe],[data-a=mini]').count() === 0); await pg.screenshot({ path: 'shots/web-serwisy.png' });
const [pop] = await Promise.all([c.waitForEvent('page'), pg.click('.go[data-id=spotify]')]); ok('serwis w nowej karcie', !!pop); await pop.close();
await pg.click('[data-k=trk]'); await pg.click('.empty [data-a=add]'); await pg.waitForFunction(() => document.querySelectorAll('#grid .st').length === 4, null, { timeout: 20000 }).catch(() => {});
ok('biblioteka z folderu', await pg.locator('#grid .st').count() === 4);
for (let i = 0; i < 4; i++) { await pg.locator('.st').nth(i).click(); await w(2000); const t = await pg.evaluate(() => [document.querySelector('.now b').textContent, document.querySelector('#a').textContent, document.querySelector('#toast').hidden]); ok('odtwarzanie ' + t, t[1] !== '0:00' && t[2]); }
await pg.locator('.st', { hasText: 'Test mp3' }).click(); await w(1800); await pg.click('[data-a=lyr]'); await w(1200); ok('tekst z pliku LRC', /pierwsza|druga|trzecia/.test(await pg.locator('.lyr .on').textContent().catch(() => ''))); await pg.keyboard.press('Escape');
await pg.locator('[data-a=addl]').nth(0).click(); await pg.fill('#nln', 'Lista'); await pg.press('#nln', 'Enter'); await pg.click('[data-k=lst]'); await pg.click('[data-a=grp]');
const [d] = await Promise.all([pg.waitForEvent('download'), pg.click('[data-a=exp]')]); const m3 = path.join(os.tmpdir(), 'l.m3u8'); await d.saveAs(m3); ok('eksport M3U', /Moja muzyka\/\d\.\w+/.test(fs.readFileSync(m3, 'utf8')));
await pg.click('[data-a=back]'); const [fc] = await Promise.all([pg.waitForEvent('filechooser'), pg.click('[data-a=imp]')]); await fc.setFiles(m3); await w(800); ok('import M3U', await pg.locator('[data-a=grp]').count() === 2);
await pg.click('[data-k=trk]'); await pg.screenshot({ path: 'shots/web-utwory.png' });
await pg.reload(); await w(1500); ok('biblioteka po ponownym otwarciu', await pg.locator('#grid .st').count() === 4); await pg.locator('.st').first().click(); await w(1800); ok('granie po ponownym otwarciu', await pg.evaluate(() => document.querySelector('#a').textContent !== '0:00'));
// telefon: bez wyboru folderu, pojedyncze pliki
const ph = await c.browser()?.newPage() || await c.newPage(); await ph.addInitScript(() => { delete window.showDirectoryPicker; window.showDirectoryPicker = undefined; Object.defineProperty(navigator, 'userAgent', { get: () => 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)' }); indexedDB.deleteDatabase('paker-music'); }); await ph.setViewportSize({ width: 390, height: 844 }); ph.on('pageerror', e => errs.push(e.message));
await ph.goto(url); await ph.evaluate(() => { localStorage.clear(); localStorage.setItem('mu-tab', '"trk"'); }); await ph.reload(); await w(900); await ph.screenshot({ path: 'shots/web-telefon-pusto.png' });
ok('telefon: tylko „Dodaj pliki”', await ph.locator('.empty [data-a=files]').count() === 1 && await ph.locator('.empty [data-a=add]').count() === 0);
const [f2] = await Promise.all([ph.waitForEvent('filechooser'), ph.click('.empty [data-a=files]')]); await f2.setFiles(fs.readdirSync(music).map(n => path.join(music, n))); await w(2500); ok('telefon: pliki dodane', await ph.locator('#grid .st').count() === 4);
await ph.locator('.st').first().click(); await w(1800); ok('telefon: gra', await ph.evaluate(() => document.querySelector('#a').textContent !== '0:00')); await ph.screenshot({ path: 'shots/web-telefon.png' }); await ph.click('[data-k=svc]'); await w(300); await ph.screenshot({ path: 'shots/web-telefon-serwisy.png' });
ok('bez przewijania strony w bok', await ph.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
ok('bez błędów strony ' + errs.join(' | '), !errs.length);
await c.close(); srv.close(); console.log(bad ? 'NIEUDANE: ' + bad : 'WSZYSTKO OK'); process.exit(bad ? 1 : 0);
