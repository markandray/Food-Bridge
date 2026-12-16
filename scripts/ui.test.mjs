import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { act, createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { JSDOM } from 'jsdom';
import { createServer } from 'vite';
import { requestError } from '../src/utils/requestError.js';

let server;
let dom;
before(async () => {
  dom = new JSDOM('<!DOCTYPE html><body></body>', { url: 'http://localhost/' });
  globalThis.window = dom.window;
  globalThis.document = window.document;
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  server = await createServer({
    configFile: false,
    server: { middlewareMode: true, ws: false, hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true },
    oxc: { jsx: { runtime: 'automatic' } },
  });
});
after(async () => {
  await server?.close();
  dom?.window.close();
});

function mount(t) {
  const node = document.createElement('div');
  document.body.appendChild(node);
  const root = createRoot(node);
  t.after(async () => {
    await act(() => root.unmount());
    node.remove();
  });
  return { node, render: element => act(() => root.render(element)) };
}

test('a claimed listing opens coordination for the selected pickup', async t => {
  const { default: Grid } = await server.ssrLoadModule('/src/components/listings/ListingGrid.jsx');
  const { ToastContext } = await server.ssrLoadModule('/src/context/contexts.js');
  const { render, node } = mount(t);
  const listing = { id: 'one', status: 'claimed', quantity: 2, unit: 'kg', foodName: 'Rice',
    restaurantName: 'Kitchen', expiryTime: new Date(Date.now() + 3600000) };
  let selected;
  await render(h(ToastContext.Provider, { value: {} }, h(Grid, {
    role: 'restaurant', listings: [listing], onComplete() {}, onChat: item => { selected = item; },
  })));
  const button = [...node.querySelectorAll('button')].find(b => b.textContent.includes('Coordinate Pickup'));
  assert.ok(button);
  await act(() => button.click());
  assert.equal(selected, listing);
});

test('changing accounts clears the old snapshot and ignores late events', async t => {
  const { default: useSubscription } = await server.ssrLoadModule('/src/hooks/useSubscription.js');
  const { render, node } = mount(t);
  const listeners = new Map();
  const closed = [];
  function subscribe(key, receive, fail) {
    listeners.set(key, { receive, fail });
    return () => closed.push(key);
  }
  function View({ id }) {
    const { data, loading, error } = useSubscription(id, subscribe, 'Failed');
    return loading ? 'Loading' : error || data.join(',');
  }
  await render(h(View, { id: 'first' }));
  await act(() => listeners.get('first').receive(['private']));
  assert.equal(node.textContent, 'private');
  await render(h(View, { id: 'second' }));
  assert.deepEqual(closed, ['first']);
  await act(() => listeners.get('first').receive(['late']));
  assert.equal(node.textContent, 'Loading');
  await act(() => listeners.get('second').fail({ code: 'unavailable' }));
  assert.match(node.textContent, /connection/);
  await render(h(View, { id: null }));
  assert.equal(node.textContent, '');
  assert.deepEqual(closed, ['first', 'second']);
});

test('older reads cannot replace a newer result', async t => {
  const { default: useResource } = await server.ssrLoadModule('/src/hooks/useResource.js');
  const { render, node } = mount(t);
  const pending = new Map();
  const load = id => new Promise(resolve => pending.set(id, resolve));
  function View({ id }) {
    const { data, loading } = useResource(id, load, 'Failed');
    return loading ? 'Loading' : data;
  }
  await render(h(View, { id: 'old' }));
  await render(h(View, { id: 'new' }));
  await act(async () => pending.get('new')('current'));
  await act(async () => pending.get('old')('stale'));
  assert.equal(node.textContent, 'current');
});

test('errors keep backend details out of user-facing text', () => {
  assert.match(requestError({ code: 'unauthenticated' }), /sign in/);
  assert.match(requestError({ code: 'permission-denied' }), /access/);
  assert.equal(requestError(new Error('private details'), 'Retry'), 'Retry');
});

test('food counts require whole units while kilograms allow fractional weights', async () => {
  const { validateQuantity } = await import('../src/utils/validators.js');
  for (const unit of ['packets', 'boxes']) {
    for (const invalid of ['', 0, -1, '301.9', 'NaN', Infinity, 10001]) {
      assert.ok(validateQuantity(invalid, unit));
    }
    for (const valid of ['1', 2, '4.0', 10000]) assert.equal(validateQuantity(valid, unit), null);
  }
  assert.ok(validateQuantity('0.09', 'kg'));
  assert.equal(validateQuantity('0.25', 'kg'), null);
});
