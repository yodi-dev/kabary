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
  generateVerifyToken
} from '../server/utils/crypto'
import { getDb, resetLocalDbForTests } from '../server/utils/db'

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
})
