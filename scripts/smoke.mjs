import assert from 'node:assert/strict';
import process from 'node:process';

const origin = new URL(process.argv[2]).origin;
async function read(path) {
  const url = new URL(path, origin);
  assert.equal(url.origin, origin);
  const response = await fetch(url, { signal: AbortSignal.timeout(15000), redirect: 'error' });
  assert.equal(response.status, 200, path);
  return response;
}
const index = await read('/');
const html = await index.text();
assert.match(html, /id="root"/);
assert.equal(index.headers.get('x-content-type-options'), 'nosniff');
assert.equal(index.headers.get('x-frame-options'), 'DENY');
assert.equal(index.headers.get('referrer-policy'), 'strict-origin-when-cross-origin');
assert.match(index.headers.get('cache-control'), /no-cache/);
assert.match((await read('/robots.txt')).headers.get('content-type'), /^text\/plain/);
assert.match((await read('/sitemap.xml')).headers.get('content-type'), /xml/);
assert.match((await read('/foodbridge-share.png')).headers.get('content-type'), /^image\/png/);
const manifest = await (await read('/manifest.webmanifest')).json();
assert.equal(manifest.start_url, '/');
assert.equal(manifest.display, 'standalone');
for (const icon of manifest.icons) assert.match((await read(icon.src)).headers.get('content-type'), /^image\//);
const worker = await read('/sw.js');
assert.match(worker.headers.get('content-type'), /javascript/);
assert.match(worker.headers.get('cache-control'), /no-cache/);
assert.match(await (await read('/offline.html')).text(), /You’re offline/);
for (const path of ['/about', '/signup', '/requests', '/login', '/impact', '/admin', '/ngo/dashboard', '/restaurant/dashboard', '/listing/demo']) {
  assert.equal(await (await read(path)).text(), html, 'Missing SPA fallback at ' + path);
}
const entry = html.match(/<script[^>]+src="([^"]+\.js)"/)?.[1];
assert.ok(entry);
const script = await read(entry);
assert.match(script.headers.get('content-type'), /javascript/);
assert.match(script.headers.get('cache-control'), /immutable/);
console.log('Hosting shell, deep links, security and cache headers, PWA files and JavaScript asset passed at', origin);
