import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { chromium, devices } from 'playwright';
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

  const context = await browser.newContext({
    baseURL, userAgent: devices['Pixel 5'].userAgent, viewport: { width: 375, height: 812 },
    isMobile: true, hasTouch: true, reducedMotion: 'reduce',
  });
  // Mobile Firebase defaults can load Google's popup helper even on public pages.
  const popupRequests = [];
  context.on('request', request => {
    const url = new URL(request.url());
    if (url.hostname === 'apis.google.com' || url.pathname.startsWith('/__/auth/iframe')) {
      popupRequests.push(url.pathname);
    }
  });
  const page = await context.newPage();
  page.setDefaultTimeout(12000);
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  const robots = await page.request.get('/robots.txt');
  assert.match(await robots.text(), /Sitemap: https:\/\/foodbridge-2026\.web\.app\/sitemap\.xml/);
  const sitemap = await page.request.get('/sitemap.xml');
  assert.match(await sitemap.text(), /<loc>https:\/\/foodbridge-2026\.web\.app\/impact<\/loc>/);
  const image = await page.locator('meta[property="og:image"]').getAttribute('content');
  assert.equal(new URL(image).origin, 'https://foodbridge-2026.web.app');
  const socialPreview = await page.request.get(new URL(image).pathname);
  const png = await socialPreview.body();
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1200, 630]);
  const previewCard = page.getByRole('region', { name: 'Sample pickup' });
  for (const [action, status] of [['Claim pickup', 'Claimed'], ['Confirm pickup', 'Collected'], ['Replay', 'Available']]) {
    await previewCard.getByRole('button', { name: action }).click();
    await previewCard.getByText(status, { exact: true }).waitFor();
  }
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  const launch = page.getByRole('button', { name: 'Try Live Demo' });
  const demoLoaded = () => page.evaluate(() => performance.getEntriesByType('resource').some(r => r.name.includes('/DemoSession-')));
  assert.equal(await demoLoaded(), false);
  await launch.press('Enter');
  const demo = page.getByRole('dialog', { name: 'FoodBridge demo' });
  const click = name => demo.getByRole('button', { name, exact: true }).click();
  for (const name of ['Admin', 'Approve verification', 'Resolve report', 'Restaurant']) await click(name);
  await demo.getByText(/Verified NGO/).waitFor();
  assert.equal(await demoLoaded(), true);
  await demo.getByLabel('Packets').fill('14');
  await click('Publish donation');
  await click('NGO');
  await click('Claim donation');
  await demo.getByLabel('Message').fill('At the gate');
  await click('Send');
  await click('Restaurant');
  await demo.getByText(/At the gate/).waitFor();
  await click('Generate pickup code');
  const code = await demo.getByLabel('Pickup code').textContent();
  await click('NGO');
  await demo.getByLabel('Pickup code').fill('000000');
  await click('Confirm collection');
  await demo.getByRole('alert').waitFor();
  await demo.getByLabel('Pickup code').fill(code);
  await click('Confirm collection');
  await demo.getByText(/Pickup complete/).waitFor();
  await demo.getByText('30 packets · 2 pickups').waitFor();
  await demo.getByLabel('Impact period').selectOption('30');
  await demo.getByText('62 packets · 4 pickups').waitFor();
  assert.ok(await demo.evaluate(el => el.scrollWidth <= el.clientWidth));
  await click('Reset demo');
  await demo.getByText('16 packets · 1 pickup').waitFor();
  await demo.getByLabel('Sample donation').selectOption('1');
  await page.keyboard.press('Escape');
  await launch.click();
  await demo.getByText('Vegetable pulao · 12 packets').waitFor();
  const tour = demo.getByRole('region', { name: 'Guided tour' });
  const step = number => tour.getByText('Step ' + number + ' of 6', { exact: false }).waitFor();
  await click('Start guided tour');
  await step(1);
  await demo.getByLabel('Sample donation').selectOption('1');
  await click('Show vegetable pulao');
  await click('Publish donation');
  await step(2);
  await click('Exit tour');
  assert.equal(await tour.count(), 0);
  await click('Start guided tour');
  await step(2);
  await click('Switch to NGO');
  await click('Claim donation');
  await step(3);
  await click('Switch to Restaurant');
  await click('Generate pickup code');
  await step(4);
  const tourCode = await demo.getByLabel('Pickup code').textContent();
  await tour.getByText(new RegExp(tourCode)).waitFor();
  await click('Switch to NGO');
  await demo.getByLabel('Pickup code').fill(tourCode);
  await click('Confirm collection');
  await step(5);
  await click('Switch to Admin');
  await click('Approve verification');
  await step(6);
  await click('Resolve report');
  await tour.getByText('Tour complete').waitFor();
  assert.equal(await tour.getByRole('progressbar').getAttribute('value'), '6');
  assert.ok(await demo.evaluate(el => el.scrollWidth <= el.clientWidth));
  await click('Reset demo');
  await click('Start guided tour');
  await step(1);
  await demo.getByRole('button', { name: 'Close modal' }).click();
  await page.waitForFunction(() => document.activeElement.textContent.trim() === 'Try Live Demo');
  await page.getByRole('button', { name: 'Toggle mobile menu' }).press('Enter');
  const menu = page.getByRole('navigation');
  await menu.getByRole('link', { name: 'About' }).press('Enter');
  await page.waitForURL('**/about');
  await page.getByRole('heading', { level: 1, name: /verified pickup/ }).waitFor();
  assert.equal(await page.title(), 'About FoodBridge | FoodBridge');
  assert.equal(await page.getByRole('article').count(), 3);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await launch.press('Enter');
  await demo.getByRole('button', { name: 'Start guided tour' }).waitFor();
  await page.keyboard.press('Escape');
  await page.getByRole('link', { name: 'Explore community impact' }).press('Enter');
  await page.waitForURL('**/impact');
  await page.waitForFunction(() => document.activeElement.id === 'main-content');
  await page.getByRole('button', { name: 'Toggle mobile menu' }).press('Enter');
  await page.getByRole('navigation').getByRole('link', { name: 'Log in' }).press('Enter');
  await page.waitForURL('**/login');
  await page.waitForFunction(() => document.activeElement.name === 'email');
  await page.locator('input[name=email]').waitFor();
  await page.waitForFunction(() => navigator.serviceWorker.controller);
  assert.equal(await page.title(), 'Log in | FoodBridge');
  assert.deepEqual(popupRequests, [], 'Popup helpers must wait for Google sign-in');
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
