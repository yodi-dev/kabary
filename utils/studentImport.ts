import type { SecondaryKeyMode } from './eventPresets'

export interface StudentGradeItem {
  subject: string
  score: number | string
}

export type GraduationStatus =
  | 'LULUS'
  | 'DITERIMA'
  | 'LOLOS'
  | 'TERDAFTAR'
  | 'TIDAK LULUS'
  | 'BELUM DITERIMA'
  | 'DITUNDA'
  | 'CADANGAN'
  | 'VERIFIKASI'

export interface NormalizedStudentRow {
  nisn: string
  name: string
  birthDate: string
  birthPlace: string | null
  accessCode: string | null
  className: string | null
  examNumber: string | null
  status: GraduationStatus
  averageScore: number | null
  grades: StudentGradeItem[] | null
  customNote: string | null
  docNumber: string | null
  rowOrder: number
  extraFields: Record<string, string> | null
}

export interface SpreadsheetParseResult {
  validStudents: NormalizedStudentRow[]
  errors: { row: number; message: string }[]
  detectedSubjects: string[]
}

export interface SpreadsheetParseOptions {
  secondaryKeyMode?: SecondaryKeyMode
  primaryKeyLabel?: string
  secondaryKeyLabel?: string
}

export function sanitizeExcelCell(val: unknown): string | number {
  if (val === null || val === undefined) return ''
  if (typeof val === 'number') return Number.isFinite(val) ? val : ''
  const str = String(val)
  if (/^[\s]*[=+\-@\t\r]/.test(str)) {
    return `'${str}`
  }
  return str
}

export function normalizeNisn(raw: unknown): string {
  if (raw === null || raw === undefined) return ''
  let str = String(raw).trim()
  if (str.startsWith("'")) {
    str = str.slice(1).trim()
  }
  str = str.replace(/\s+/g, '')
  if (!str) return ''
  // Keep digits/alphanumeric/dash/dot, max 32 chars, preserve leading zeros
  return str.replace(/[^a-zA-Z0-9.-]/g, '').slice(0, 32)
}

function isValidYmd(year: number, month: number, day: number): boolean {
  if (year < 1990 || year > 2030 || month < 1 || month > 12 || day < 1 || day > 31) {
    return false
  }
  const dt = new Date(Date.UTC(year, month - 1, day))
  return (
    dt.getUTCFullYear() === year &&
    dt.getUTCMonth() === month - 1 &&
    dt.getUTCDate() === day
  )
}

