// Test zbudowanego programu: node tests/windows.mjs <ścieżka do exe> <folder z muzyką>
import { chromium } from 'playwright-core'; import { spawn } from 'child_process'; import fs from 'fs'; import os from 'os'; import path from 'path';
const [exe, music] = process.argv.slice(2), ud = fs.mkdtempSync(path.join(os.tmpdir(), 'mu-')), w = ms => new Promise(r => setTimeout(r, ms));
fs.writeFileSync(path.join(ud, 'library.json'), JSON.stringify({ folders: [path.resolve(music)], tracks: [] })); fs.mkdirSync('shots', { recursive: true });
const p = spawn(exe, ['--remote-debugging-port=9333', '--user-data-dir=' + ud, ...(process.platform === 'linux' ? ['--no-sandbox'] : [])], { stdio: 'inherit' });
let bad = 0; const ok = (n, v) => { console.log((v ? 'OK   ' : 'BLAD ') + n); if (!v) bad++; }, info = (n, v) => console.log('INFO ' + n + ': ' + JSON.stringify(v));
let b; for (let i = 0; i < 40 && !b; i++) { await w(1000); b = await chromium.connectOverCDP('http://127.0.0.1:9333').catch(() => null); }
const c = b.contexts()[0]; let pg; for (let i = 0; i < 20 && !pg; i++) { pg = c.pages().find(x => x.url().startsWith('paker-app')); await w(500); }
await w(3000); await pg.click('[data-k=trk]'); await w(800);
ok('biblioteka', +(await pg.textContent('#cnt')) === 4);
for (let i = 0; i < 4; i++) { await pg.locator('.st').nth(i).click(); await w(2500); const t = await pg.evaluate(() => [document.querySelector('.now b').textContent, document.querySelector('#a').textContent, document.querySelector('#toast').hidden]); ok('odtwarzanie ' + t, t[1] !== '0:00' && t[2]); }
await pg.screenshot({ path: 'shots/utwory.png' });
await pg.click('[data-a=mini]'); await w(1200); ok('mini', await pg.evaluate(() => innerWidth) < 600); await pg.click('[data-a=mini]'); await w(1200); ok('powrót', await pg.evaluate(() => innerWidth) > 800);
await w(20000); info('serwisy', (await pg.evaluate(() => window.paker.info())).services);
await pg.click('[data-k=svc]'); await pg.click('.go[data-id=ytmusic]'); await w(15000);
const y = c.pages().find(x => x !== pg); ok('okno YouTube Music', !!y); if (y) { info('adres', y.url().split('?')[0]); await y.screenshot({ path: 'shots/ytmusic.png' }).catch(() => {}); info('Widevine', await y.evaluate(async () => { try { const a = await navigator.requestMediaKeySystemAccess('com.widevine.alpha', [{ initDataTypes: ['cenc'], audioCapabilities: [{ contentType: 'audio/mp4;codecs="mp4a.40.2"' }] }]); await a.createMediaKeys(); return 'dostępny'; } catch (e) { return e.name; } }).catch(e => e.message)); }
await b.close().catch(() => {}); p.kill(); console.log(bad ? 'NIEUDANE: ' + bad : 'WSZYSTKO OK'); process.exit(bad ? 1 : 0);
