import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'
export function base32(bytes: Buffer) {
  let bits = 0
  let value = 0
  let result = ''
  for (const byte of bytes) {
    value = (value << 8) | byte
    bits += 8
    while (bits >= 5) {
      result += alphabet[(value >>> (bits - 5)) & 31]
      bits -= 5
    }
  }
  if (bits) result += alphabet[(value << (5 - bits)) & 31]
  return result
}
export const newMfaSecret = () => base32(randomBytes(20))
function decode(secret: string) {
  let bits = 0
  let value = 0
  const bytes: number[] = []
  for (const char of secret) {
    const digit = alphabet.indexOf(char)
    if (digit < 0) throw new Error('Invalid TOTP secret')
    value = (value << 5) | digit
    bits += 5
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 255)
      bits -= 8
    }
  }
  return Buffer.from(bytes)
}
export function totp(secret: string, counter: number, digits = 6, algorithm = 'sha1') {
  const moving = Buffer.alloc(8)
  moving.writeBigUInt64BE(BigInt(counter))
  const mac = createHmac(algorithm, decode(secret)).update(moving).digest()
  const offset = mac[mac.length - 1] & 15
  const value = mac.readUInt32BE(offset) & 0x7fffffff
  return String(value % 10 ** digits).padStart(digits, '0')
}
export function matchingTotp(
  secret: string,
  code: string,
  now = Date.now(),
  lastCounter: number | null = null
) {
  if (!/^\d{6}$/.test(code)) return null
  const current = Math.floor(now / 30000)
  for (const offset of [0, -1, 1]) {
    const counter = current + offset
    if (counter < 0 || (lastCounter !== null && counter <= lastCounter)) continue
    if (timingSafeEqual(Buffer.from(totp(secret, counter)), Buffer.from(code))) return counter
  }
  return null
}
