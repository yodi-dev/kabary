import { describe, it, expect, beforeEach } from 'vitest'
import {
  normalizeNisn,
  normalizeBirthDate,
  parseSpreadsheetRows,
  sanitizeExcelCell,
  slugifySchoolText
} from '../utils/studentImport'
import { resolveDocumentNumber, renderWaBroadcastTemplate } from '../utils/eventPresets'
import { getPortalTheme, PORTAL_THEMES } from '../utils/themes'
import { localDateTimeToUtcIso, utcIsoToLocalDateTimeInput } from '../utils/timezone'
import {
  hashPassword,
  verifyPassword,
  signSessionToken,
  verifySessionToken,
  generateId,
  generateRandomCode,
  generateVerifyToken,
  hashTokenSha256,
  timingSafeStringEqual,
  getPasswordVersion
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
import { verifyPublicCheck } from '../server/utils/publicCheck'
import { getPublicDocumentByToken, verifyPublicDocumentToken } from '../server/utils/publicDoc'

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

  it('sanitizes Excel cells against formula injection', () => {
    expect(sanitizeExcelCell('=SUM(A1:A5)')).toBe("'=SUM(A1:A5)")
    expect(sanitizeExcelCell('+cmd|calc')).toBe("'+cmd|calc")
    expect(sanitizeExcelCell('-1+1')).toBe("'-1+1")
    expect(sanitizeExcelCell('@SUM(1,2)')).toBe("'@SUM(1,2)")
    expect(sanitizeExcelCell('Budi Santoso')).toBe('Budi Santoso')
    expect(sanitizeExcelCell(92.5)).toBe(92.5)
  })

  it('parses spreadsheet rows for ACCESS_CODE and NONE modes with doc number & rowOrder', () => {
    const pinResult = parseSpreadsheetRows(
      [
        {
          'ID Peserta': 'PES-001',
          'Nama Lengkap': 'Anisa Putri',
          PIN: '882910',
          Status: 'LOLOS',
          'Nomor Surat': '421/KHUSUS/01'
        }
      ],
      { secondaryKeyMode: 'ACCESS_CODE' }
    )
    expect(pinResult.errors).toHaveLength(0)
    expect(pinResult.validStudents[0].accessCode).toBe('882910')
    expect(pinResult.validStudents[0].docNumber).toBe('421/KHUSUS/01')
    expect(pinResult.validStudents[0].rowOrder).toBe(1)

    const noneResult = parseSpreadsheetRows(
      [
        {
          'NISN / ID Siswa': '0139998887',
          'Nama Lengkap': 'Dika Pratama',
          Kelas: 'VII-B',
          Status: 'TERDAFTAR'
        }
      ],
      { secondaryKeyMode: 'NONE', primaryKeyLabel: 'NISN / ID Siswa' }
    )
    expect(noneResult.errors).toHaveLength(0)
    expect(noneResult.validStudents[0].nisn).toBe('0139998887')
    expect(noneResult.validStudents[0].birthDate).toBe('')
    expect(noneResult.validStudents[0].status).toBe('TERDAFTAR')

    const customLabelResult = parseSpreadsheetRows(
      [
        {
          'No. Induk': 'IND-042',
          'Nama Lengkap': 'Sari Wulandari',
          'Kode Unik': '778899',
          Status: 'LOLOS'
        }
      ],
      {
        secondaryKeyMode: 'ACCESS_CODE',
        primaryKeyLabel: 'No. Induk',
        secondaryKeyLabel: 'Kode Unik'
      }
    )
    expect(customLabelResult.errors).toHaveLength(0)
    expect(customLabelResult.validStudents[0].nisn).toBe('IND-042')
    expect(customLabelResult.validStudents[0].accessCode).toBe('778899')
  })

  it('resolves document numbers for collective, {NO_URUT}, and Excel override', () => {
    expect(
      resolveDocumentNumber({
        eventDocFormat: '421.2/108/SDN-01/VI/2026',
        rowOrder: 12
      })
    ).toBe('421.2/108/SDN-01/VI/2026')

    expect(
      resolveDocumentNumber({
        eventDocFormat: '421.2/{NO_URUT}/SDN-01/VI/2026',
        rowOrder: 12
      })
    ).toBe('421.2/012/SDN-01/VI/2026')

    expect(
      resolveDocumentNumber({
        studentDocNumber: '421.2/OVERRIDE/099',
        eventDocFormat: '421.2/{NO_URUT}/SDN-01/VI/2026',
        rowOrder: 1
      })
    ).toBe('421.2/OVERRIDE/099')
  })

  it('provides 5 curated portal themes and maps legacy emerald to madrasah', () => {
    expect(Object.keys(PORTAL_THEMES)).toEqual(['teal', 'navy', 'madrasah', 'maroon', 'royal'])
    expect(getPortalTheme('emerald').key).toBe('madrasah')
    expect(getPortalTheme('unknown').key).toBe('teal')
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

  it('enforces anti-IDOR event isolation and supports full student purge', async () => {
    const db = await getDb()
    const now = new Date().toISOString()

    await db
      .prepare(
        `INSERT INTO schools (id, name, email, password_hash, created_at)
         VALUES ('sch_a', 'Sekolah A', 'a@sch.id', 'hash', ?),
                ('sch_b', 'Sekolah B', 'b@sch.id', 'hash', ?)`
      )
      .bind(now, now)
      .run()

    await db
      .prepare(
        `INSERT INTO events (id, school_id, slug, title, academic_year, announcement_at, preview_token, created_at)
         VALUES ('evt_a', 'sch_a', 'event-a', 'Event A', '2025/2026', ?, ?, ?)`
      )
      .bind(now, generateVerifyToken(), now)
      .run()

    await db
      .prepare(
        `INSERT INTO students (id, event_id, nisn, birth_date, name, verify_token)
         VALUES ('stu_a1', 'evt_a', '001', '2014-01-01', 'Siswa A1', ?),
                ('stu_a2', 'evt_a', '002', '2014-01-02', 'Siswa A2', ?)`
      )
      .bind(generateVerifyToken(), generateVerifyToken())
      .run()

    // School B cannot access School A's event
    const idorCheck = await db
      .prepare('SELECT id FROM events WHERE id = ? AND school_id = ?')
      .bind('evt_a', 'sch_b')
      .first()
    expect(idorCheck).toBeNull()

    // School A purges students
    const purgeRes = await db.prepare('DELETE FROM students WHERE event_id = ?').bind('evt_a').run()
    expect(purgeRes.meta?.changes).toBe(2)
  })

  it('enforces server-locked countdown, preview bypass, and flexible check modes (BIRTH_DATE, ACCESS_CODE, NONE)', async () => {
    const db = await getDb()
    const now = new Date().toISOString()
    const past = new Date(Date.now() - 60_000).toISOString()
    const future = new Date(Date.now() + 3600_000).toISOString()

    await db
      .prepare(
        `INSERT INTO schools (id, name, email, password_hash, plan, created_at)
         VALUES ('sch_pub', 'SMA Publik', 'pub@sch.id', 'hash', 'FREE', ?)`
      )
      .bind(now)
      .run()

    // 1. Future countdown event (BIRTH_DATE, Starter FREE)
    await db
      .prepare(
        `INSERT INTO events (id, school_id, slug, title, academic_year, announcement_at, preview_token, status, plan, primary_key_label, secondary_key_mode, created_at)
         VALUES ('evt_future', 'sch_pub', 'portal-future', 'Kelulusan', '2025/2026', ?, 'prev_future', 'PUBLISHED', 'FREE', 'NISN', 'BIRTH_DATE', ?)`
      )
      .bind(future, now)
      .run()

    await db
      .prepare(
        `INSERT INTO students (id, event_id, nisn, birth_date, name, status, verify_token, checked_count)
         VALUES ('stu_f1', 'evt_future', '0123456789', '2014-05-12', 'Rani Starter', 'LULUS', 'tok_f1', 0)`
      )
      .run()

    // Blocked before announcement_at
    await expect(
      verifyPublicCheck(db, 'portal-future', { primaryKey: '0123456789', secondaryKey: '2014-05-12' })
    ).rejects.toThrow()

    // Preview token bypasses lock and does not increment checked_count
    const prevRes = await verifyPublicCheck(db, 'portal-future', {
      primaryKey: '0123456789',
      secondaryKey: '2014-05-12',
      previewToken: 'prev_future'
    })
    expect(prevRes.student.name).toBe('Rani Starter')
    expect(prevRes.docToken).toBe('tok_f1') // Starter still gets PDF docToken!

    const stuAfterPrev = await db
      .prepare('SELECT checked_count FROM students WHERE id = ?')
      .bind('stu_f1')
      .first<{ checked_count: number }>()
    expect(stuAfterPrev?.checked_count).toBe(0)

    // 2. Open ACCESS_CODE event
    await db
      .prepare(
        `INSERT INTO events (id, school_id, slug, title, academic_year, announcement_at, preview_token, status, plan, primary_key_label, secondary_key_mode, secondary_key_label, created_at)
         VALUES ('evt_pin', 'sch_pub', 'portal-pin', 'Seleksi Beasiswa', '2025/2026', ?, 'prev_pin', 'PUBLISHED', 'FREE', 'ID Peserta', 'ACCESS_CODE', 'PIN Ujian', ?)`
      )
      .bind(past, now)
      .run()

    await db
      .prepare(
        `INSERT INTO students (id, event_id, nisn, birth_date, access_code, name, status, verify_token, checked_count)
         VALUES ('stu_p1', 'evt_pin', 'PES-001', '', 'AB12CD', 'Andi Pin', 'LOLOS', 'tok_p1', 0)`
      )
      .run()

    await expect(
      verifyPublicCheck(db, 'portal-pin', { primaryKey: 'PES-001', secondaryKey: 'SALAH' })
    ).rejects.toThrow()

    const pinRes = await verifyPublicCheck(db, 'portal-pin', {
      primaryKey: 'PES-001',
      secondaryKey: ' ab12cd '
    })
    expect(pinRes.student.name).toBe('Andi Pin')
    expect(pinRes.docToken).toBe('tok_p1')

    // 3. Open NONE mode event
    await db
      .prepare(
        `INSERT INTO events (id, school_id, slug, title, academic_year, announcement_at, preview_token, status, plan, primary_key_label, secondary_key_mode, created_at)
         VALUES ('evt_none', 'sch_pub', 'portal-none', 'Pembagian Kelas', '2025/2026', ?, 'prev_none', 'PUBLISHED', 'FREE', 'NISN', 'NONE', ?)`
      )
      .bind(past, now)
      .run()

    await db
      .prepare(
        `INSERT INTO students (id, event_id, nisn, birth_date, name, class_name, status, verify_token, checked_count)
         VALUES ('stu_n1', 'evt_none', '0998877665', '', 'Sari Kelas', 'VII-A', 'TERDAFTAR', 'tok_n1', 0)`
      )
      .run()

    const noneRes = await verifyPublicCheck(db, 'portal-none', { primaryKey: '0998877665' })
    expect(noneRes.student.name).toBe('Sari Kelas')
    expect(noneRes.student.className).toBe('VII-A')
  })

  it('generates Starter and Pro official documents with QR SVG, resolved doc numbers, and verification', async () => {
    const db = await getDb()
    const now = new Date().toISOString()
    const past = new Date(Date.now() - 60_000).toISOString()
    const future = new Date(Date.now() + 3600_000).toISOString()

    await db
      .prepare(
        `INSERT INTO schools (id, name, email, password_hash, plan, created_at)
         VALUES ('sch_doc_free', 'SD Starter Doc', 'docfree@sd.id', 'hash', 'FREE', ?),
                ('sch_doc_pro', 'SMA Pro Doc', 'docpro@sma.id', 'hash', 'PRO', ?)`
      )
      .bind(now, now)
      .run()

    await db
      .prepare(
        `INSERT INTO events (id, school_id, slug, title, academic_year, announcement_at, timezone, preview_token, status, plan, doc_template, doc_number_format, created_at)
         VALUES ('evt_doc_free', 'sch_doc_free', 'doc-free', 'Kelulusan', '2025/2026', ?, 'WITA', 'prev_df', 'PUBLISHED', 'FREE', 'SKL', '421.2/{NO_URUT}/SD/VI/2026', ?),
                ('evt_doc_pro', 'sch_doc_pro', 'doc-pro', 'SPMB', '2025/2026', ?, 'WIB', 'prev_dp', 'PUBLISHED', 'PRO', 'SPMB', '422/{NO_URUT}/SMA/2026', ?)`
      )
      .bind(past, now, future, now)
      .run()

    await db
      .prepare(
        `INSERT INTO students (id, event_id, nisn, birth_date, name, status, row_order, verify_token)
         VALUES ('stu_df1', 'evt_doc_free', '0111', '2014-01-01', 'Budi Starter', 'LULUS', 7, 'vtok_df1'),
                ('stu_df2', 'evt_doc_free', '0222', '2014-01-02', 'Tono Tunda', 'DITUNDA', 8, 'vtok_df2'),
                ('stu_dp1', 'evt_doc_pro', '0333', '2014-01-03', 'Ani Pro', 'DITERIMA', 1, 'vtok_dp1')`
      )
      .run()

    await db
      .prepare(`UPDATE students SET doc_number = '422/KHUSUS/099' WHERE id = 'stu_dp1'`)
      .run()

    // Starter positive student gets document + QR SVG + {NO_URUT} resolved
    const freeDoc = await getPublicDocumentByToken(db, 'vtok_df1', {
      baseUrl: 'https://kabary.awanbeo.my.id'
    })
    expect(freeDoc.isPro).toBe(false)
    expect(freeDoc.event.docNumber).toBe('421.2/007/SD/VI/2026')
    expect(freeDoc.qrSvg).toContain('<svg')
    expect(freeDoc.verifyUrl).toBe('https://kabary.awanbeo.my.id/verify/vtok_df1')

    // Verify endpoint accepts Starter positive student
    const verifiedFree = await verifyPublicDocumentToken(db, 'vtok_df1')
    expect(verifiedFree.verified).toBe(true)
    expect(verifiedFree.document.docNumber).toBe('421.2/007/SD/VI/2026')

    // Non-positive student rejected
    await expect(
      getPublicDocumentByToken(db, 'vtok_df2', { baseUrl: 'https://kabary.awanbeo.my.id' })
    ).rejects.toThrow()
    await expect(verifyPublicDocumentToken(db, 'vtok_df2')).rejects.toThrow()

    // Future Pro event blocked without preview, allowed with preview + Excel doc_number override
    await expect(
      getPublicDocumentByToken(db, 'vtok_dp1', { baseUrl: 'https://kabary.awanbeo.my.id' })
    ).rejects.toThrow()
    await expect(verifyPublicDocumentToken(db, 'vtok_dp1')).rejects.toThrow()

    const proDoc = await getPublicDocumentByToken(db, 'vtok_dp1', {
      preview: 'prev_dp',
      baseUrl: 'https://kabary.awanbeo.my.id'
    })
    expect(proDoc.isPro).toBe(true)
    expect(proDoc.event.docHeading).toBe('BUKTI DITERIMA SELEKSI SPMB / PPDB')
    expect(proDoc.event.docNumber).toBe('422/KHUSUS/099')

    // Archived event blocked from QR verification even if announcement_at is in the past
    await db.prepare(`UPDATE events SET status = 'ARCHIVED' WHERE id = 'evt_doc_free'`).run()
    await expect(verifyPublicDocumentToken(db, 'vtok_df1')).rejects.toThrow()
  })

  it('supports timingSafeStringEqual, password version rotation on reset, and atomic db.batch upsert', async () => {
    expect(timingSafeStringEqual('secret-abc', 'secret-abc')).toBe(true)
    expect(timingSafeStringEqual('secret-abc', 'secret-xyz')).toBe(false)
    expect(timingSafeStringEqual('short', 'longer-string')).toBe(false)

    const hashA = await hashPassword('PasswordAwal123!')
    const hashB = await hashPassword('PasswordBaru456!')
    const verA = await getPasswordVersion(hashA)
    const verB = await getPasswordVersion(hashB)
    expect(verA).toHaveLength(16)
    expect(verA).not.toBe(verB)

    const db = await getDb()
    const now = new Date().toISOString()
    const past = new Date(Date.now() - 60_000).toISOString()

    await db
      .prepare(
        `INSERT INTO schools (id, name, email, password_hash, plan, created_at)
         VALUES ('sch_batch', 'SMP Batch', 'batch@smp.id', ?, 'PRO', ?)`
      )
      .bind(hashA, now)
      .run()

    await db
      .prepare(
        `INSERT INTO events (id, school_id, slug, title, academic_year, announcement_at, preview_token, status, plan, created_at)
         VALUES ('evt_batch', 'sch_batch', 'smp-batch', 'Kelulusan', '2025/2026', ?, 'prev_b', 'PUBLISHED', 'PRO', ?)`
      )
      .bind(past, now)
      .run()

    const upsert = db.prepare(
      `INSERT INTO students (
        id, event_id, nisn, birth_date, name, status, row_order, verify_token, checked_count
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0)
      ON CONFLICT(event_id, nisn) DO UPDATE SET
        name = excluded.name,
        status = excluded.status,
        row_order = excluded.row_order`
    )

    await db.batch([
      upsert.bind('stu_b1', 'evt_batch', '0011', '2012-01-01', 'Siswa Satu', 'LULUS', 1, 'tok_b1'),
      upsert.bind('stu_b2', 'evt_batch', '0022', '2012-01-02', 'Siswa Dua', 'DITUNDA', 2, 'tok_b2')
    ])

    // Upsert update preserves verify_token
    await db.batch([
      upsert.bind('stu_b2_new', 'evt_batch', '0022', '2012-01-02', 'Siswa Dua Revisi', 'LULUS', 2, 'tok_b2_new')
    ])

    const updatedRow = await db
      .prepare('SELECT name, status, verify_token FROM students WHERE event_id = ? AND nisn = ?')
      .bind('evt_batch', '0022')
      .first<{ name: string; status: string; verify_token: string }>()

    expect(updatedRow?.name).toBe('Siswa Dua Revisi')
    expect(updatedRow?.status).toBe('LULUS')
    expect(updatedRow?.verify_token).toBe('tok_b2')
  })

  it('renders custom WA broadcast template variables and persists wa_template column', async () => {
    const rendered = renderWaBroadcastTemplate(
      'Assalamualaikum {NAMA_SEKOLAH}: {JUDUL_EVENT} ({TAHUN_AJARAN}) buka {JADWAL}. Cek: {LINK_PORTAL}. {KUNCI_CEK}',
      {
        schoolName: 'SMPN 1 Contoh',
        eventTitle: 'Kelulusan',
        academicYear: '2025/2026',
        schedule: '2 Juni 2026 10:00 WIB',
        portalUrl: 'https://kabary.awanbeo.my.id/s/smpn1',
        keyInstruction: 'Siapkan NISN.'
      }
    )
    expect(rendered).toBe(
      'Assalamualaikum SMPN 1 Contoh: Kelulusan (2025/2026) buka 2 Juni 2026 10:00 WIB. Cek: https://kabary.awanbeo.my.id/s/smpn1. Siapkan NISN.'
    )

    const fallback = renderWaBroadcastTemplate('', {
      schoolName: 'SDN Demo',
      eventTitle: 'PPDB',
      academicYear: '2026/2027',
      schedule: '1 Juli 2026',
      portalUrl: 'https://kabary.awanbeo.my.id/s/sdn-demo',
      keyInstruction: 'Siapkan No Pendaftaran.'
    })
    expect(fallback).toContain('SDN Demo')
    expect(fallback).toContain('https://kabary.awanbeo.my.id/s/sdn-demo')

    const db = await getDb()
    await db
      .prepare('UPDATE events SET wa_template = ? WHERE id = ?')
      .bind('Halo {NAMA_SEKOLAH}', 'demo-event-open')
      .run()
    const row = await db
      .prepare('SELECT wa_template FROM events WHERE id = ?')
      .bind('demo-event-open')
      .first<{ wa_template: string }>()
    expect(row?.wa_template).toBe('Halo {NAMA_SEKOLAH}')
  })
})
