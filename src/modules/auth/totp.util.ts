import { createHmac, timingSafeEqual } from 'node:crypto';

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

export function verifyTotpCode(
  secret: string,
  code: string,
  options?: { window?: number; stepSec?: number; digits?: number; now?: number },
): boolean {
  const normalizedCode = code.trim();
  if (!/^\d{6}$/.test(normalizedCode)) {
    return false;
  }

  const window = options?.window ?? 1;
  const stepSec = options?.stepSec ?? 30;
  const digits = options?.digits ?? 6;
  const now = options?.now ?? Date.now();
  const counter = Math.floor(now / 1000 / stepSec);
  const secretBytes = decodeBase32Secret(secret);

  for (let offset = -window; offset <= window; offset += 1) {
    const candidate = generateTotp(secretBytes, counter + offset, digits);
    if (timingSafeEqual(Buffer.from(candidate), Buffer.from(normalizedCode))) {
      return true;
    }
  }

  return false;
}

function generateTotp(secret: Buffer, counter: number, digits: number): string {
  const buffer = Buffer.alloc(8);
  buffer.writeBigUInt64BE(BigInt(counter));

  const hmac = createHmac('sha1', secret).update(buffer).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const binary =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);

  const otp = binary % 10 ** digits;
  return otp.toString().padStart(digits, '0');
}

function decodeBase32Secret(secret: string): Buffer {
  const normalized = secret.toUpperCase().replace(/=+$/g, '').replace(/[\s-]/g, '');
  let bits = '';

  for (const char of normalized) {
    const index = BASE32_ALPHABET.indexOf(char);
    if (index === -1) {
      throw new Error('AUTH_TOTP_SECRET must be a valid base32 string');
    }
    bits += index.toString(2).padStart(5, '0');
  }

  const bytes: number[] = [];
  for (let index = 0; index + 8 <= bits.length; index += 8) {
    bytes.push(Number.parseInt(bits.slice(index, index + 8), 2));
  }

  return Buffer.from(bytes);
}
