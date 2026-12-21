'use strict';
/* Lista serwisów i adresów, które wolno otworzyć w oknie serwisu. drm: strona wymaga Widevine. */
const SERVICES = Object.freeze({
  ytmusic: { url: 'https://music.youtube.com/', hosts: ['music.youtube.com', 'youtube.com'], drm: false },
  spotify: { url: 'https://open.spotify.com/', hosts: ['spotify.com'], drm: true },
  tidal: { url: 'https://tidal.com/', hosts: ['tidal.com'], drm: true },
  deezer: { url: 'https://www.deezer.com/', hosts: ['deezer.com'], drm: false },
  soundcloud: { url: 'https://soundcloud.com/', hosts: ['soundcloud.com'], drm: false },
  apple: { url: 'https://music.apple.com/', hosts: ['music.apple.com'], drm: true },
});
// Strony logowania używane przez serwisy (dokładne hosty, bez poddomen).
const LOGIN = new Set(['accounts.google.com', 'accounts.youtube.com', 'consent.youtube.com', 'consent.google.com', 'myaccount.google.com',
  'appleid.apple.com', 'idmsa.apple.com', 'account.apple.com', 'www.facebook.com', 'm.facebook.com']);
function httpsUrl(v) {
  if (typeof v !== 'string' || v.length > 16384) return null;
  try { const u = new URL(v); return u.protocol === 'https:' && u.hostname && !u.username && !u.password && !u.port ? u : null; } catch { return null; }
}
function service(id) { return typeof id === 'string' && Object.hasOwn(SERVICES, id) ? SERVICES[id] : null; }
function siteAllowed(v, id) {
  const s = service(id), u = httpsUrl(v); if (!s || !u) return false;
  return LOGIN.has(u.hostname) || s.hosts.some(h => u.hostname === h || u.hostname.endsWith('.' + h));
}
const isLogin = v => { const u = httpsUrl(v); return !!u && LOGIN.has(u.hostname); };
module.exports = { SERVICES, service, httpsUrl, siteAllowed, isLogin };
