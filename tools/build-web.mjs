// Buduje wersję na stronę i do Androida z tych samych plików co program na komputer: node tools/build-web.mjs [folder]
// Wymaga: (cd desktop && npm ci) oraz esbuild (npm install --no-save esbuild).
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url'; import { build } from 'esbuild';
const R = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), out = path.resolve(process.argv[2] || path.join(R, 'dist-web'));
fs.rmSync(out, { recursive: true, force: true }); fs.cpSync(path.join(R, 'shared'), out, { recursive: true });
for (const f of ['sw.js', 'manifest.webmanifest']) fs.copyFileSync(path.join(R, 'web', f), path.join(out, f));
await build({ entryPoints: [path.join(R, 'web', 'metadata.mjs')], outfile: path.join(out, 'metadata.js'), bundle: true, format: 'esm', minify: true, target: ['chrome80', 'safari15', 'firefox100'], nodePaths: [path.join(R, 'desktop', 'node_modules')], logLevel: 'warning' });
const v = JSON.parse(fs.readFileSync(path.join(R, 'desktop', 'package.json'), 'utf8')).version, p = path.join(out, 'index.html'); let h = fs.readFileSync(p, 'utf8');
const put = (a, b) => { if (h.split(a).length !== 2) throw new Error('index.html: ' + a); h = h.replace(a, b); };
put("img-src 'self' data: https:;", "img-src 'self' data: blob: https:;"); put("connect-src 'self' https://pakersoft.com https://api.audius.co https://raw.githubusercontent.com;", "connect-src 'self' blob: https://pakersoft.com https://api.audius.co https://raw.githubusercontent.com; manifest-src 'self'; worker-src 'self';"); put("media-src 'self' https:;", "media-src 'self' blob: https:;");
put('<link rel="stylesheet" href="style.css">', '<meta name="description" content="Spotify, YouTube Music, TIDAL i muzyka z dysku w jednym programie. Spotify, YouTube Music, TIDAL and your own files in one app."><link rel="manifest" href="manifest.webmanifest"><link rel="icon" href="icon.png"><link rel="apple-touch-icon" href="icon.png"><link rel="stylesheet" href="style.css">');
fs.writeFileSync(path.join(out, 'version.js'), `window.PAKER_VERSION = '${v}';\n`); put('<script src="host.js"></script>', '<script src="version.js"></script><script src="host.js"></script>');
h = h.replace(/(src|href)="([a-z0-9-]+\.(?:js|css))"/g, `$1="$2?v=${v}"`); fs.writeFileSync(p, h); console.log('Wersja webowa', v, '→', out);
