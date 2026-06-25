import { randomBytes } from 'node:crypto';
import { toString as toQr } from 'qrcode';

const DEFAULT_ACCOUNT = 'admin';
const DEFAULT_ISSUER = 'HomePulse';
const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

const issuer = process.argv[2]?.trim() || DEFAULT_ISSUER;
const account = process.argv[3]?.trim() || DEFAULT_ACCOUNT;

const totpSecret = generateBase32Secret(20);
const tokenSecret = randomBytes(48).toString('base64url');
const otpauthUrl = buildOtpAuthUrl({
  issuer,
  account,
  secret: totpSecret,
});

const qr = await toQr(otpauthUrl, { type: 'terminal', small: true });

console.log('Generated HomePulse auth secrets:\n');
console.log(`AUTH_ADMIN_PASSWORD=change-me`);
console.log(`AUTH_TOTP_SECRET=${totpSecret}`);
console.log(`AUTH_TOKEN_SECRET=${tokenSecret}`);
console.log(`AUTH_SESSION_TTL_SEC=43200`);
console.log('');
console.log('Scan this QR code with Google Authenticator / Authy:');
console.log(qr);
console.log(`Or enter manually — account: ${account}, key: ${totpSecret}`);
console.log('');
console.log('Usage:');
console.log('1. Save the env values into .env');
console.log('2. Scan the QR code (or enter the key manually)');
console.log('3. Replace AUTH_ADMIN_PASSWORD with a strong password');

function generateBase32Secret(byteLength) {
  const bytes = randomBytes(byteLength);
  let bits = '';

  for (const value of bytes) {
    bits += value.toString(2).padStart(8, '0');
  }

  let output = '';
  for (let index = 0; index < bits.length; index += 5) {
    const chunk = bits.slice(index, index + 5).padEnd(5, '0');
    output += BASE32_ALPHABET[Number.parseInt(chunk, 2)];
  }

  return output;
}

function buildOtpAuthUrl({ issuer, account, secret }) {
  const label = `${issuer}:${account}`;

  return (
    `otpauth://totp/${encodeURIComponent(label)}` +
    `?secret=${encodeURIComponent(secret)}` +
    `&issuer=${encodeURIComponent(issuer)}` +
    `&algorithm=SHA1&digits=6&period=30`
  );
}
