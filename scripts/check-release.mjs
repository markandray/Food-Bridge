import { loadEnv } from 'vite';
import process from 'node:process';

const env = loadEnv('production', process.cwd(), 'VITE_');
const fields = ['API_KEY', 'AUTH_DOMAIN', 'PROJECT_ID', 'STORAGE_BUCKET', 'MESSAGING_SENDER_ID', 'APP_ID'];
const missing = fields.map(field => 'VITE_FIREBASE_' + field)
  .filter(key => !env[key]?.trim() || /^your[_-]/i.test(env[key]));
if (missing.length) throw new Error('Set production values for ' + missing.join(', '));
const id = env.VITE_FIREBASE_PROJECT_ID;
if (id.startsWith('demo-') || id !== process.env.FIREBASE_PROJECT_ID) {
  throw new Error('A non-demo FIREBASE_PROJECT_ID must match VITE_FIREBASE_PROJECT_ID.');
}
if (!env.VITE_FIREBASE_APP_ID.startsWith('1:' + env.VITE_FIREBASE_MESSAGING_SENDER_ID + ':web:')) {
  throw new Error('Firebase web application and sender identifiers do not match.');
}
if (env.VITE_ADMIN_INVITE_CODE) throw new Error('Remove the legacy browser invite code.');
console.log('Firebase release settings validated for', id);
