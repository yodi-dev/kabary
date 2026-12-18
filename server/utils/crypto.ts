import {
  getCookie,
  setCookie,
  deleteCookie,
  createError,
  getHeader,
  getRequestIP,
  getRequestProtocol,
  type H3Event
} from 'h3'
import { getDb } from './db'
import { checkRateLimit } from './rateLimit'

const encoder = new TextEncoder()
const decoder = new TextDecoder()

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

function fromHex(hex: string): Uint8Array {
  const clean = hex.trim()
  const bytes = new Uint8Array(clean.length / 2)
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16)
  }
  return bytes
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = ''
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i])
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function fromBase64Url(str: string): Uint8Array {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4)
  const binary = atob(padded)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  return bytes
}

function timingSafeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) {
    diff |= a[i] ^ b[i]
  }
  return diff === 0
}

export function timingSafeStringEqual(a: string, b: string): boolean {
  return timingSafeEqual(encoder.encode(a), encoder.encode(b))
}

export async function getPasswordVersion(passwordHash: string): Promise<string> {
  return (await hashTokenSha256(passwordHash)).slice(0, 16)
}

const DEFAULT_DEV_SESSION_SECRET = 'kabary-dev-session-secret-change-in-production-32ch'
const DEFAULT_DEV_ADMIN_SECRET = 'awanbeo-superadmin-changeme'

function isProdRuntime(event: H3Event): boolean {
  return process.env.NODE_ENV === 'production' || Boolean((event as any)?.context?.cloudflare?.env)
}

export function getValidatedSessionSecret(event: H3Event): string {
  const config = useRuntimeConfig(event)
  const secret = String(config.sessionSecret || '')
  if (isProdRuntime(event) && (!secret || secret === DEFAULT_DEV_SESSION_SECRET)) {
    throw createError({
      statusCode: 500,
      statusMessage: 'Konfigurasi NUXT_SESSION_SECRET belum diatur di produksi.'
    })
  }
  return secret
}

export function requireAdminAuth(event: H3Event): void {
  const ip = getRequestIP(event, { xForwardedFor: true }) || 'unknown'
  const rl = checkRateLimit(`admin:${ip}`, 20, 60_000)
  if (!rl.allowed) {
    throw createError({
      statusCode: 429,
      statusMessage: `Terlalu banyak percobaan admin. Coba lagi dalam ${rl.retryAfterSeconds} detik.`
    })
  }

  const config = useRuntimeConfig(event)
  const expected = String(config.adminSecret || '')
  if (isProdRuntime(event) && (!expected || expected === DEFAULT_DEV_ADMIN_SECRET)) {
    throw createError({
      statusCode: 500,
      statusMessage: 'Konfigurasi NUXT_ADMIN_SECRET belum diatur di produksi.'
    })
  }

  const provided = getHeader(event, 'x-admin-secret') || ''
  if (!provided || !expected || !timingSafeStringEqual(provided, expected)) {
    throw createError({ statusCode: 401, statusMessage: 'Admin secret tidak valid.' })
  }
}

export async function hashPassword(password: string): Promise<string> {
  const salt = globalThis.crypto.getRandomValues(new Uint8Array(16))
  const keyMaterial = await globalThis.crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  )
  const derived = await globalThis.crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt,
      iterations: 100000,
      hash: 'SHA-256'
    },
    keyMaterial,
    256
  )
  return `pbkdf2$100000$${toHex(salt)}$${toHex(new Uint8Array(derived))}`
}

export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  const parts = storedHash.split('$')
  if (parts.length !== 4 || parts[0] !== 'pbkdf2') return false

  const iterations = Number(parts[1])
  if (!Number.isFinite(iterations) || iterations < 1000) return false

  const salt = fromHex(parts[2])
  const expected = fromHex(parts[3])

  const keyMaterial = await globalThis.crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  )
  const derived = await globalThis.crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: salt as BufferSource,
      iterations,
      hash: 'SHA-256'
    },
    keyMaterial,
    expected.length * 8
  )
  return timingSafeEqual(new Uint8Array(derived), expected)
}

export interface SessionPayload {
  schoolId: string
  email: string
  pwdSig?: string
  exp: number
}

async function importHmacKey(secret: string) {
  return globalThis.crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  )
}

export async function signSessionToken(
  payload: Omit<SessionPayload, 'exp'>,
  secret: string,
  ttlSeconds = 7 * 24 * 60 * 60
): Promise<string> {
  const fullPayload: SessionPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds
  }
  const body = toBase64Url(encoder.encode(JSON.stringify(fullPayload)))
  const key = await importHmacKey(secret)
  const sig = await globalThis.crypto.subtle.sign('HMAC', key, encoder.encode(body))
  return `${body}.${toBase64Url(new Uint8Array(sig))}`
}

