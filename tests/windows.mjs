// Test zbudowanego programu: node tests/windows.mjs <ścieżka do exe> <folder z muzyką>
import { chromium } from 'playwright-core'; import { spawn } from 'child_process'; import fs from 'fs'; import os from 'os'; import path from 'path';
const [exe, music] = process.argv.slice(2), ud = fs.mkdtempSync(path.join(os.tmpdir(), 'mu-')), w = ms => new Promise(r => setTimeout(r, ms));
fs.writeFileSync(path.join(ud, 'library.json'), JSON.stringify({ folders: [path.resolve(music)], tracks: [] })); fs.mkdirSync('shots', { recursive: true });
const p = spawn(exe, ['--remote-debugging-port=9333', '--user-data-dir=' + ud, ...(process.platform === 'linux' ? ['--no-sandbox'] : [])], { stdio: 'inherit' });
let bad = 0; const ok = (n, v) => { console.log((v ? 'OK   ' : 'BLAD ') + n); if (!v) bad++; }, info = (n, v) => console.log('INFO ' + n + ': ' + JSON.stringify(v));
let b; for (let i = 0; i < 40 && !b; i++) { await w(1000); b = await chromium.connectOverCDP('http://127.0.0.1:9333').catch(() => null); }
const c = b.contexts()[0]; let pg; for (let i = 0; i < 20 && !pg; i++) { pg = c.pages().find(x => x.url().startsWith('paker-app')); await w(500); }
await w(3000); ok('informacja o połączeniu programów', await pg.locator('#dlg .box.joined [data-a=next74]').isVisible()); await pg.screenshot({ path: 'shots/polaczenie.png' }); await pg.click('#dlg .rowb [data-a=close]'); await pg.click('[data-k=trk]'); await w(800);
ok('biblioteka', +(await pg.textContent('#cnt')) === 4);
for (let i = 0; i < 4; i++) { await pg.locator('.st').nth(i).click(); await w(2500); const t = await pg.evaluate(() => [document.querySelector('.now b').textContent, document.querySelector('#a').textContent, document.querySelector('#toast').hidden]); ok('odtwarzanie ' + t, t[1] !== '0:00' && t[2]); }
await pg.screenshot({ path: 'shots/utwory.png' });
await pg.click('[data-a=mini]'); await w(1200); ok('mini', await pg.evaluate(() => innerWidth) < 600); await pg.click('[data-a=mini]'); await w(1200); ok('powrót', await pg.evaluate(() => innerWidth) > 800);
// listy odtwarzania i teksty
await pg.locator('[data-a=addl]').nth(1).click(); await pg.fill('#nln', 'Moja lista'); await pg.press('#nln', 'Enter'); await w(400);
await pg.locator('[data-a=addl]').nth(0).click(); await pg.click('[data-a=putl]'); await w(400);
await pg.click('[data-k=lst]'); await w(400); ok('lista utworzona', await pg.locator('[data-a=grp]').count() === 1); await pg.click('[data-a=grp]'); await w(400);
ok('dwa utwory na liście w kolejności dodania', String(await pg.locator('#grid .st b').allTextContents()) === 'Test m4a,Test flac');
await pg.screenshot({ path: 'shots/lista.png' }); await pg.locator('[data-a=rml]').first().click(); await w(300); ok('usunięcie z listy', await pg.locator('#grid .st').count() === 1);
await pg.click('[data-k=trk]'); await w(300); await pg.locator('.st', { hasText: 'Test mp3' }).click(); await w(2500); await pg.click('[data-a=lyr]'); await w(1500);
ok('tekst podąża za muzyką', /druga|trzecia/.test(await pg.locator('.lyr .on').textContent().catch(() => ''))); await pg.screenshot({ path: 'shots/tekst.png' }); await pg.keyboard.press('Escape');
await pg.click('[data-a=about]'); await w(300); await pg.keyboard.press('Escape'); await pg.click('#paker-settings'); await pg.locator('.ps-t').nth(1).click(); await w(300); ok('ustawienia programu: blokada reklam włączona', await pg.locator('[data-pset=ad]').isChecked()); info('zasobnik', await pg.locator('[data-pset=tr]').count()); await pg.screenshot({ path: 'shots/ustawienia.png' }); await pg.keyboard.press('Escape'); await pg.click('[data-a=about]'); await w(300); await pg.screenshot({ path: 'shots/oprogramie.png' }); await pg.keyboard.press('Escape');
await w(20000); const inf = await pg.evaluate(() => window.paker.info()); info('serwisy', inf.services); info('ikony', Object.keys(inf.icons));
await pg.click('[data-k=svc]'); await w(1000); ok('dziewięć serwisów', await pg.locator('.sc').count() === 9);
ok('ikony się wyświetlają', await pg.evaluate(() => [...document.querySelectorAll('.sc img')].every(i => i.complete && i.naturalWidth > 0)));
await pg.evaluate(() => { document.documentElement.dataset.theme = 'dark'; }); await w(400); await pg.screenshot({ path: 'shots/serwisy.png' }); await pg.evaluate(() => { document.documentElement.dataset.theme = 'light'; }); await w(400); await pg.screenshot({ path: 'shots/serwisy-jasny.png' });
 await pg.click('.sc[data-id=ytmusic]'); await w(3000);
const y = c.pages().find(x => x.url().includes('youtube.com')); ok('YouTube Music w oknie programu', !!y); if (y) { info('adres', y.url().split('?')[0]); await y.screenshot({ path: 'shots/ytmusic.png' }).catch(() => {}); info('Widevine', await y.evaluate(async () => { try { const a = await navigator.requestMediaKeySystemAccess('com.widevine.alpha', [{ initDataTypes: ['cenc'], audioCapabilities: [{ contentType: 'audio/mp4;codecs="mp4a.40.2"' }] }]); await a.createMediaKeys(); return 'dostępny'; } catch (e) { return e.name; } }).catch(e => e.message)); }
await b.close().catch(() => {}); p.kill(); console.log(bad ? 'NIEUDANE: ' + bad : 'WSZYSTKO OK'); process.exit(bad ? 1 : 0);