function formatYmd(year: number, month: number, day: number): string {
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

export function normalizeBirthDate(raw: unknown): string | null {
  if (raw === null || raw === undefined || raw === '') return null

  if (raw instanceof Date && !Number.isNaN(raw.getTime())) {
    const y = raw.getUTCFullYear()
    const m = raw.getUTCMonth() + 1
    const d = raw.getUTCDate()
    return isValidYmd(y, m, d) ? formatYmd(y, m, d) : null
  }

  // Excel serial date (days since 1899-12-30)
  if (typeof raw === 'number' && Number.isFinite(raw) && raw > 20000 && raw < 60000) {
    const utcMs = Math.round((raw - 25569) * 86400 * 1000)
    const dt = new Date(utcMs)
    const y = dt.getUTCFullYear()
    const m = dt.getUTCMonth() + 1
    const d = dt.getUTCDate()
    return isValidYmd(y, m, d) ? formatYmd(y, m, d) : null
  }

  const str = String(raw).trim().replace(/^'/, '')
  if (!str) return null

  // Numeric string Excel serial
  if (/^\d{5}$/.test(str)) {
    const serial = Number(str)
    if (serial > 20000 && serial < 60000) {
      const utcMs = Math.round((serial - 25569) * 86400 * 1000)
      const dt = new Date(utcMs)
      const y = dt.getUTCFullYear()
      const m = dt.getUTCMonth() + 1
      const d = dt.getUTCDate()
      return isValidYmd(y, m, d) ? formatYmd(y, m, d) : null
    }
  }

  // YYYY-MM-DD or YYYY/MM/DD
  const isoMatch = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/.exec(str)
  if (isoMatch) {
    const y = Number(isoMatch[1])
    const m = Number(isoMatch[2])
    const d = Number(isoMatch[3])
    return isValidYmd(y, m, d) ? formatYmd(y, m, d) : null
  }

  // DD/MM/YYYY or DD-MM-YYYY
  const idMatch = /^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/.exec(str)
  if (idMatch) {
    const d = Number(idMatch[1])
    const m = Number(idMatch[2])
    const y = Number(idMatch[3])
    return isValidYmd(y, m, d) ? formatYmd(y, m, d) : null
  }

  return null
}

export function normalizeGraduationStatus(raw: unknown): GraduationStatus | null {
  if (raw === null || raw === undefined || String(raw).trim() === '') {
    return 'LULUS'
  }
  const upper = String(raw).trim().toUpperCase().replace(/\s+/g, ' ')
  if (upper === 'LULUS') return 'LULUS'
  if (upper === 'DITERIMA') return 'DITERIMA'
  if (upper === 'LOLOS') return 'LOLOS'
  if (upper === 'TERDAFTAR') return 'TERDAFTAR'
  if (upper === 'TIDAK LULUS' || upper === 'BELUM LULUS') return 'TIDAK LULUS'
  if (upper === 'BELUM DITERIMA' || upper === 'TIDAK DITERIMA') return 'BELUM DITERIMA'
  if (upper === 'DITUNDA' || upper === 'TUNDA' || upper === 'PENDING') return 'DITUNDA'
  if (upper === 'CADANGAN') return 'CADANGAN'
  if (upper === 'VERIFIKASI') return 'VERIFIKASI'
  return null
}

function getHeaderValue(row: Record<string, unknown>, aliases: string[]): unknown {
  const entries = Object.entries(row)
  for (const alias of aliases) {
    const found = entries.find(([k]) => k.trim().toLowerCase() === alias.toLowerCase())
    if (found && found[1] !== undefined && found[1] !== null && String(found[1]).trim() !== '') {
      return found[1]
    }
  }
  return undefined
}

export function parseSpreadsheetRows(
  rows: Record<string, unknown>[],
  options: SpreadsheetParseOptions = {}
): SpreadsheetParseResult {
  const secondaryKeyMode: SecondaryKeyMode = options.secondaryKeyMode || 'BIRTH_DATE'
  const validStudents: NormalizedStudentRow[] = []
  const errors: { row: number; message: string }[] = []
  const subjectSet = new Set<string>()
  const seenPrimaryKey = new Set<string>()

  const primaryKeyAliases = [
    ...(options.primaryKeyLabel?.trim() ? [options.primaryKeyLabel.trim()] : []),
    'nisn',
    'nomor nisn',
    'id siswa',
    'nisn / id siswa',
    'nisn/id siswa',
    'no peserta / nisn',
    'nomor pendaftaran',
    'no pendaftaran',
    'id peserta',
    'kode peserta',
    'nomor peserta'
  ]

  const accessCodeAliases = [
    ...(options.secondaryKeyLabel?.trim() ? [options.secondaryKeyLabel.trim()] : []),
    'pin',
    'pin / kode akses',
    'pin/kode akses',
    'kode akses',
    'access_code',
    'pin ujian',
    'token'
  ]

  rows.forEach((row, index) => {
    const rowNumber = index + 2

    const rawNisn = getHeaderValue(row, primaryKeyAliases)
    const rawName = getHeaderValue(row, ['nama', 'nama lengkap', 'nama siswa', 'nama peserta'])
    const rawBirthDate = getHeaderValue(row, [
      'tanggal lahir',
      'tgl lahir',
      'tanggal_lahir',
      'birth_date',
      'ttl'
    ])
    const rawAccessCode = getHeaderValue(row, accessCodeAliases)

    // Skip completely empty trailing rows
    if (!rawNisn && !rawName && !rawBirthDate && !rawAccessCode) {
      return
    }

    const nisn = normalizeNisn(rawNisn)
    if (!nisn || nisn.length < 3) {
      errors.push({ row: rowNumber, message: 'Kunci primer (NISN / ID Peserta) wajib diisi minimal 3 karakter.' })
      return
    }

    if (seenPrimaryKey.has(nisn)) {
      errors.push({ row: rowNumber, message: `Kunci primer duplikat di file: ${nisn}.` })
      return
    }

    const name = rawName ? String(rawName).trim() : ''
    if (!name) {
      errors.push({ row: rowNumber, message: `Nama peserta untuk ${nisn} kosong.` })
      return
    }

    const parsedBirthDate = normalizeBirthDate(rawBirthDate)
    if (secondaryKeyMode === 'BIRTH_DATE' && !parsedBirthDate) {
      errors.push({
        row: rowNumber,
        message: `Format Tanggal Lahir tidak valid untuk ${name} (gunakan YYYY-MM-DD atau DD/MM/YYYY).`
      })
      return
    }
    const birthDate = parsedBirthDate || ''

    const accessCode = rawAccessCode ? String(rawAccessCode).trim().replace(/^'/, '') : null
    if (secondaryKeyMode === 'ACCESS_CODE' && !accessCode) {
      errors.push({
        row: rowNumber,
        message: `PIN / Kode Akses wajib diisi untuk ${name}.`
      })
      return
    }

    const status = normalizeGraduationStatus(getHeaderValue(row, ['status', 'status kelulusan', 'keterangan']))
    if (!status) {
      errors.push({
        row: rowNumber,
        message: `Status tidak dikenali untuk ${name} (gunakan LULUS, DITERIMA, LOLOS, TERDAFTAR, TIDAK LULUS, atau DITUNDA).`
      })
      return
    }

    const birthPlaceVal = getHeaderValue(row, ['tempat lahir', 'tempat_lahir', 'birth_place'])
    const classVal = getHeaderValue(row, ['kelas', 'rombel', 'class_name'])
    const examVal = getHeaderValue(row, ['no peserta', 'nomor ujian', 'no ujian', 'exam_number'])
    const noteVal = getHeaderValue(row, ['catatan', 'catatan khusus', 'custom_note'])
    const docNumberVal = getHeaderValue(row, ['nomor surat', 'no surat', 'doc_number'])
    const avgVal = getHeaderValue(row, ['rata-rata', 'rata rata', 'rata_rata_nilai', 'average'])

    const grades: StudentGradeItem[] = []
    const extraFields: Record<string, string> = {}
    let numericSum = 0
    let numericCount = 0

    for (const [key, val] of Object.entries(row)) {
      const trimmedKey = key.trim()
      const gradeMatch = /^(?:nilai|mapel)\s*[:\-]\s*(.+)$/i.exec(trimmedKey)
      if (gradeMatch && val !== undefined && val !== null && String(val).trim() !== '') {
        const subject = gradeMatch[1].trim()
        subjectSet.add(subject)
        const num = Number(String(val).replace(',', '.'))
        if (Number.isFinite(num)) {
          const rounded = Math.round(num * 100) / 100
          grades.push({ subject, score: rounded })
          numericSum += rounded
          numericCount++
        } else {
          grades.push({ subject, score: String(val).trim() })
        }
        continue
      }

      const infoMatch = /^(?:info|atribut)\s*[:\-]\s*(.+)$/i.exec(trimmedKey)
      if (infoMatch && val !== undefined && val !== null && String(val).trim() !== '') {
        extraFields[infoMatch[1].trim()] = String(val).trim()
      }
    }

    let averageScore: number | null = null
    if (avgVal !== undefined) {
      const parsedAvg = Number(String(avgVal).replace(',', '.'))
      if (Number.isFinite(parsedAvg)) {
        averageScore = Math.round(parsedAvg * 100) / 100
      }
    } else if (numericCount > 0) {
      averageScore = Math.round((numericSum / numericCount) * 100) / 100
    }

    seenPrimaryKey.add(nisn)
    validStudents.push({
      nisn,
      name,
      birthDate,
      birthPlace: birthPlaceVal ? String(birthPlaceVal).trim() : null,
      accessCode,
      className: classVal ? String(classVal).trim() : null,
      examNumber: examVal ? String(examVal).trim() : null,
      status,
      averageScore,
      grades: grades.length > 0 ? grades : null,
      customNote: noteVal ? String(noteVal).trim() : null,
      docNumber: docNumberVal ? String(docNumberVal).trim() : null,
      rowOrder: validStudents.length + 1,
      extraFields: Object.keys(extraFields).length > 0 ? extraFields : null
    })
  })

  return {
    validStudents,
    errors,
    detectedSubjects: Array.from(subjectSet)
  }
}

export function slugifySchoolText(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60)
}
