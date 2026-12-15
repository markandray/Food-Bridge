import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import process from 'node:process';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { initializeApp, deleteApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore, Timestamp } from 'firebase-admin/firestore';

test('admin verifies NGO, restaurant posts, NGO claims and verifies pickup', { timeout: 120000 }, async t => {
  assert.equal(process.env.FIRESTORE_EMULATOR_HOST, '127.0.0.1:8080');
  assert.equal(process.env.FIREBASE_AUTH_EMULATOR_HOST, '127.0.0.1:9099');
  const projectId = 'demo-foodbridge';
  const app = initializeApp({ projectId });
  t.after(() => deleteApp(app));
  const db = getFirestore(app);
  const run = crypto.randomUUID().slice(0, 8);
  const password = 'LocalOnly123!';
  const server = await createServer({
    envFile: false,
    define: {
      'import.meta.env.VITE_FIREBASE_PROJECT_ID': JSON.stringify(projectId),
      'import.meta.env.VITE_FIREBASE_API_KEY': JSON.stringify('demo-key'),
      'import.meta.env.VITE_FIREBASE_AUTH_DOMAIN': JSON.stringify('localhost'),
      'import.meta.env.VITE_GOOGLE_MAPS_API_KEY': JSON.stringify(''),
    },
    server: { host: '127.0.0.1', port: 5199 },
  });
  let browser;
  t.after(async () => { await browser?.close(); await server.close(); });
  await server.listen();
  const baseURL = new URL(server.resolvedUrls.local[0]).origin;
  const chrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
  browser = await chromium.launch(existsSync(chrome) ? { executablePath: chrome } : {});

  const button = (page, name) => page.getByRole('button', { name, exact: true });
  const failures = [];
  async function signIn(role, route) {
    const email = role + run + '@example.org';
    const { uid } = await getAuth(app).createUser({ email, password, emailVerified: true });
    const profile = { name: role + run, role, city: 'Delhi', photoURL: null, createdAt: Timestamp.now(), isVerified: false };
    await db.collection('users').doc(uid).set({ ...profile, uid, email, cities: ['Delhi'], phone: '9000000000' });
    await db.collection('profiles').doc(uid).set(profile);
    const page = await browser.newPage({ baseURL, timezoneId: 'UTC' });
    page.on('console', msg => {
      if (msg.type() === 'error') failures.push(msg.text().slice(0, 240));
    });
    page.setDefaultTimeout(20000);
    await page.route(/^https?:\/\/(?!127\.0\.0\.1:|localhost:)/, route => {
      if (new URL(route.request().url()).hostname === 'fonts.googleapis.com') {
        return route.fulfill({ contentType: 'text/css', body: '' });
      }
      return route.abort();
    });
    await page.goto('/login', { waitUntil: 'domcontentloaded' });
    await page.locator('[name=email]').fill(email);
    await page.locator('[name=password]').fill(password);
    await button(page, 'Sign in with email').click();
    await page.waitForURL(baseURL + route, { waitUntil: 'domcontentloaded' });
    return { page, uid };
  }

  const { page: restaurant } = await signIn('restaurant', '/restaurant/dashboard');
  const { page: ngo, uid } = await signIn('ngo', '/ngo/dashboard');
  const { page: admin } = await signIn('admin', '/admin');
  await admin.locator('[name=search]').fill('ngo' + run);
  await button(admin, 'Verify').click();
  await button(admin, 'Unverify').waitFor();
  assert.equal((await db.doc('users/' + uid).get()).get('isVerified'), true);
  await ngo.goto('/admin');
  await ngo.waitForURL(baseURL + '/ngo/dashboard');
  await restaurant.goto('/restaurant/post-food');
  const foodName = 'Rice ' + run;
  const future = hours => new Date(Date.now() + hours * 3600000).toISOString().slice(0,16);
  for (const [name, value] of Object.entries({ foodName, quantity: '4', expiryTime: future(4),
    pickupWindowStart: future(1), pickupWindowEnd: future(2), pickupAddress: '12 Market Road, Delhi' })) {
    await restaurant.locator('[name=' + name + ']').fill(value);
  }
  await restaurant.selectOption('[name=unit]', 'kg');
  await restaurant.selectOption('[name=city]', 'Delhi');
  await button(restaurant, 'Post Listing').click();
  await restaurant.getByText('Listing posted successfully!').waitFor();
  await ngo.goto('/ngo/browse-listings');
  await ngo.locator('[name=searchTerm]').fill(foodName);
  await button(ngo, 'Claim Pickup').click();
  await button(ngo, 'Yes, claim this pickup').click();
  await ngo.getByText(/Head to My Pickups/).waitFor();
  await restaurant.goto('/restaurant/manage-listings');
  await button(restaurant, 'Show pickup code').click();
  await button(restaurant, 'Generate code').click();
  const code = await restaurant.getByLabel('Handoff code').innerText();
  assert.match(code, /^[0-9]{6}$/);
  const qr = await restaurant.locator('svg[aria-label="Pickup QR code"]').screenshot();
  await ngo.goto('/ngo/claimed-pickups');
  await button(ngo, 'Verify pickup').click();
  await ngo.locator('input[type=file]').setInputFiles({ name: 'pickup.png', mimeType: 'image/png', buffer: qr });
  await ngo.waitForFunction(expected => document.querySelector('input[pattern]')?.value === expected, code);
  await button(ngo, 'Confirm collection').click();
  await ngo.getByText(/collected and verified/).waitFor();
  await ngo.goto('/ngo/pickup-history');
  await ngo.getByText(foodName, { exact: true }).first().waitFor();
  assert.equal((await db.doc('impact/' + uid).get()).get('completedCount'), 1);
  assert.deepEqual(failures, []);
});
