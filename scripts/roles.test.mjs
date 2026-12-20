import { refreshImpact } from './community-impact.mjs';
import { readFile } from 'node:fs/promises';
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
    await db.collection('users').doc(uid).set({ ...profile, uid, email, cities: role === 'ngo' ? ['Delhi', 'Mumbai'] : ['Delhi'], phone: '9000000000' });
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

  const { page: restaurant, uid: kitchenId } = await signIn('restaurant', '/restaurant/dashboard');
  const { page: ngo, uid } = await signIn('ngo', '/ngo/dashboard');
  const { page: admin } = await signIn('admin', '/admin');
  await admin.locator('[name=search]').fill('ngo' + run);
  await admin.locator('nav').getByText('Admin', { exact: true }).waitFor();
  for (const dashboard of [restaurant, ngo, admin]) {
    const surface = dashboard.locator('#main-content > div').filter({ has: dashboard.locator('aside') });
    const light = await surface.evaluate(el => getComputedStyle(el).backgroundColor);
    await dashboard.getByRole('navigation', { name: 'Workspace' }).locator('[aria-current=page]').waitFor();
    await dashboard.setViewportSize({ width: 375, height: 812 });
    await dashboard.emulateMedia({ reducedMotion: 'reduce' });
    await dashboard.evaluate(() => document.documentElement.classList.add('dark'));
    await surface.evaluate(el => Promise.all(el.getAnimations().map(animation => animation.finished)));
    assert.notEqual(await surface.evaluate(el => getComputedStyle(el).backgroundColor), light);
    assert.ok(await dashboard.evaluate(() => document.documentElement.scrollWidth <= innerWidth), dashboard.url());
    await dashboard.evaluate(() => document.documentElement.classList.remove('dark'));
    await dashboard.setViewportSize({ width: 1280, height: 720 });
  }
  const status = ngo.getByRole('region', { name: 'Organization verification' });
  await status.getByText('Verification pending').waitFor();
  await button(admin, 'Verify').click();
  const review = admin.getByRole('dialog');
  assert.ok(await button(review, 'Confirm verification').isDisabled());
  await review.getByRole('combobox').selectOption('Registration checked');
  await button(review, 'Confirm verification').click();
  await status.getByText('Verified NGO').waitFor();
  await status.getByText(/Registration checked/).waitFor();
  await button(admin, 'Unverify').click();
  await review.getByText(/Registration checked/).waitFor();
  await button(review, 'Cancel').click();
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
  async function checkQuantity(page, unit) {
    const amount = page.locator('[name=quantity]');
    await page.selectOption('[name=unit]', 'kg');
    await amount.fill('1.25');
    assert.ok(await amount.evaluate(el => el.validity.valid));
    await page.selectOption('[name=unit]', unit);
    await page.getByText(`Enter a whole number of ${unit}, at least 1.`).waitFor();
    assert.equal(await amount.inputValue(), '1.25');
    assert.equal(await amount.getAttribute('aria-invalid'), 'true');
    assert.ok(await amount.evaluate(el => el.validity.stepMismatch));
    await amount.fill('4');
    assert.ok(await amount.evaluate(el => el.validity.valid));
    await page.selectOption('[name=unit]', 'kg');
  }
  await checkQuantity(restaurant, 'packets');
  await restaurant.selectOption('[name=city]', 'Delhi');
  await button(restaurant, '🍚 Rice').click();
  await button(restaurant, 'Post Listing').click();
  await restaurant.getByText('Listing posted successfully!').waitFor();
  await ngo.setViewportSize({ width: 390, height: 844 });
  await button(ngo, 'Toggle mobile menu').click();
  assert.equal(await button(ngo, 'Toggle mobile menu').getAttribute('aria-expanded'), 'true');
  await ngo.getByRole('link', { name: 'Requests', exact: true }).focus();
  await ngo.keyboard.press('Escape');
  await ngo.waitForFunction(label => document.activeElement.getAttribute('aria-label') === label || document.activeElement.textContent.trim() === label, 'Toggle mobile menu');
  await button(ngo, 'Toggle mobile menu').click();
  await ngo.getByRole('link', { name: 'Requests', exact: true }).click();
  await button(ngo, 'New request').click();
  const dialog = ngo.getByRole('dialog', { name: 'New food request' });
  await dialog.waitFor();
  assert.ok(await dialog.evaluate(el => el.contains(document.activeElement)));
  await ngo.keyboard.press('Escape');
  await ngo.waitForFunction(label => document.activeElement.getAttribute('aria-label') === label || document.activeElement.textContent.trim() === label, 'New request');
  await button(ngo, 'New request').click();
  await ngo.locator('[name=foodName]').fill(foodName);
  await checkQuantity(ngo, 'boxes');
  await ngo.locator('[name=neededBy]').fill(future(3));
  await button(ngo, 'Publish request').click();
  await button(ngo, 'View offers').waitFor();

  // A newer, unrelated donation should move below the open request match.
  const otherName = 'Apples ' + run;
  await db.collection('listings').add({
    foodName: otherName, restaurantName: 'Orchard', restaurantId: 'orchard', status: 'available',
    city: 'Mumbai', unit: 'boxes', quantity: 1, createdAt: Timestamp.now(), tags: ['fruits'],
    pickupWindowStart: Timestamp.now(), pickupWindowEnd: new Date(future(2) + 'Z'), expiryTime: new Date(future(4) + 'Z'),
  });
  await ngo.goto('/ngo/browse-listings');
  const reportListing = button(ngo, 'Report listing: ' + foodName);
  await reportListing.click();
  const report = ngo.getByRole('dialog', { name: 'Report listing' });
  await report.getByRole('combobox').selectOption('Misleading information');
  await report.getByRole('textbox').fill('Check the listing details ' + run);
  await button(report, 'Submit report').click();
  await report.waitFor({ state: 'hidden' });
  await reportListing.click();
  await report.getByRole('combobox').selectOption('Other');
  await button(report, 'Submit report').click();
  await report.getByText(/already have an open report/).waitFor();
  await button(report, 'Cancel').click();
  await button(admin, 'Review reports').click();
  const queue = admin.getByRole('region', { name: 'Moderation queue' });
  const listingReport = queue.locator('article').filter({ hasText: foodName });
  await button(listingReport, 'Dismiss report').click();
  const decision = admin.getByRole('dialog');
  await decision.getByRole('combobox').selectOption('No violation found');
  await button(decision, 'Confirm decision').click();
  await decision.waitFor({ state: 'hidden' });
  await button(queue, 'Dismissed').click();
  await listingReport.getByText(/No violation found/).waitFor();
  await button(queue, 'Open reports').click();
  const sort = ngo.getByLabel('Sort listings');
  await ngo.getByRole('heading', { name: otherName }).waitFor();
  await sort.selectOption('recommended');
  await ngo.getByText(/Similar to your request:/).waitFor();
  const titles = ngo.locator('h3').filter({ hasText: run });
  assert.deepEqual(await titles.allTextContents(), [foodName, otherName]);
  const settings = ngo.getByRole('region', { name: 'Recommendation settings' });
  await settings.locator('summary').click();
  await button(settings, '🍚 Rice').click();
  await ngo.getByText('Preferred: rice', { exact: true }).waitFor();
  assert.ok(await ngo.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
  const alerts = ngo.getByRole('region', { name: 'Notification centre' });
  const notificationButton = ngo.getByRole('button', { name: /^Notifications/ });
  await notificationButton.click();
  await alerts.getByText('Notification preferences').click();
  const matchToggle = alerts.getByRole('checkbox', { name: 'Donation matches' });
  assert.equal(await matchToggle.isChecked(), false);
  await matchToggle.check();
  const matchSection = alerts.getByRole('region', { name: 'Donation matches' });
  const matchLink = matchSection.getByRole('link').filter({ hasText: foodName });
  await matchLink.waitFor();
  assert.match(await matchLink.getAttribute('href'), /^\/listing\//);
  assert.equal(await alerts.getByText(otherName, { exact: false }).count(), 0);
  await matchToggle.uncheck();
  await matchLink.waitFor({ state: 'hidden' });
  await matchToggle.check();
  await matchLink.waitFor();
  await ngo.keyboard.press('Escape');
  await button(ngo, 'Mumbai').click();
  await ngo.getByText('1 listing with time left for pickup').waitFor();
  assert.deepEqual(await titles.allTextContents(), [foodName]);
  await sort.selectOption('recent');
  await settings.waitFor({ state: 'detached' });
  await sort.selectOption('recommended');
  await ngo.getByText('Preferred: rice', { exact: true }).waitFor();
  await ngo.getByRole('link', { name: 'Review requests' }).click();
  await button(ngo, 'View offers').click();
  await restaurant.goto('/requests');
  const card = restaurant.locator('article').filter({ hasText: foodName });
  await button(card, 'Offer food').click();
  await card.locator('select option').nth(1).waitFor({ state: 'attached' });
  await card.locator('select').selectOption({ index: 1 });
  await button(card, 'Send offer').click();
  await button(ngo, 'Accept and claim').waitFor();
  assert.ok(await ngo.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
  await button(ngo, 'Accept and claim').click();
  await ngo.waitForURL(baseURL + '/ngo/claimed-pickups');
  await restaurant.goto('/restaurant/manage-listings');
  const active = (await db.collection('pickups').where('ngoId', '==', uid).get()).docs[0];
  await active.ref.update({
    pickupWindowStart: Timestamp.now(),
    pickupWindowEnd: Timestamp.fromMillis(Date.now() + 14 * 60000),
  });
  for (const page of [ngo, restaurant]) {
    const bell = page.getByRole('button', { name: /^Notifications.*pickup alert/ });
    await bell.click();
    const panel = page.getByRole('region', { name: 'Notification centre' });
    const reminder = panel.getByRole('link').filter({ hasText: foodName });
    await reminder.waitFor();
    assert.match(await reminder.innerText(), /Ends in 1[34]m/);
    const box = await panel.boundingBox();
    assert.ok(box.x >= 0 && box.x + box.width <= page.viewportSize().width);
    await panel.getByRole('button', { name: /Unread only/ }).click();
    assert.equal(await panel.getByRole('button', { name: /Unread only/ }).getAttribute('aria-pressed'), 'true');
    await page.keyboard.press('Escape');
    await panel.waitFor({ state: 'hidden' });
    assert.ok(await bell.evaluate(el => el === document.activeElement));
  }
  await button(restaurant, 'Show pickup code').click();
  await button(restaurant, 'Generate code').click();
  const code = await restaurant.getByLabel('Handoff code').innerText();
  assert.match(code, /^[0-9]{6}$/);
  await ngo.goto('/ngo/claimed-pickups');
  await button(ngo, 'Cancel Claim').click();
  assert.ok(await button(ngo, 'Yes, cancel').isDisabled());
  await ngo.getByRole('combobox', { name: /Cancellation reason/ }).selectOption('Transport unavailable');
  assert.ok(await button(ngo, 'Yes, cancel').isEnabled());
  await button(ngo, 'Keep it').click();
  await notificationButton.click();
  await alerts.getByText('Notification preferences').click();
  assert.ok(await matchToggle.isChecked());
  await alerts.getByText('Pickup alerts').waitFor();
  assert.equal(await matchLink.count(), 0);
  assert.equal(await alerts.getByRole('link').filter({ hasText: foodName }).getAttribute('href'), '/ngo/claimed-pickups');
  const reminders = alerts.getByRole('checkbox', { name: 'Pickup reminders' });
  await reminders.uncheck();
  await alerts.getByText('Pickup alerts').waitFor({ state: 'hidden' });
  await reminders.check();
  await alerts.getByText('Pickup alerts').waitFor();
  await ngo.keyboard.press('Escape');
  await button(ngo, 'Verify pickup').click();
  const proof = db.doc('pickupCodes/' + active.id);
  await proof.update({ issuedAt: Timestamp.fromMillis(Date.now() - 11 * 60000) });
  await ngo.getByLabel('Six-digit code').fill(code);
  const deniedCommit = ngo.waitForResponse(response =>
    response.url().startsWith('http://127.0.0.1:8080/') && response.url().includes(':commit') && response.status() === 403);
  await button(ngo, 'Confirm collection').click();
  await deniedCommit;
  await ngo.getByText(/Code invalid or expired/).waitFor();
  // Chromium also reports the intentionally denied HTTP request to the console.
  const denial = failures.findIndex(message => /^Failed to load resource: .*403/.test(message));
  if (denial !== -1) failures.splice(denial, 1);
  assert.equal((await active.ref.get()).get('status'), 'claimed');
  await button(restaurant, 'Replace code').click();
  await restaurant.waitForFunction(old => document.querySelector('output')?.innerText !== old, code);
  const replacement = await restaurant.getByLabel('Handoff code').innerText();
  const qr = await restaurant.locator('svg[aria-label="Pickup QR code"]').screenshot();
  await ngo.locator('input[type=file]').setInputFiles({ name: 'pickup.png', mimeType: 'image/png', buffer: qr });
  await ngo.waitForFunction(expected => document.querySelector('input[pattern]')?.value === expected, replacement);
  await button(ngo, 'Confirm collection').click();
  await ngo.getByText(/collected and verified/).waitFor();
  for (const page of [ngo, restaurant]) {
    await page.getByRole('button', { name: /^Notifications(, [0-9]+ unread)?$/ }).waitFor();
  }
  await ngo.goto('/ngo/dashboard');
  const ownImpact = ngo.getByRole('region', { name: 'Monthly impact' });
  await ownImpact.getByLabel('Impact metric').selectOption('kg');
  assert.equal(await ownImpact.locator('li strong').last().innerText(), '4');

  // A signed-out visitor sees only the published rollup, never the pickup names.
  const guest = await browser.newPage({ baseURL, viewport: { width: 375, height: 812 } });
  guest.setDefaultTimeout(12000);
  await db.doc('publicImpact/community').delete();
  await guest.goto('/impact', { waitUntil: 'domcontentloaded' });
  await guest.getByText(/after the first impact report/).waitFor();
  const { summary } = await refreshImpact(db, true);
  await guest.goto('/', { waitUntil: 'domcontentloaded' });
  await guest.getByText('Completed pickups', { exact: true }).waitFor();
  await guest.getByRole('link', { name: 'Explore impact' }).click();
  await guest.waitForURL(baseURL + '/impact');
  const chart = guest.getByRole('region', { name: 'Monthly impact' });
  await chart.getByLabel('Impact metric').selectOption('meals');
  await button(chart, '12 months').click();
  assert.equal(await chart.locator('li').count(), 12);
  assert.equal(await chart.locator('li strong').last().innerText(), summary.months.at(-1).meals.toLocaleString('en-IN'));
  assert.ok(await guest.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  assert.ok(!(await guest.locator('body').innerText()).includes(run));
  await button(chart, '3 months').click();
  const csvEvent = guest.waitForEvent('download');
  await button(chart, 'Download CSV').click();
  const csv = await csvEvent;
  const contents = await readFile(await csv.path(), 'utf8');
  assert.equal(contents.trim().split('\n').length, 4);
  assert.ok(!contents.includes(run));
  await guest.close();
  await ngo.goto('/ngo/pickup-history');
  await ngo.getByText(foodName, { exact: true }).first().waitFor();
  assert.equal((await db.doc('impact/' + uid).get()).get('completedCount'), 1);
  await restaurant.setViewportSize({ width: 375, height: 812 });
  const pdfRequests = [];
  restaurant.on('request', request => {
    if (request.url().includes('donationCertificate')) pdfRequests.push(request.url());
  });
  await restaurant.goto('/restaurant/donation-history');
  await restaurant.getByText('1 donation will be included').waitFor();
  assert.equal(pdfRequests.length, 0);
  assert.ok(await restaurant.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  const month = restaurant.getByLabel('Month', { exact: true });
  const currentMonth = await month.inputValue();
  await month.selectOption(currentMonth === '1' ? '2' : '1');
  const download = restaurant.getByRole('button', { name: /Download PDF/ });
  assert.ok(await download.isDisabled());
  await month.selectOption(currentMonth);
  const pending = restaurant.waitForEvent('download');
  await download.click();
  const pdf = await pending;
  assert.match(pdf.suggestedFilename(), /^FoodBridge_Certificate_.*\.pdf$/);
  assert.equal(await pdf.failure(), null);
  assert.ok(pdfRequests.length > 0);
  await ngo.goto('/profile/' + kitchenId);
  await button(ngo, 'Report organization: restaurant' + run).click();
  const orgReport = ngo.getByRole('dialog', { name: 'Report organization' });
  await orgReport.getByRole('combobox').selectOption('Suspected fraud');
  await button(orgReport, 'Submit report').click();
  await orgReport.waitFor({ state: 'hidden' });
  const organization = queue.locator('article').filter({ hasText: 'restaurant' + run });
  await button(organization, 'Suspend account').click();
  await decision.getByRole('combobox').selectOption('Suspected fraud');
  await button(decision, 'Confirm decision').click();
  await decision.waitFor({ state: 'hidden' });
  const banner = restaurant.getByText(/Account suspended/);
  await banner.waitFor();
  await button(queue, 'Suspended').click();
  await button(organization, 'Reinstate account').click();
  await decision.getByRole('combobox').selectOption('Issue corrected');
  await button(decision, 'Confirm decision').click();
  await decision.waitFor({ state: 'hidden' });
  await banner.waitFor({ state: 'hidden' });
  await button(queue, 'Reinstated').click();
  await organization.getByText(/Issue corrected/).waitFor();
  assert.deepEqual(failures, []);
});
