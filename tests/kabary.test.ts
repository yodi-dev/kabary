import { describe, it, expect, beforeEach } from 'vitest'
import {
  normalizeNisn,
  normalizeBirthDate,
  parseSpreadsheetRows,
  slugifySchoolText
} from '../utils/studentImport'
import { localDateTimeToUtcIso, utcIsoToLocalDateTimeInput } from '../utils/timezone'
import {
  hashPassword,
  verifyPassword,
  signSessionToken,
  verifySessionToken,
  generateId,
  generateRandomCode,
  generateVerifyToken,
  hashTokenSha256
} from '../server/utils/crypto'
import { getDb, resetLocalDbForTests } from '../server/utils/db'
import {
  getCodePrefixForScope,
  isAccountPro,
  parseAddonsJson,
  redeemLicenseCode
} from '../server/utils/license'
import {
  consumePasswordResetToken,
  createPasswordResetToken
} from '../server/utils/passwordReset'

describe('Spreadsheet & Date Normalization', () => {
  it('preserves leading zeros on NISN with Excel apostrophe', () => {
    expect(normalizeNisn("'0012345678")).toBe('0012345678')
    expect(normalizeNisn(' 0134567890 ')).toBe('0134567890')
  })

  it('normalizes YYYY-MM-DD, DD/MM/YYYY, and Excel serial dates', () => {
    expect(normalizeBirthDate('2014-05-12')).toBe('2014-05-12')
    expect(normalizeBirthDate('12/05/2014')).toBe('2014-05-12')
    expect(normalizeBirthDate('12-05-2014')).toBe('2014-05-12')
    // 41771 in Excel serial = 2014-05-12
    expect(normalizeBirthDate(41771)).toBe('2014-05-12')
    expect(normalizeBirthDate('not-a-date')).toBeNull()
  })

  it('extracts dynamic subject grades and calculates average score', () => {
    const result = parseSpreadsheetRows([
      {
        NISN: "'0134567890",
        'Nama Lengkap': 'Bima Arya',
        'Tanggal Lahir': '12/05/2014',
        Kelas: 'VI-A',
        Status: 'LULUS',
        'Nilai: Matematika': 90,
        'Nilai: Bahasa Indonesia': 80
      }
    ])

    expect(result.errors).toHaveLength(0)
    expect(result.validStudents).toHaveLength(1)
    expect(result.validStudents[0].nisn).toBe('0134567890')
    expect(result.validStudents[0].birthDate).toBe('2014-05-12')
    expect(result.validStudents[0].averageScore).toBe(85)
    expect(result.detectedSubjects).toEqual(['Matematika', 'Bahasa Indonesia'])
  })

  it('converts Indonesian timezones accurately to UTC and back', () => {
    const utc = localDateTimeToUtcIso('2026-06-02T20:00', 'WIB')
    expect(utc).toBe('2026-06-02T13:00:00.000Z')
    expect(utcIsoToLocalDateTimeInput(utc, 'WIB')).toBe('2026-06-02T20:00')
    expect(utcIsoToLocalDateTimeInput(utc, 'WITA')).toBe('2026-06-02T21:00')
  })

  it('slugifies school names cleanly', () => {
    expect(slugifySchoolText('SD Negeri 206/VII Simpang Nibung')).toBe('sd-negeri-206vii-simpang-nibung')
  })
})

describe('Edge Crypto (PBKDF2 & HMAC)', () => {
  it('hashes and verifies passwords correctly', async () => {
    const hash = await hashPassword('rahasiaSekolah123')
    expect(hash.startsWith('pbkdf2$100000$')).toBe(true)
    expect(await verifyPassword('rahasiaSekolah123', hash)).toBe(true)
    expect(await verifyPassword('salah', hash)).toBe(false)
  })

  it('signs and verifies session tokens and rejects tampering', async () => {
    const secret = 'test-secret-32-characters-minimum'
    const token = await signSessionToken({ schoolId: 'sch_1', email: 'op@sd.id' }, secret)
    const parsed = await verifySessionToken(token, secret)
    expect(parsed?.schoolId).toBe('sch_1')

    const tampered = token.slice(0, -2) + 'xx'
    expect(await verifySessionToken(tampered, secret)).toBeNull()
  })
})

