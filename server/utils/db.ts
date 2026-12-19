import { SCHEMA_SQL } from './schema'

export interface DbPreparedStatement {
  bind(...params: unknown[]): DbBoundStatement
  first<T = Record<string, unknown>>(): Promise<T | null>
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }>
  run(): Promise<{ success: boolean; meta?: Record<string, unknown> }>
}

export interface DbBoundStatement {
  first<T = Record<string, unknown>>(): Promise<T | null>
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }>
  run(): Promise<{ success: boolean; meta?: Record<string, unknown> }>
}

export interface DbAdapter {
  prepare(sql: string): DbPreparedStatement
  exec(sql: string): Promise<void>
  batch(statements: DbBoundStatement[]): Promise<void>
}

interface NodeSqliteStatement {
  get(...params: unknown[]): unknown
  all(...params: unknown[]): unknown[]
  run(...params: unknown[]): { changes: number | bigint; lastInsertRowid: number | bigint }
}

interface NodeSqliteDatabase {
  exec(sql: string): void
  prepare(sql: string): NodeSqliteStatement
}

const initializedDbs = new WeakSet<object>()
let localDbInstance: NodeSqliteDatabase | null = null
let localDbPathUsed: string | null = null

function normalizeParams(params: unknown[]): unknown[] {
  return params.map((p) => (p === undefined ? null : p))
}

function wrapCloudflareD1(d1: any): DbAdapter {
  return {
    prepare(sql: string): DbPreparedStatement {
      const stmt = d1.prepare(sql)
      return {
        bind(...params: unknown[]): DbBoundStatement {
          const bound = stmt.bind(...normalizeParams(params))
          const wrapper: DbBoundStatement & { _rawD1?: unknown } = {
            _rawD1: bound,
            async first<T>() {
              const row = await bound.first()
              return (row ?? null) as T | null
            },
            async all<T>() {
              const res = await bound.all()
              return { results: (res?.results ?? []) as T[] }
            },
            async run() {
              const res = await bound.run()
              return { success: Boolean(res?.success ?? true), meta: res?.meta }
            }
          }
          return wrapper
        },
        async first<T>() {
          const row = await stmt.first()
          return (row ?? null) as T | null
        },
        async all<T>() {
          const res = await stmt.all()
          return { results: (res?.results ?? []) as T[] }
        },
        async run() {
          const res = await stmt.run()
          return { success: Boolean(res?.success ?? true), meta: res?.meta }
        }
      }
    },
    async exec(sql: string) {
      await d1.exec(sql)
    },
    async batch(statements: DbBoundStatement[]) {
      if (statements.length === 0) return
      const rawStmts = statements.map((s) => (s as any)._rawD1).filter(Boolean)
      if (rawStmts.length !== statements.length) {
        for (const s of statements) {
          await s.run()
        }
        return
      }
      await d1.batch(rawStmts)
    }
  }
}

function getLocalSqliteDatabase(): NodeSqliteDatabase {
  const proc = (globalThis as any).process
  const targetPath = proc?.env?.KABARY_DB_PATH || '.data/kabary.sqlite'

  if (localDbInstance && localDbPathUsed === targetPath) {
    return localDbInstance
  }

  const sqliteMod = proc?.getBuiltinModule?.('node:sqlite')
  if (!sqliteMod?.DatabaseSync) {
    throw new Error('SQLite runtime unavailable: neither Cloudflare D1 binding nor Node 22 node:sqlite was found.')
  }

  if (targetPath !== ':memory:') {
    const fsMod = proc?.getBuiltinModule?.('node:fs')
    const pathMod = proc?.getBuiltinModule?.('node:path')
    if (fsMod && pathMod) {
      const dir = pathMod.dirname(targetPath)
      if (!fsMod.existsSync(dir)) {
        fsMod.mkdirSync(dir, { recursive: true })
      }
    }
  }

  const db = new sqliteMod.DatabaseSync(targetPath) as NodeSqliteDatabase
  db.exec('PRAGMA foreign_keys = ON;')
  localDbInstance = db
  localDbPathUsed = targetPath
  return db
}

