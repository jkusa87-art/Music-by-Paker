const { contextBridge, ipcRenderer } = require('electron');
const call = (n, ...a) => ipcRenderer.invoke(n, ...a);
contextBridge.exposeInMainWorld('paker', {
  openUrl: u => call('openUrl', String(u)), setLang: l => call('setLang', String(l)), info: () => call('info'),
  lib: () => call('lib'), addFolder: () => call('addFolder'), removeFolder: i => call('removeFolder', +i), rescan: () => call('rescan'), reveal: id => call('reveal', String(id)),
  openService: (id, how) => call('openService', String(id), String(how || '')), clearService: id => call('clearService', String(id)),
  playing: () => call('playing'), mini: on => call('mini', !!on),
  on: (name, cb) => { if (['lib', 'scan', 'pause'].includes(name)) ipcRenderer.on(name, (e, v) => cb(v)); },
});
