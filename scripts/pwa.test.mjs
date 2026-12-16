import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { chromium } from 'playwright';
import { preview } from 'vite';

test('mobile install metadata, public offline fallback and reconnect', { timeout: 45000 }, async t => {
  const server = await preview({ preview: { host: '127.0.0.1', port: 5299 } });
  const chrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
  let browser;
  t.after(async () => {
    await browser?.close();
    server.httpServer.close();
  });
  browser = await chromium.launch(existsSync(chrome) ? { executablePath: chrome } : {});
  const baseURL = server.resolvedUrls.local[0];
  // A stale tab can request a chunk removed by a later deployment.
  const stale = await browser.newPage({ baseURL, serviceWorkers: 'block' });
  await stale.route('**/assets/Login-*.js', route => route.abort(), { times: 1 });
  await stale.goto('/login', { waitUntil: 'domcontentloaded' });
  await stale.getByText('We couldn’t load this page').waitFor({ timeout: 8000 });
  await stale.getByRole('button', { name: 'Try again' }).click();
  await stale.locator('input[name=email]').waitFor({ timeout: 8000 });
  await stale.getByRole('button', { name: 'Sign in with Google' }).waitFor();
  await stale.close();

  const context = await browser.newContext({ baseURL, viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  const page = await context.newPage();
  page.setDefaultTimeout(12000);
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  const launch = page.getByRole('button', { name: 'Try Live Demo' });
  await launch.click();
  const demo = page.getByRole('dialog', { name: 'FoodBridge demo' });
  for (const name of ['Admin', 'Approve verification', 'Restaurant', 'Publish donation', 'NGO', 'Claim donation', 'Restaurant', 'Confirm collection']) {
    await demo.getByRole('button', { name, exact: true }).click();
  }
  await demo.getByText(/Pickup complete/).waitFor();
  assert.ok(await demo.evaluate(el => el.scrollWidth <= el.clientWidth));
  await page.keyboard.press('Escape');
  await launch.click();
  await demo.getByText(/Garden Café · Draft/).waitFor();
  await demo.getByRole('button', { name: 'Close modal' }).click();
  await page.goto('/login', { waitUntil: 'domcontentloaded' });
  await page.locator('input[name=email]').waitFor();
  await page.waitForFunction(() => navigator.serviceWorker.controller);
  assert.equal(await page.title(), 'Log in | FoodBridge');
  await page.getByRole('button', { name: 'Toggle mobile menu' }).click();
  const nav = page.getByRole('navigation');
  assert.equal(await nav.locator('a button').count(), 0);
  assert.equal(await nav.getByRole('link', { name: 'Impact' }).getAttribute('href'), '/impact');
  await page.keyboard.press('Escape');
  await page.getByRole('link', { name: 'Skip to content' }).focus();
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => document.activeElement.id === 'main-content');
  assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior), 'auto');
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  const manifest = await page.evaluate(async () => {
    const url = document.querySelector('[rel=manifest]').href;
    return (await fetch(url)).json();
  });
  assert.equal(manifest.display, 'standalone');
  for (const size of [192, 512]) {
    const icon = manifest.icons.find(item => item.sizes === size + 'x' + size);
    assert.equal(await page.evaluate(async src => {
      const img = new Image();
      img.src = src;
      await img.decode();
      return img.naturalWidth;
    }, icon.src), size);
  }
  await context.setOffline(true);
  await page.getByText(/Listings may be out of date/).waitFor();
  await page.goto('/requests', { waitUntil: 'domcontentloaded' });
  await page.getByRole('heading', { name: 'You’re offline' }).waitFor();
  const cached = await page.evaluate(async () => {
    const cache = await caches.open('foodbridge-offline-v1');
    return (await cache.keys()).map(request => new URL(request.url).pathname).sort();
  });
  assert.deepEqual(cached, ['/app-icon.svg', '/offline.html']);
  await context.setOffline(false);
  await page.getByRole('button', { name: 'Try again' }).click();
  await page.locator('input[name=email]').waitFor();
  assert.equal(new URL(page.url()).pathname, '/login');
  await page.goto('/missing-page', { waitUntil: 'domcontentloaded' });
  await page.getByRole('heading', { name: 'Page not found' }).waitFor();
  assert.equal(await page.title(), 'Page not found | FoodBridge');
  await page.getByRole('link', { name: 'Back to home' }).click();
  await page.getByRole('link', { name: 'Get Started Free' }).waitFor();
  assert.equal(await page.title(), 'Share surplus food | FoodBridge');
  assert.equal(await page.locator('a button').count(), 0);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
});