describe('Database & Business Rules (In-Memory SQLite)', () => {
  beforeEach(() => {
    process.env.KABARY_DB_PATH = ':memory:'
    resetLocalDbForTests()
  })

  it('seeds demo school and enforces exact NISN + birth_date match', async () => {
    const db = await getDb()

    // Demo event exists
    const demoEvt = await db
      .prepare('SELECT id, plan, announcement_at FROM events WHERE slug = ?')
      .bind('sdn-merdeka-01-demo')
      .first<{ id: string; plan: string; announcement_at: string }>()
    expect(demoEvt).not.toBeNull()
    expect(demoEvt?.plan).toBe('PRO')

    // Wrong birth date returns null
    const wrongMatch = await db
      .prepare('SELECT id FROM students WHERE event_id = ? AND nisn = ? AND birth_date = ?')
      .bind(demoEvt!.id, '0134567890', '2000-01-01')
      .first()
    expect(wrongMatch).toBeNull()

    // Exact match returns Bima
    const exactMatch = await db
      .prepare('SELECT name, status FROM students WHERE event_id = ? AND nisn = ? AND birth_date = ?')
      .bind(demoEvt!.id, '0134567890', '2014-05-12')
      .first<{ name: string; status: string }>()
    expect(exactMatch?.name).toBe('Bima Arya Pratama')
    expect(exactMatch?.status).toBe('LULUS')
  })

  it('supports license code generation and single-use Pro upgrade', async () => {
    const db = await getDb()
    const schoolId = generateId('sch')
    const eventId = generateId('evt')
    const now = new Date().toISOString()

    await db
      .prepare(
        `INSERT INTO schools (id, name, email, password_hash, created_at)
         VALUES (?, 'SD Test', 'test@sd.id', 'hash', ?)`
      )
      .bind(schoolId, now)
      .run()

    await db
      .prepare(
        `INSERT INTO events (id, school_id, slug, title, academic_year, announcement_at, preview_token, plan, created_at)
         VALUES (?, ?, 'sd-test-2026', 'Kelulusan', '2025/2026', ?, ?, 'FREE', ?)`
      )
      .bind(eventId, schoolId, now, generateVerifyToken(), now)
      .run()

    const code = generateRandomCode('KABARY-PRO')
    await db
      .prepare(
        `INSERT INTO license_codes (code, plan, max_uses, used_count, created_at)
         VALUES (?, 'PRO', 1, 0, ?)`
      )
      .bind(code, now)
      .run()

    // Redeem once
    const res = await db
      .prepare(
        `UPDATE license_codes SET used_count = used_count + 1, redeemed_event_id = ?
         WHERE code = ? AND used_count < max_uses`
      )
      .bind(eventId, code)
      .run()
    expect(res.meta?.changes).toBe(1)

    await db.prepare(`UPDATE events SET plan = 'PRO' WHERE id = ?`).bind(eventId).run()

    // Second redemption should affect 0 rows
    const res2 = await db
      .prepare(
        `UPDATE license_codes SET used_count = used_count + 1, redeemed_event_id = ?
         WHERE code = ? AND used_count < max_uses`
      )
      .bind('other-event', code)
      .run()
    expect(res2.meta?.changes).toBe(0)
  })

  it('redeems account-level PRO_ACCOUNT and add-on licenses cleanly', async () => {
    const db = await getDb()
    const schoolId = generateId('sch')
    const eventId = generateId('evt')
    const now = new Date().toISOString()

    await db
      .prepare(
        `INSERT INTO schools (id, name, email, password_hash, plan, addons_json, created_at)
         VALUES (?, 'SMPN 1 Kabary', 'op@smpn1.sch.id', 'hash', 'FREE', '{}', ?)`
      )
      .bind(schoolId, now)
      .run()

    await db
      .prepare(
        `INSERT INTO events (id, school_id, slug, title, academic_year, announcement_at, preview_token, plan, status, created_at)
         VALUES (?, ?, 'smpn1-2026', 'Kelulusan', '2025/2026', ?, ?, 'FREE', 'PUBLISHED', ?)`
      )
      .bind(eventId, schoolId, now, generateVerifyToken(), now)
      .run()

    const proCode = generateRandomCode(getCodePrefixForScope('PRO_ACCOUNT'))
    const prestigeCode = generateRandomCode(getCodePrefixForScope('ADDON_PRESTIGE'))
    const wlCode = generateRandomCode(getCodePrefixForScope('ADDON_WHITELABEL'))

    await db
      .prepare(
        `INSERT INTO license_codes (code, plan, scope, max_uses, used_count, created_at)
         VALUES (?, 'PRO', 'PRO_ACCOUNT', 1, 0, ?),
                (?, 'PRO', 'ADDON_PRESTIGE', 1, 0, ?),
                (?, 'PRO', 'ADDON_WHITELABEL', 1, 0, ?)`
      )
      .bind(proCode, now, prestigeCode, now, wlCode, now)
      .run()

    const proRes = await redeemLicenseCode(db, schoolId, proCode)
    expect(proRes.plan).toBe('PRO')
    expect(proRes.proReceiptNumber).toMatch(/^KBR\/BOS\/\d{4}\/\d{2}\/[0-9A-F]{4}$/)

    // Event should also inherit PRO
    const evtRow = await db.prepare('SELECT plan FROM events WHERE id = ?').bind(eventId).first<{ plan: string }>()
    expect(evtRow?.plan).toBe('PRO')
    expect(isAccountPro('PRO', 'FREE')).toBe(true)

    // Duplicate PRO activation or reusing used code must fail
    await expect(redeemLicenseCode(db, schoolId, proCode)).rejects.toThrow()

    // Activate Prestige and White-Label add-ons
    const prestigeRes = await redeemLicenseCode(db, schoolId, prestigeCode)
    expect(prestigeRes.addons.prestige).toBe(true)

    const wlRes = await redeemLicenseCode(db, schoolId, wlCode)
    expect(wlRes.addons.prestige).toBe(true)
    expect(wlRes.addons.whitelabel).toBe(true)

    const schoolRow = await db
      .prepare('SELECT addons_json FROM schools WHERE id = ?')
      .bind(schoolId)
      .first<{ addons_json: string }>()
    expect(parseAddonsJson(schoolRow?.addons_json)).toEqual({ prestige: true, whitelabel: true })
  })

  it('tracks active event count excluding ARCHIVED for Starter quota', async () => {
    const db = await getDb()
    const schoolId = generateId('sch')
    const now = new Date().toISOString()

    await db
      .prepare(
        `INSERT INTO schools (id, name, email, password_hash, plan, created_at)
         VALUES (?, 'SD Starter', 'starter@sd.id', 'hash', 'FREE', ?)`
      )
      .bind(schoolId, now)
      .run()

    await db
      .prepare(
        `INSERT INTO events (id, school_id, slug, title, academic_year, announcement_at, preview_token, status, created_at)
         VALUES ('evt_1', ?, 'sd-starter-1', 'Event 1', '2025/2026', ?, ?, 'ARCHIVED', ?),
                ('evt_2', ?, 'sd-starter-2', 'Event 2', '2025/2026', ?, ?, 'PUBLISHED', ?)`
      )
      .bind(schoolId, now, generateVerifyToken(), now, schoolId, now, generateVerifyToken(), now)
      .run()

    const activeRow = await db
      .prepare(`SELECT COUNT(*) AS cnt FROM events WHERE school_id = ? AND status != 'ARCHIVED'`)
      .bind(schoolId)
      .first<{ cnt: number }>()
    expect(activeRow?.cnt).toBe(1)
  })

  it('creates and consumes hybrid password reset tokens safely', async () => {
    const db = await getDb()
    const schoolId = generateId('sch')
    const now = new Date().toISOString()
    const oldHash = await hashPassword('kataSandiLama1')

    await db
      .prepare(
        `INSERT INTO schools (id, name, email, password_hash, created_at)
         VALUES (?, 'SMA Reset', 'reset@sma.sch.id', ?, ?)`
      )
      .bind(schoolId, oldHash, now)
      .run()

    const { rawToken } = await createPasswordResetToken(db, schoolId, 30)
    const tokenHash = await hashTokenSha256(rawToken)
    const stored = await db
      .prepare('SELECT token_hash, used_at FROM password_resets WHERE school_id = ?')
      .bind(schoolId)
      .first<{ token_hash: string; used_at: string | null }>()
    expect(stored?.token_hash).toBe(tokenHash)
    expect(stored?.used_at).toBeNull()

    // Consume token once
    const consumed = await consumePasswordResetToken(db, rawToken, 'kataSandiBaru2')
    expect(consumed.ok).toBe(true)

    const updatedSchool = await db
      .prepare('SELECT password_hash FROM schools WHERE id = ?')
      .bind(schoolId)
      .first<{ password_hash: string }>()
    expect(await verifyPassword('kataSandiBaru2', updatedSchool!.password_hash)).toBe(true)

    // Reusing the same token must fail
    await expect(consumePasswordResetToken(db, rawToken, 'kataSandiKetiga3')).rejects.toThrow()

    // Expired token must fail
    const expired = await createPasswordResetToken(db, schoolId, -5)
    await expect(consumePasswordResetToken(db, expired.rawToken, 'kataSandiKeempat4')).rejects.toThrow()
  })
})
