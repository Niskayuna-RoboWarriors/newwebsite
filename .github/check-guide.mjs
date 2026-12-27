// Makes sure the password saved on GitHub is the one that opens /buildguide
import { readFileSync } from 'node:fs';
const word = (process.env.BUILDGUIDEAUTH || '').trim(), C = crypto.subtle, b = s => Buffer.from(s, 'base64');
if (!word) { console.error('The secret buildguideauth is empty or missing.'); process.exit(1); }
const open = (key, d) => C.decrypt({ name: 'AES-GCM', iv: d.subarray(0, 12) }, key, d.subarray(12));
try {
  const k = JSON.parse(readFileSync('buildguide/key.json')), d = b(k.key);
  const p = await C.importKey('raw', new TextEncoder().encode(word), 'PBKDF2', false, ['deriveKey']);
  const w = await C.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: b(k.salt), iterations: k.rounds }, p, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  const key = await C.importKey('raw', await open(w, d), 'AES-GCM', false, ['decrypt']);
  await open(key, readFileSync('buildguide/guide.bin'));
  console.log('The saved password opens the build guide.');
} catch { console.error('The saved password does not open the build guide. Lock the guide again with the new password.'); process.exit(1); }
