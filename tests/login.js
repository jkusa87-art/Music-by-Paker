// Test drogi logowania w prawdziwym oknie Electrona, na lokalnym serwerze udającym serwisy (bez kont i bez internetu).
// Uruchomienie: desktop/node_modules/electron/dist/electron tests/login.js
const { app, BrowserWindow, session } = require('electron'), https = require('https'), fs = require('fs'), os = require('os'), path = require('path'), { execFileSync } = require('child_process');
const { guard } = require('../desktop/guard');
const d = fs.mkdtempSync(path.join(os.tmpdir(), 'mu-')); app.setPath('userData', path.join(d, 'u'));
execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '2', '-subj', '/CN=test', '-keyout', d + '/k', '-out', d + '/c'], { stdio: 'ignore' });
const PORT = 38443;
app.commandLine.appendSwitch('host-resolver-rules', `MAP * 127.0.0.1:${PORT}`); app.commandLine.appendSwitch('ignore-certificate-errors'); app.commandLine.appendSwitch('no-proxy-server');
const GO = {
  'accounts.google.com/ServiceLogin': 'https://accounts.youtube.com/accounts/SetSID',
  'accounts.youtube.com/accounts/SetSID': 'https://accounts.google.pl/accounts/SetSID',
  'accounts.google.pl/accounts/SetSID': 'https://music.youtube.com/zalogowany',
  'accounts.google.com/zle': 'https://accounts.google.evil.example/x',
};
const srv = https.createServer({ key: fs.readFileSync(d + '/k'), cert: fs.readFileSync(d + '/c') }, (q, r) => {
  const to = GO[q.headers.host + q.url]; if (to) { r.writeHead(302, { Location: to }); return r.end(); }
  r.setHeader('Content-Type', 'text/html');
  r.end(q.url === '/powrot' ? '<script>opener&&opener.postMessage("token","*");close()</script>' : '<script>addEventListener("message",e=>{window.wynik=e.data})</script>strona');
});
const wait = ms => new Promise(r => setTimeout(r, ms)); let bad = 0;
const ok = (n, v) => { console.log((v ? 'OK   ' : 'BLAD ') + n); if (!v) bad++; };
async function until(f) { for (let i = 0; i < 40; i++) { if (await f()) return true; await wait(100); } return false; }
app.on('window-all-closed', () => {});
app.whenReady().then(async () => {
  await new Promise(r => srv.listen(PORT, '127.0.0.1', r));
  const ext = [], mk = async (id, url) => { const w = new BrowserWindow({ show: false, webPreferences: { partition: id, sandbox: true } }); guard(w.webContents, id, u => ext.push(u)); await w.loadURL(url); return w; };
  const js = (w, c) => w.webContents.executeJavaScript(c, true).catch(() => null), kids = w => BrowserWindow.getAllWindows().filter(x => x !== w);
  let w = await mk('ytmusic', 'https://music.youtube.com/');
  await js(w, 'void(location.href="https://accounts.google.com/ServiceLogin")');
  ok('Google wraca przez accounts.google.pl', await until(() => w.webContents.getURL() === 'https://music.youtube.com/zalogowany'));
  await js(w, 'void(location.href="https://accounts.google.com/zle")'); await wait(1000);
  ok('obcy adres zatrzymany', !w.webContents.getURL().includes('evil')); w.destroy();

  w = await mk('soundcloud', 'https://soundcloud.com/');
  await js(w, 'void window.open("https://secure.soundcloud.com/powrot","a","width=500,height=600")');
  ok('okienko serwisu oddaje wynik', await until(async () => await js(w, 'window.wynik') === 'token'));
  ok('strona główna została na miejscu', w.webContents.getURL() === 'https://soundcloud.com/');
  await js(w, 'window.wynik=0;window.p=window.open("","b","width=500,height=600");setTimeout(()=>{p.location="https://secure.soundcloud.com/powrot"},300);0');
  ok('puste okienko z późniejszym adresem', await until(async () => await js(w, 'window.wynik') === 'token'));
  await js(w, 'window.p=window.open("","c","width=500,height=600");setTimeout(()=>{p.location="https://evil.example/"},300);0'); await wait(1500);
  ok('puste okienko nie przejdzie na obcy adres', kids(w).every(x => !x.webContents.getURL().includes('evil'))); kids(w).forEach(x => x.destroy());
  await js(w, 'void window.open("https://evil.example/","d","width=500,height=600")'); await wait(500);
  ok('obce okienko trafia do przeglądarki', kids(w).length === 0 && ext.length === 1);
  await js(w, 'void window.open("https://soundcloud.com/inna")');
  ok('zwykły link zostaje w oknie', await until(() => w.webContents.getURL().endsWith('/inna')) && kids(w).length === 0);
  ok('strona pyta przed wyjściem', await js(w, 'addEventListener("beforeunload",e=>{e.preventDefault();e.returnValue="x"});true')); w.close();
  ok('X zamyka okno mimo pytania strony', await until(() => w.isDestroyed()));

  // blokada reklam: sesja główna (pełna) i sesja innego serwisu (filtr sieciowy), z wyłącznikiem
  const { AdBlock } = require('../desktop/adblock'), A = session.fromPartition('ad-a'), C = session.fromPartition('ad-c');
  const ads = new AdBlock({ file: path.join(d, 'brak.bin'), main: A, enabled: true, fetcher: () => Promise.reject(new Error('bez internetu')) }); await ads.start(); ads.attach(C);
  for (const [n, id] of [['YouTube Music', 'ad-a'], ['inny serwis', 'ad-c']]) {
    const x = new BrowserWindow({ show: false, webPreferences: { partition: id, sandbox: true } }); await x.loadURL('https://music.youtube.com/');
    const load = h => js(x, `new Promise(r=>{fetch("https://${h}/a.js",{mode:"no-cors"}).then(()=>r("przeszło"),()=>r("zatrzymane"))})`);
    ads.set(true); ok(n + ': reklama zatrzymana', await load('ad.doubleclick.net') === 'zatrzymane'); ok(n + ': zwykły adres działa', await load('i.ytimg.com') === 'przeszło');
    ads.set(false); ok(n + ': wyłącznik działa', await load('ad.doubleclick.net') === 'przeszło'); x.destroy();
  }
  console.log(bad ? 'NIEUDANE: ' + bad : 'Logowanie: OK'); app.exit(bad ? 1 : 0);
}).catch(e => { console.error(e); app.exit(1); });
