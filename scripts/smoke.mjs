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
for (const path of ['/login', '/impact', '/admin', '/ngo/dashboard', '/restaurant/dashboard', '/listing/demo']) {
  assert.equal(await (await read(path)).text(), html, 'Missing SPA fallback at ' + path);
}
const entry = html.match(/<script[^>]+src="([^"]+\.js)"/)?.[1];
assert.ok(entry);
const script = await read(entry);
assert.match(script.headers.get('content-type'), /javascript/);
assert.match(script.headers.get('cache-control'), /immutable/);
console.log('Hosting shell, deep links, security header and JavaScript asset passed at', origin);