export async function verifySessionToken(
  token: string,
  secret: string
): Promise<SessionPayload | null> {
  const parts = token.split('.')
  if (parts.length !== 2) return null

  const [body, sigB64] = parts
  try {
    const key = await importHmacKey(secret)
    const valid = await globalThis.crypto.subtle.verify(
      'HMAC',
      key,
      fromBase64Url(sigB64) as BufferSource,
      encoder.encode(body)
    )
    if (!valid) return null

    const parsed = JSON.parse(decoder.decode(fromBase64Url(body))) as SessionPayload
    if (!parsed.schoolId || !parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) {
      return null
    }
    return parsed
  } catch {
    return null
  }
}

export const SESSION_COOKIE_NAME = 'kabary_session'

export function setSessionCookie(event: H3Event, token: string) {
  const isHttps =
    process.env.NODE_ENV === 'production' ||
    getRequestProtocol(event, { xForwardedProto: true }) === 'https'
  setCookie(event, SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 7 * 24 * 60 * 60,
    secure: isHttps
  })
}

export function clearSessionCookie(event: H3Event) {
  deleteCookie(event, SESSION_COOKIE_NAME, { path: '/' })
}

export interface AuthSchool {
  id: string
  name: string
  org_type: string
  npsn: string | null
  jenjang: string
  kabupaten: string | null
  provinsi: string | null
  address: string | null
  kop_header_1: string | null
  kop_header_2: string | null
  principal_name: string | null
  principal_nip: string | null
  logo_url: string | null
  signature_url: string | null
  email: string
  plan: string
  pro_activated_at: string | null
  pro_receipt_number: string | null
  addons_json: string
  custom_domain: string | null
  created_at: string
}

export async function getAuthSchool(event: H3Event): Promise<AuthSchool | null> {
  const token = getCookie(event, SESSION_COOKIE_NAME)
  if (!token) return null

  const sessionSecret = getValidatedSessionSecret(event)
  const payload = await verifySessionToken(token, sessionSecret)
  if (!payload) return null

  const db = await getDb(event)
  const row = await db
    .prepare(
      `SELECT id, name, org_type, npsn, jenjang, kabupaten, provinsi, address,
              kop_header_1, kop_header_2, principal_name, principal_nip,
              logo_url, signature_url, email, password_hash, plan, pro_activated_at,
              pro_receipt_number, addons_json, custom_domain, created_at
       FROM schools WHERE id = ?`
    )
    .bind(payload.schoolId)
    .first<AuthSchool & { password_hash: string }>()

  if (!row) return null

  if (payload.pwdSig) {
    const expectedSig = await getPasswordVersion(row.password_hash)
    if (!timingSafeStringEqual(payload.pwdSig, expectedSig)) {
      return null
    }
  }

  const { password_hash: _passwordHash, ...school } = row
  return school
}

export async function requireAuthSchool(event: H3Event): Promise<AuthSchool> {
  const school = await getAuthSchool(event)
  if (!school) {
    throw createError({
      statusCode: 401,
      statusMessage: 'Sesi login berakhir atau belum masuk. Silakan login kembali.'
    })
  }
  return school
}

export function generateId(prefix = ''): string {
  const uuid = globalThis.crypto.randomUUID().replace(/-/g, '')
  return prefix ? `${prefix}_${uuid.slice(0, 16)}` : uuid
}

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

export function generateRandomCode(prefix = 'KABARY-PRO'): string {
  const bytes = globalThis.crypto.getRandomValues(new Uint8Array(8))
  let part1 = ''
  let part2 = ''
  for (let i = 0; i < 4; i++) {
    part1 += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length]
    part2 += CODE_ALPHABET[bytes[i + 4] % CODE_ALPHABET.length]
  }
  return `${prefix}-${part1}-${part2}`
}

export function generateVerifyToken(): string {
  const bytes = globalThis.crypto.getRandomValues(new Uint8Array(12))
  return toBase64Url(bytes)
}

export async function hashTokenSha256(rawToken: string): Promise<string> {
  const digest = await globalThis.crypto.subtle.digest('SHA-256', encoder.encode(rawToken))
  return toHex(new Uint8Array(digest))
}

export function generateResetToken(): string {
  const bytes = globalThis.crypto.getRandomValues(new Uint8Array(32))
  return toBase64Url(bytes)
}