function wrapNodeSqlite(sqliteDb: NodeSqliteDatabase): DbAdapter {
  return {
    prepare(sql: string): DbPreparedStatement {
      const stmt = sqliteDb.prepare(sql)
      return {
        bind(...params: unknown[]): DbBoundStatement {
          const clean = normalizeParams(params)
          const wrapper: DbBoundStatement & { _runSync?: () => void } = {
            _runSync() {
              stmt.run(...clean)
            },
            async first<T>() {
              const row = stmt.get(...clean)
              return (row ?? null) as T | null
            },
            async all<T>() {
              const rows = stmt.all(...clean)
              return { results: (rows ?? []) as T[] }
            },
            async run() {
              const info = stmt.run(...clean)
              return {
                success: true,
                meta: {
                  changes: Number(info.changes),
                  last_row_id: Number(info.lastInsertRowid)
                }
              }
            }
          }
          return wrapper
        },
        async first<T>() {
          const row = stmt.get()
          return (row ?? null) as T | null
        },
        async all<T>() {
          const rows = stmt.all()
          return { results: (rows ?? []) as T[] }
        },
        async run() {
          const info = stmt.run()
          return {
            success: true,
            meta: {
              changes: Number(info.changes),
              last_row_id: Number(info.lastInsertRowid)
            }
          }
        }
      }
    },
    async exec(sql: string) {
      sqliteDb.exec(sql)
    },
    async batch(statements: DbBoundStatement[]) {
      if (statements.length === 0) return
      sqliteDb.exec('BEGIN')
      try {
        for (const s of statements) {
          const syncFn = (s as any)._runSync
          if (typeof syncFn === 'function') {
            syncFn()
          } else {
            await s.run()
          }
        }
        sqliteDb.exec('COMMIT')
      } catch (err) {
        sqliteDb.exec('ROLLBACK')
        throw err
      }
    }
  }
}

export function resetLocalDbForTests() {
  localDbInstance = null
  localDbPathUsed = null
}

async function ensureV2Columns(db: DbAdapter) {
  const migrations: Array<{ table: string; column: string; ddl: string }> = [
    { table: 'schools', column: 'org_type', ddl: "ALTER TABLE schools ADD COLUMN org_type TEXT NOT NULL DEFAULT 'SEKOLAH'" },
    { table: 'schools', column: 'plan', ddl: "ALTER TABLE schools ADD COLUMN plan TEXT NOT NULL DEFAULT 'FREE'" },
    { table: 'schools', column: 'pro_activated_at', ddl: 'ALTER TABLE schools ADD COLUMN pro_activated_at TEXT' },
    { table: 'schools', column: 'pro_receipt_number', ddl: 'ALTER TABLE schools ADD COLUMN pro_receipt_number TEXT' },
    { table: 'schools', column: 'addons_json', ddl: "ALTER TABLE schools ADD COLUMN addons_json TEXT NOT NULL DEFAULT '{}'" },
    { table: 'schools', column: 'custom_domain', ddl: 'ALTER TABLE schools ADD COLUMN custom_domain TEXT' },

    { table: 'events', column: 'primary_key_label', ddl: "ALTER TABLE events ADD COLUMN primary_key_label TEXT NOT NULL DEFAULT 'NISN'" },
    { table: 'events', column: 'secondary_key_mode', ddl: "ALTER TABLE events ADD COLUMN secondary_key_mode TEXT NOT NULL DEFAULT 'BIRTH_DATE'" },
    { table: 'events', column: 'secondary_key_label', ddl: 'ALTER TABLE events ADD COLUMN secondary_key_label TEXT' },
    { table: 'events', column: 'doc_template', ddl: "ALTER TABLE events ADD COLUMN doc_template TEXT NOT NULL DEFAULT 'SKL'" },
    { table: 'events', column: 'doc_number_format', ddl: 'ALTER TABLE events ADD COLUMN doc_number_format TEXT' },
    { table: 'events', column: 'wa_template', ddl: 'ALTER TABLE events ADD COLUMN wa_template TEXT' },
    { table: 'events', column: 'prestige_config_json', ddl: 'ALTER TABLE events ADD COLUMN prestige_config_json TEXT' },

    { table: 'students', column: 'access_code', ddl: 'ALTER TABLE students ADD COLUMN access_code TEXT' },
    { table: 'students', column: 'doc_number', ddl: 'ALTER TABLE students ADD COLUMN doc_number TEXT' },
    { table: 'students', column: 'row_order', ddl: 'ALTER TABLE students ADD COLUMN row_order INTEGER NOT NULL DEFAULT 0' },
    { table: 'students', column: 'extra_fields_json', ddl: 'ALTER TABLE students ADD COLUMN extra_fields_json TEXT' },

    { table: 'license_codes', column: 'scope', ddl: "ALTER TABLE license_codes ADD COLUMN scope TEXT NOT NULL DEFAULT 'PRO_ACCOUNT'" },
    { table: 'license_codes', column: 'redeemed_school_id', ddl: 'ALTER TABLE license_codes ADD COLUMN redeemed_school_id TEXT' }
  ]

  const columnsByTable = new Map<string, Set<string>>()
  for (const table of ['schools', 'events', 'students', 'license_codes']) {
    const info = await db.prepare(`PRAGMA table_info(${table})`).all<{ name: string }>()
    columnsByTable.set(table, new Set(info.results.map((col) => col.name)))
  }

  for (const item of migrations) {
    const existing = columnsByTable.get(item.table)
    if (existing && !existing.has(item.column)) {
      await db.exec(item.ddl)
      existing.add(item.column)
    }
  }
}

