/* Muzyka by Paker — komputer (Electron, wydanie castLabs z obsługą Widevine).
   Okno główne pokazuje wspólny interfejs (app/) i odtwarza własne pliki. Serwisy działają na własnych stronach:
   w osobnym oknie programu albo – gdy strona wymaga DRM, a program nie ma podpisu VMP – w oknie przeglądarki Edge. */
const electron = require('electron');
const { app, BrowserWindow, ipcMain, Menu, Tray, nativeImage, shell, session, protocol, dialog } = electron;
const fs = require('fs'), path = require('path');
const { Readable } = require('stream');
const { spawn } = require('child_process');
const S = require('./security'), L = require('./library'), { guard } = require('./guard'), { Icons } = require('./icons'), { AdBlock } = require('./adblock');
const ORIGIN = 'paker-app://app', APP_URL = ORIGIN + '/index.html', ROOT = path.join(__dirname, 'app');
protocol.registerSchemesAsPrivileged([{ scheme: 'paker-app', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }]);

let win = null, curLang = '', drmReady = false, mini = false, normal = null;
const sites = new Map(); let ads = null, icons = null, tray = null, quitting = false;
const trusted = e => win && !win.isDestroyed() && e.sender === win.webContents && e.senderFrame === win.webContents.mainFrame && e.senderFrame.url === APP_URL;
const send = (n, v) => { if (win && !win.isDestroyed()) win.webContents.send(n, v); };
const I = () => require('./app/i18n.js');
const lang = () => curLang || I().pick('', [app.getLocale()]);
const appTitle = () => I().APP_NAMES[lang()] || I().APP_NAMES.en;

/* ---------- pliki programu, utwory i okładki pod jednym adresem ---------- */
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.webp': 'image/webp' };
const covers = () => path.join(app.getPath('userData'), 'covers');
function sendFile(file, type, req) {
  let st; try { st = fs.statSync(file); } catch { return new Response(null, { status: 404 }); }
  if (!st.isFile()) return new Response(null, { status: 404 });
  const r = L.range(req.headers.get('range'), st.size);
  if (r === false) return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + st.size } });
  const h = { 'Content-Type': type, 'Accept-Ranges': 'bytes', 'Content-Length': String(r ? r.end - r.start + 1 : st.size), 'X-Content-Type-Options': 'nosniff' };
  if (r) h['Content-Range'] = `bytes ${r.start}-${r.end}/${st.size}`;
  return new Response(st.size ? Readable.toWeb(fs.createReadStream(file, r || {})) : null, { status: r ? 206 : 200, headers: h });
}
function serve(req) {
  const u = new URL(req.url); if (u.host !== 'app' || req.method !== 'GET') return new Response(null, { status: 404 });
  let m;
  if ((m = /^\/track\/([0-9a-f]{16})$/.exec(u.pathname))) { const t = byId.get(m[1]); return t ? sendFile(t.path, L.mime(t.path), req) : new Response(null, { status: 404 }); }
  if ((m = /^\/icon\/([a-z]+)$/.exec(u.pathname))) { const i = icons.read(m[1]); return i ? new Response(i.body, { headers: { 'Content-Type': i.type, 'X-Content-Type-Options': 'nosniff' } }) : new Response(null, { status: 404 }); }
  if ((m = /^\/cover\/([0-9a-f]{20})$/.exec(u.pathname))) return sendFile(path.join(covers(), m[1]), 'image/jpeg', req);
  if ((m = /^\/([a-z0-9.-]+)$/.exec(u.pathname)) && !m[1].includes('..') && TYPES[path.extname(m[1])]) return sendFile(path.join(ROOT, m[1]), TYPES[path.extname(m[1])], req);
  return new Response(null, { status: 404 });
}

