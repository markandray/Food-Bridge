const { initializeApp } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
const { onSchedule } = require('firebase-functions/v2/scheduler');
const { expireListings } = require('./expire.cjs');

initializeApp();
exports.expireListings = onSchedule({
  schedule: 'every 5 minutes', timeZone: 'UTC', retryCount: 2, timeoutSeconds: 300,
}, async () => {
  const expired = await expireListings(getFirestore());
  console.info('Listing expiration completed', { expired });
});