async function seedDemoSchoolIfMissing(db: DbAdapter) {
  const existing = await db
    .prepare('SELECT id FROM schools WHERE id = ?')
    .bind('demo-school-sdn-merdeka')
    .first<{ id: string }>()

  if (existing) return

  const nowIso = new Date().toISOString()

  await db
    .prepare(
      `INSERT INTO schools (
        id, name, npsn, jenjang, kabupaten, provinsi, address,
        kop_header_1, kop_header_2, principal_name, principal_nip,
        logo_url, signature_url, email, password_hash, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(
      'demo-school-sdn-merdeka',
      'SD Negeri Merdeka 01',
      '20299901',
      'SD',
      'Kabupaten Sleman',
      'DI Yogyakarta',
      'Jl. Pendidikan No. 45, Kec. Depok, Kab. Sleman 55281',
      'PEMERINTAH KABUPATEN SLEMAN',
      'DINAS PENDIDIKAN',
      'Dra. Siti Aminah, M.Pd.',
      '197204151998032004',
      '/images/tut-wuri.png',
      null,
      'demo@kabary.awanbeo.my.id',
      'demo-account-locked',
      nowIso
    )
    .run()

  // Event 1: Open demo portal with Pro SKL enabled
  const pastAnnouncement = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
  await db
    .prepare(
      `INSERT INTO events (
        id, school_id, slug, title, event_type, academic_year,
        announcement_at, timezone, theme_color, status, plan,
        preview_token, welcome_note, graduation_note,
        skl_number_format, skl_issue_place_date, skl_intro_text,
        is_demo, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(
      'demo-event-open',
      'demo-school-sdn-merdeka',
      'sdn-merdeka-01-demo',
      'Pengumuman Kelulusan Kelas VI',
      'KELULUSAN',
      '2025/2026',
      pastAnnouncement,
      'WIB',
      'navy',
      'PUBLISHED',
      'PRO',
      'demo-preview-open',
      'Masukkan NISN dan Tanggal Lahir siswa untuk melihat hasil kelulusan serta mengunduh Surat Keterangan Lulus (SKL) resmi.',
      'Selamat kepada siswa yang dinyatakan LULUS. Silakan unduh SKL digital sebagai syarat pendaftaran ke jenjang SMP/MTs, dan hindari konvoi maupun aksi corat-coret seragam.',
      '421.2/108/SDN-M01/VI/2026',
      'Sleman, 2 Juni 2026',
      'Yang bertanda tangan di bawah ini Kepala SD Negeri Merdeka 01 Kabupaten Sleman menerangkan bahwa peserta didik berikut:',
      1,
      nowIso
    )
    .run()

  // Event 2: Server-locked countdown demo (3 days in the future)
  const futureAnnouncement = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString()
  await db
    .prepare(
      `INSERT INTO events (
        id, school_id, slug, title, event_type, academic_year,
        announcement_at, timezone, theme_color, status, plan,
        preview_token, welcome_note, graduation_note,
        skl_number_format, skl_issue_place_date, skl_intro_text,
        is_demo, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(
      'demo-event-countdown',
      'demo-school-sdn-merdeka',
      'smpn-nusantara-countdown-demo',
      'Pengumuman Kelulusan (Demo Countdown)',
      'KELULUSAN',
      '2025/2026',
      futureAnnouncement,
      'WIB',
      'emerald',
      'PUBLISHED',
      'FREE',
      'demo-preview-countdown',
      'Portal akan terbuka otomatis tepat pada waktu yang ditentukan oleh server Kabary (tidak bisa dimajukan melalui jam perangkat).',
      'Harap menjaga ketertiban dan menunggu informasi resmi dari wali kelas.',
      '421.3/045/SMPN-N/VI/2026',
      'Sleman, 2 Juni 2026',
      null,
      1,
      nowIso
    )
    .run()

  const demoGradesBima = JSON.stringify([
    { subject: 'Pendidikan Agama & Budi Pekerti', score: 90 },
    { subject: 'Pendidikan Pancasila', score: 88 },
    { subject: 'Bahasa Indonesia', score: 89 },
    { subject: 'Matematika', score: 87 },
    { subject: 'Ilmu Pengetahuan Alam & Sosial', score: 91 },
    { subject: 'Seni Budaya', score: 88 },
    { subject: 'PJOK', score: 90 },
    { subject: 'Bahasa Inggris', score: 87 }
  ])

  const demoGradesCitra = JSON.stringify([
    { subject: 'Pendidikan Agama & Budi Pekerti', score: 93 },
    { subject: 'Pendidikan Pancasila', score: 91 },
    { subject: 'Bahasa Indonesia', score: 92 },
    { subject: 'Matematika', score: 90 },
    { subject: 'Ilmu Pengetahuan Alam & Sosial', score: 92 },
    { subject: 'Seni Budaya', score: 90 },
    { subject: 'PJOK', score: 91 },
    { subject: 'Bahasa Inggris', score: 91 }
  ])

  const demoStudents = [
    {
      id: 'demo-stu-1',
      eventId: 'demo-event-open',
      nisn: '0134567890',
      birthDate: '2014-05-12',
      birthPlace: 'Sleman',
      name: 'Bima Arya Pratama',
      className: 'VI-A',
      examNumber: '01-001-001',
      status: 'LULUS',
      averageScore: 88.75,
      gradesJson: demoGradesBima,
      customNote: null,
      verifyToken: 'demo-skl-bima-0134567890'
    },
    {
      id: 'demo-stu-2',
      eventId: 'demo-event-open',
      nisn: '0139876543',
      birthDate: '2014-08-21',
      birthPlace: 'Yogyakarta',
      name: 'Citra Kirana Putri',
      className: 'VI-A',
      examNumber: '01-001-002',
      status: 'LULUS',
      averageScore: 91.25,
      gradesJson: demoGradesCitra,
      customNote: 'Peringkat 1 Paralel Kelas VI Tahun Ajaran 2025/2026.',
      verifyToken: 'demo-skl-citra-0139876543'
    },
    {
      id: 'demo-stu-3',
      eventId: 'demo-event-open',
      nisn: '0131122334',
      birthDate: '2014-02-14',
      birthPlace: 'Bantul',
      name: 'Rafi Ahmad Fauzan',
      className: 'VI-B',
      examNumber: '01-002-014',
      status: 'DITUNDA',
      averageScore: null,
      gradesJson: null,
      customNote: 'Harap menghadap Wali Kelas VI-B untuk penyelesaian administrasi perpustakaan.',
      verifyToken: 'demo-skl-rafi-0131122334'
    }
  ]

  for (const stu of demoStudents) {
    await db
      .prepare(
        `INSERT INTO students (
          id, event_id, nisn, birth_date, birth_place, name,
          class_name, exam_number, status, average_score, grades_json,
          custom_note, verify_token, checked_count
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`
      )
      .bind(
        stu.id,
        stu.eventId,
        stu.nisn,
        stu.birthDate,
        stu.birthPlace,
        stu.name,
        stu.className,
        stu.examNumber,
        stu.status,
        stu.averageScore,
        stu.gradesJson,
        stu.customNote,
        stu.verifyToken
      )
      .run()
  }
}

export async function getDb(event?: any): Promise<DbAdapter> {
  const cfDb = event?.context?.cloudflare?.env?.DB
  const db = cfDb ? wrapCloudflareD1(cfDb) : wrapNodeSqlite(getLocalSqliteDatabase())

  const cacheKey = cfDb || localDbInstance
  if (cacheKey && !initializedDbs.has(cacheKey)) {
    if (!cfDb) {
      await db.exec(SCHEMA_SQL)
      await ensureV2Columns(db)
    }
    await seedDemoSchoolIfMissing(db)
    initializedDbs.add(cacheKey)
  }

  return db
}