/* ---------- biblioteka ---------- */
let lib = { folders: [], tracks: [] }, byId = new Map(), scanning = null, again = false;
const libFile = () => path.join(app.getPath('userData'), 'library.json');
const index = () => { byId = new Map(lib.tracks.map(t => [t.id, t])); };
function loadLib() {
  try { const o = JSON.parse(fs.readFileSync(libFile(), 'utf8')); if (Array.isArray(o.folders) && Array.isArray(o.tracks)) lib = { folders: o.folders.filter(f => typeof f === 'string'), tracks: o.tracks }; } catch { /* pierwsze uruchomienie */ }
  index();
}
function saveLib() { try { const f = libFile(); fs.writeFileSync(f + '.tmp', JSON.stringify(lib)); fs.renameSync(f + '.tmp', f); } catch { /* brak zapisu */ } }
const libView = () => ({ folders: lib.folders, tracks: lib.tracks.map(L.pub), scanning: !!scanning });
function rescan() {
  if (scanning) { again = true; return scanning; }
  scanning = (async () => {
    do {
      again = false; const folders = [...lib.folders];
      const tracks = await L.scan(folders, lib.tracks, covers(), (n, all) => send('scan', { n, all }));
      lib.tracks = tracks.filter(t => lib.folders.some(f => t.path.startsWith(f.endsWith(path.sep) ? f : f + path.sep)));
      index(); saveLib();
    } while (again);
  })().catch(() => {}).finally(() => { scanning = null; send('lib', libView()); });
  return scanning;
}

/* ---------- serwisy ---------- */
// Na Windows i macOS serwer licencji wymaga podpisu VMP (plik .sig obok programu). Linux go nie używa.
const signed = () => process.platform === 'linux' || fs.existsSync(process.execPath + '.sig');
const howOpen = id => (S.service(id).drm && !(drmReady && signed()) ? 'browser' : 'app');
function openBrowser(url) {
  const env = process.env, exe = process.platform === 'win32' && [env['PROGRAMFILES(X86)'], env.PROGRAMFILES, env.LOCALAPPDATA].filter(Boolean)
    .map(d => path.join(d, 'Microsoft', 'Edge', 'Application', 'msedge.exe')).find(f => fs.existsSync(f));
  if (!exe) { shell.openExternal(url).catch(() => {}); return; }
  try { const c = spawn(exe, ['--app=' + url], { detached: true, stdio: 'ignore' }); c.on('error', () => shell.openExternal(url).catch(() => {})); c.unref(); }
  catch { shell.openExternal(url).catch(() => {}); }
}
const PAUSE = "document.querySelectorAll('audio,video').forEach(m=>{try{m.pause()}catch{}})";
function pauseSites(except) { for (const [id, w] of sites) if (id !== except && !w.isDestroyed()) for (const f of w.webContents.mainFrame.framesInSubtree) f.executeJavaScript(PAUSE).catch(() => {}); }
const external = url => { shell.openExternal(url).catch(() => {}); };
function openApp(id) {
  const old = sites.get(id);
  if (old && !old.isDestroyed()) { if (old.isMinimized()) old.restore(); old.show(); old.focus(); return; }
  const w = new BrowserWindow({
    width: 1200, height: 780, minWidth: 480, minHeight: 420, backgroundColor: '#0d1526', autoHideMenuBar: true, icon: path.join(__dirname, 'icon.png'),
    webPreferences: { partition: 'persist:music-' + id, contextIsolation: true, nodeIntegration: false, sandbox: true, backgroundThrottling: false },
  });
  const ses = w.webContents.session, ok = p => p === 'mediaKeySystem' || p === 'fullscreen';
  ses.setPermissionRequestHandler((wc, p, cb) => cb(ok(p)));
  ses.setPermissionCheckHandler((wc, p) => ok(p));
  w.webContents.setUserAgent(w.webContents.getUserAgent().replace(/\s?Electron\/\S+/, '').replace(/\s?music-by-paker\/\S+/i, ''));
  guard(w.webContents, id, external); ads.attach(ses);
  w.webContents.on('media-started-playing', () => { if (w.webContents.isCurrentlyAudible() || !w.webContents.isAudioMuted()) { send('pause'); pauseSites(id); } });
  w.webContents.on('before-input-event', (e, k) => {
    const nav = w.webContents.navigationHistory;
    if (k.type === 'keyDown' && k.alt && k.key === 'ArrowLeft' && nav.canGoBack()) { nav.goBack(); e.preventDefault(); }
  });
  w.webContents.on('page-favicon-updated', (e, urls) => icons.fromPage(id, urls));
  w.on('closed', () => sites.delete(id));
  sites.set(id, w);
  w.loadURL(S.service(id).url).catch(() => {});
}

