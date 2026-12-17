export interface StudentGradeItem {
  subject: string
  score: number | string
}

export type GraduationStatus = 'LULUS' | 'TIDAK LULUS' | 'DITUNDA'

export interface NormalizedStudentRow {
  nisn: string
  name: string
  birthDate: string
  birthPlace: string | null
  className: string | null
  examNumber: string | null
  status: GraduationStatus
  averageScore: number | null
  grades: StudentGradeItem[] | null
  customNote: string | null
}

export interface SpreadsheetParseResult {
  validStudents: NormalizedStudentRow[]
  errors: { row: number; message: string }[]
  detectedSubjects: string[]
}

export function normalizeNisn(raw: unknown): string {
  if (raw === null || raw === undefined) return ''
  let str = String(raw).trim()
  if (str.startsWith("'")) {
    str = str.slice(1).trim()
  }
  str = str.replace(/\s+/g, '')
  if (!str) return ''
  // Keep digits/alphanumeric only, max 20 chars, preserve leading zeros
  return str.replace(/[^a-zA-Z0-9-]/g, '').slice(0, 20)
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
  if (upper === 'LULUS' || upper === 'DITERIMA') return 'LULUS'
  if (upper === 'TIDAK LULUS' || upper === 'BELUM LULUS' || upper === 'TIDAK DITERIMA') {
    return 'TIDAK LULUS'
  }
  if (upper === 'DITUNDA' || upper === 'TUNDA' || upper === 'PENDING') return 'DITUNDA'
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

export function parseSpreadsheetRows(rows: Record<string, unknown>[]): SpreadsheetParseResult {
  const validStudents: NormalizedStudentRow[] = []
  const errors: { row: number; message: string }[] = []
  const subjectSet = new Set<string>()
  const seenNisn = new Set<string>()

  rows.forEach((row, index) => {
    const rowNumber = index + 2 // Excel row index (1-based header + 1)

    const rawNisn = getHeaderValue(row, ['nisn', 'nomor nisn', 'id siswa', 'no peserta / nisn'])
    const rawName = getHeaderValue(row, ['nama', 'nama lengkap', 'nama siswa', 'nama peserta'])
    const rawBirthDate = getHeaderValue(row, [
      'tanggal lahir',
      'tgl lahir',
      'tanggal_lahir',
      'birth_date',
      'ttl'
    ])

    // Skip completely empty trailing rows
    if (!rawNisn && !rawName && !rawBirthDate) {
      return
    }

    const nisn = normalizeNisn(rawNisn)
    if (!nisn || nisn.length < 4) {
      errors.push({ row: rowNumber, message: 'NISN wajib diisi (minimal 4 karakter).' })
      return
    }

    if (seenNisn.has(nisn)) {
      errors.push({ row: rowNumber, message: `NISN duplikat di file: ${nisn}.` })
      return
    }

    const name = rawName ? String(rawName).trim() : ''
    if (!name) {
      errors.push({ row: rowNumber, message: `Nama siswa untuk NISN ${nisn} kosong.` })
      return
    }

    const birthDate = normalizeBirthDate(rawBirthDate)
    if (!birthDate) {
      errors.push({
        row: rowNumber,
        message: `Format Tanggal Lahir tidak valid untuk ${name} (gunakan YYYY-MM-DD atau DD/MM/YYYY).`
      })
      return
    }

    const status = normalizeGraduationStatus(getHeaderValue(row, ['status', 'status kelulusan', 'keterangan']))
    if (!status) {
      errors.push({
        row: rowNumber,
        message: `Status tidak dikenali untuk ${name} (gunakan LULUS, TIDAK LULUS, atau DITUNDA).`
      })
      return
    }

    const birthPlaceVal = getHeaderValue(row, ['tempat lahir', 'tempat_lahir', 'birth_place'])
    const classVal = getHeaderValue(row, ['kelas', 'rombel', 'class_name'])
    const examVal = getHeaderValue(row, ['no peserta', 'nomor ujian', 'no ujian', 'exam_number'])
    const noteVal = getHeaderValue(row, ['catatan', 'catatan khusus', 'custom_note'])
    const avgVal = getHeaderValue(row, ['rata-rata', 'rata rata', 'rata_rata_nilai', 'average'])

    // Extract dynamic grade columns: "Nilai: Matematika" or "Mapel: Bahasa Indonesia"
    const grades: StudentGradeItem[] = []
    let numericSum = 0
    let numericCount = 0

    for (const [key, val] of Object.entries(row)) {
      const match = /^(?:nilai|mapel)\s*[:\-]\s*(.+)$/i.exec(key.trim())
      if (match && val !== undefined && val !== null && String(val).trim() !== '') {
        const subject = match[1].trim()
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

    seenNisn.add(nisn)
    validStudents.push({
      nisn,
      name,
      birthDate,
      birthPlace: birthPlaceVal ? String(birthPlaceVal).trim() : null,
      className: classVal ? String(classVal).trim() : null,
      examNumber: examVal ? String(examVal).trim() : null,
      status,
      averageScore,
      grades: grades.length > 0 ? grades : null,
      customNote: noteVal ? String(noteVal).trim() : null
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