/* ---------- ustawienia i zasobnik ---------- */
let conf = { tray: false, adblock: true };
const confFile = () => path.join(app.getPath('userData'), 'settings.json');
function loadConf() { try { const o = JSON.parse(fs.readFileSync(confFile(), 'utf8')); conf.tray = o.tray === true; conf.adblock = o.adblock !== false; } catch { /* domyślne */ } }
const saveConf = () => { try { fs.writeFileSync(confFile(), JSON.stringify(conf)); } catch { /* brak zapisu */ } sendInfo(); };
function setTray(on) { conf.tray = !!on; saveConf(); trayMenu(); }
function setAdblock(on) { conf.adblock = !!on; ads.set(conf.adblock); saveConf(); }
const info = () => ({ version: app.getVersion(), tray: conf.tray, hasTray: !!tray, adblock: conf.adblock, icons: icons.list(), services: Object.fromEntries(Object.keys(S.SERVICES).map(id => [id, howOpen(id)])) });
const sendInfo = () => send('info', info());
function showWin() { if (!win) return; if (win.isMinimized()) win.restore(); win.show(); win.focus(); }
function playPause() {
  const loud = [...sites.values()].some(w => !w.isDestroyed() && w.webContents.isCurrentlyAudible());
  if (loud) pauseSites(); else send('cmd', 'play');
}
function trayMenu() {
  if (!tray) return; const T = I().translator(lang());
  tray.setToolTip(appTitle());
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: T('Odtwórz') + ' / ' + T('Pauza'), click: playPause }, { label: T('Poprzedni'), click: () => send('cmd', 'prev') }, { label: T('Następny'), click: () => send('cmd', 'next') }, { type: 'separator' },
    { label: T('Pokaż program'), click: showWin }, { label: T('Po zamknięciu okna graj dalej w zasobniku'), type: 'checkbox', checked: conf.tray, click: i => setTray(i.checked) }, { type: 'separator' },
    { label: T('Zakończ'), click: () => { quitting = true; app.quit(); } },
  ]));
}
function makeTray() {
  try { tray = new Tray(nativeImage.createFromPath(path.join(__dirname, 'icon.png')).resize({ width: 32, height: 32, quality: 'best' })); tray.on('click', showWin); trayMenu(); }
  catch { tray = null; }
}

/* ---------- okno ---------- */
function setMini(on) {
  if (!win || on === mini) return; mini = on;
  if (on) { normal = win.getNormalBounds(); if (win.isMaximized()) win.unmaximize(); win.setMinimumSize(360, 120); win.setSize(460, 150); win.setAlwaysOnTop(true); }
  else { win.setAlwaysOnTop(false); win.setMinimumSize(640, 520); if (normal) win.setBounds(normal); }
}
function createWindow() {
  win = new BrowserWindow({
    width: 1180, height: 760, minWidth: 640, minHeight: 520, backgroundColor: '#0d1526', title: appTitle(), icon: path.join(__dirname, 'icon.png'), show: false,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true, backgroundThrottling: false, autoplayPolicy: 'no-user-gesture-required' },
  });
  win.once('ready-to-show', () => win && win.show());
  win.on('page-title-updated', e => e.preventDefault());
  win.webContents.setWindowOpenHandler(({ url }) => { if (S.httpsUrl(url)) shell.openExternal(url).catch(() => {}); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, u) => { if (u !== APP_URL) e.preventDefault(); });
  win.on('close', e => { if (conf.tray && tray && !quitting) { e.preventDefault(); win.hide(); } });
  win.on('closed', () => { win = null; for (const w of [...sites.values()]) if (!w.isDestroyed()) w.destroy(); app.quit(); });
  win.loadURL(APP_URL);
}

Menu.setApplicationMenu(null);
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', showWin);
  app.on('before-quit', () => { quitting = true; if (ads) ads.stop.abort(); });
  const handle = (n, fn) => ipcMain.handle(n, (e, ...a) => (trusted(e) ? fn(...a) : null));
  handle('info', info);
  handle('setTray', on => setTray(on)); handle('setAdblock', on => setAdblock(on));
  ipcMain.handle('adblockActive', e => { const w = sites.get('ytmusic'); return !!(conf.adblock && w && !w.isDestroyed() && e.sender === w.webContents); });
  handle('lyrics', id => { const t = byId.get(id); return t ? L.lyrics(t.path) : null; });
  handle('importList', async () => {
    const r = await dialog.showOpenDialog(win, { properties: ['openFile'], defaultPath: app.getPath('music'), filters: [{ name: 'M3U', extensions: ['m3u', 'm3u8'] }] });
    if (r.canceled) return null;
    try {
      const f = r.filePaths[0]; if (fs.statSync(f).size > 20e6) return null;
      const key = p => (process.platform === 'win32' ? p.toLowerCase() : p), by = new Map(lib.tracks.map(t => [key(t.path), t.id])), all = L.readM3u(fs.readFileSync(f), path.dirname(f));
      const ids = [...new Set(all.map(p => by.get(key(p))).filter(Boolean))];
      return { name: path.basename(f, path.extname(f)), ids, missing: all.filter(p => !by.has(key(p))).length };
    } catch { return null; }
  });
  handle('exportList', async (name, ids) => {
    const list = ids.map(i => byId.get(i)).filter(Boolean);
    const r = await dialog.showSaveDialog(win, { defaultPath: path.join(app.getPath('music'), name.replace(/[\\/:*?"<>|\x00-\x1f]/g, ' ').trim().slice(0, 80) + '.m3u8'), filters: [{ name: 'M3U8', extensions: ['m3u8'] }] });
    if (r.canceled || !r.filePath) return false;
    try { fs.writeFileSync(r.filePath, L.writeM3u(list)); return true; } catch { return false; }
  });
  handle('openUrl', u => { if (S.httpsUrl(u)) shell.openExternal(u).catch(() => {}); });
  handle('setLang', l => { if (I().NAMES[l]) { curLang = l; win.setTitle(appTitle()); trayMenu(); } });
  handle('lib', () => libView());
  handle('addFolder', async () => {
    const r = await dialog.showOpenDialog(win, { properties: ['openDirectory', 'multiSelections'], defaultPath: app.getPath('music') });
    if (r.canceled) return false;
    for (const f of r.filePaths) if (!lib.folders.includes(f)) lib.folders.push(f);
    saveLib(); rescan(); return true;
  });
  handle('removeFolder', i => { if (Number.isInteger(i) && i >= 0 && i < lib.folders.length) { lib.folders.splice(i, 1); saveLib(); rescan(); } });
  handle('rescan', () => { rescan(); });
  handle('reveal', id => { const t = byId.get(id); if (t) shell.showItemInFolder(t.path); });
  handle('openService', (id, how) => { const s = S.service(id); if (!s) return; if ((['app', 'browser'].includes(how) ? how : howOpen(id)) === 'app') openApp(id); else openBrowser(s.url); });
  handle('clearService', async id => { if (!S.service(id)) return false; const w = sites.get(id); if (w && !w.isDestroyed()) w.destroy(); await session.fromPartition('persist:music-' + id).clearStorageData(); return true; });
  handle('playing', () => pauseSites());
  handle('mini', on => setMini(on));
  app.whenReady().then(async () => {
    protocol.handle('paker-app', serve);
    session.defaultSession.setPermissionRequestHandler((wc, p, cb) => cb(false));
    session.defaultSession.setPermissionCheckHandler(() => false);
    const ises = session.fromPartition('icons'); ises.setUserAgent(ises.getUserAgent().replace(/\s?Electron\/\S+/, '').replace(/\s?music-by-paker\/\S+/i, ''));
    icons = new Icons(path.join(app.getPath('userData'), 'icons'), (u, o) => ises.fetch(u, o), () => sendInfo());
    loadConf();
    const yt = session.fromPartition('persist:music-ytmusic'), lists = session.fromPartition('filter-lists');
    yt.registerPreloadScript({ type: 'frame', filePath: path.join(__dirname, 'skip-ads.js') });
    ads = new AdBlock({ file: path.join(app.getPath('userData'), 'adblock.bin'), main: yt, fetcher: (u, o) => lists.fetch(u, { ...o, bypassCustomProtocolHandlers: true }), enabled: conf.adblock });
    ads.start().catch(() => {}); makeTray(); loadLib(); createWindow(); icons.refresh(); if (lib.folders.length) rescan();
    try { await electron.components.whenReady(); drmReady = true; sendInfo(); } catch { drmReady = false; }
  });
  app.on('window-all-closed', () => app.quit());
}
