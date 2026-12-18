import { createError } from 'h3'
import type { DbAdapter } from './db'
import { isAccountPro } from './license'
import { normalizeBirthDate, normalizeNisn } from '../../utils/studentImport'

export const POSITIVE_STATUSES = ['LULUS', 'DITERIMA', 'LOLOS', 'TERDAFTAR']

export interface PublicCheckInput {
  primaryKey?: string
  secondaryKey?: string
  nisn?: string
  birthDate?: string
  previewToken?: string
}

export async function verifyPublicCheck(db: DbAdapter, slug: string, input: PublicCheckInput) {
  const evt = await db
    .prepare(
      `SELECT e.id, e.status, e.plan, e.announcement_at, e.preview_token, e.graduation_note,
              e.primary_key_label, e.secondary_key_mode, e.secondary_key_label,
              s.plan AS school_plan
       FROM events e
       JOIN schools s ON s.id = e.school_id
       WHERE e.slug = ?`
    )
    .bind(slug)
    .first<{
      id: string
      status: string
      plan: string
      announcement_at: string
      preview_token: string
      graduation_note: string | null
      primary_key_label: string | null
      secondary_key_mode: string | null
      secondary_key_label: string | null
      school_plan: string | null
    }>()

  if (!evt) {
    throw createError({ statusCode: 404, statusMessage: 'Portal pengumuman tidak ditemukan.' })
  }

  const previewToken = input.previewToken?.trim() || ''
  const isPreview = Boolean(previewToken && previewToken === evt.preview_token)
  if ((evt.status === 'DRAFT' || evt.status === 'ARCHIVED') && !isPreview) {
    throw createError({ statusCode: 404, statusMessage: 'Portal pengumuman belum dipublikasikan.' })
  }

  const announcementMs = Date.parse(evt.announcement_at)
  if (!isPreview && (Number.isNaN(announcementMs) || Date.now() < announcementMs)) {
    throw createError({
      statusCode: 403,
      statusMessage: 'Pengumuman belum dibuka. Portal akan terbuka otomatis sesuai jadwal resmi sekolah.'
    })
  }

  const pkLabel = evt.primary_key_label || 'NISN'
  const secMode = (evt.secondary_key_mode || 'BIRTH_DATE').toUpperCase()
  const secLabel =
    secMode === 'ACCESS_CODE' ? evt.secondary_key_label || 'PIN / Kode Akses' : 'Tanggal Lahir'

  const primaryKey = normalizeNisn(input.primaryKey ?? input.nisn)
  if (!primaryKey) {
    throw createError({
      statusCode: 400,
      statusMessage: `${pkLabel} wajib diisi dengan format yang benar.`
    })
  }

  const selectCols = `SELECT id, nisn, birth_date, birth_place, access_code, name, class_name, exam_number,
                             status, average_score, grades_json, extra_fields_json, custom_note, verify_token
                      FROM students`

  let student: {
    id: string
    nisn: string
    birth_date: string
    birth_place: string | null
    access_code: string | null
    name: string
    class_name: string | null
    exam_number: string | null
    status: string
    average_score: number | null
    grades_json: string | null
    extra_fields_json: string | null
    custom_note: string | null
    verify_token: string
  } | null = null

  if (secMode === 'BIRTH_DATE') {
    const birthDate = normalizeBirthDate(input.secondaryKey ?? input.birthDate)
    if (!birthDate) {
      throw createError({
        statusCode: 400,
        statusMessage: `${pkLabel} dan ${secLabel} wajib diisi dengan format yang benar.`
      })
    }
    student = await db
      .prepare(`${selectCols} WHERE event_id = ? AND nisn = ? AND birth_date = ? LIMIT 1`)
      .bind(evt.id, primaryKey, birthDate)
      .first()
  } else if (secMode === 'ACCESS_CODE') {
    const accessCode = (input.secondaryKey ?? '').trim()
    if (!accessCode) {
      throw createError({
        statusCode: 400,
        statusMessage: `${pkLabel} dan ${secLabel} wajib diisi.`
      })
    }
    student = await db
      .prepare(
        `${selectCols} WHERE event_id = ? AND nisn = ? AND LOWER(TRIM(COALESCE(access_code, ''))) = LOWER(?) LIMIT 1`
      )
      .bind(evt.id, primaryKey, accessCode)
      .first()
  } else {
    student = await db
      .prepare(`${selectCols} WHERE event_id = ? AND nisn = ? LIMIT 1`)
      .bind(evt.id, primaryKey)
      .first()
  }

  if (!student) {
    const notFoundMsg =
      secMode === 'NONE'
        ? `Data tidak ditemukan. Pastikan ${pkLabel} sudah sesuai dengan kartu peserta.`
        : `Data tidak ditemukan. Pastikan ${pkLabel} dan ${secLabel} sudah sesuai dengan kartu peserta.`
    throw createError({ statusCode: 404, statusMessage: notFoundMsg })
  }

  if (!isPreview) {
    const nowIso = new Date().toISOString()
    await db
      .prepare(
        `UPDATE students
         SET checked_count = checked_count + 1,
             first_checked_at = COALESCE(first_checked_at, ?),
             last_checked_at = ?
         WHERE id = ?`
      )
      .bind(nowIso, nowIso, student.id)
      .run()
  }

  let grades: { subject: string; score: number | string }[] = []
  if (student.grades_json) {
    try {
      grades = JSON.parse(student.grades_json)
    } catch {
      grades = []
    }
  }

  let extraFields: Record<string, string> | null = null
  if (student.extra_fields_json) {
    try {
      extraFields = JSON.parse(student.extra_fields_json)
    } catch {
      extraFields = null
    }
  }

  const isPro = isAccountPro(evt.school_plan, evt.plan)
  const docToken = POSITIVE_STATUSES.includes((student.status || '').toUpperCase())
    ? student.verify_token
    : null

  return {
    student: {
      nisn: student.nisn,
      name: student.name,
      birthDate: student.birth_date,
      birthPlace: student.birth_place,
      className: student.class_name,
      examNumber: student.exam_number,
      status: student.status,
      averageScore: student.average_score,
      grades,
      extraFields,
      customNote: student.custom_note
    },
    graduationNote: evt.graduation_note,
    docToken,
    sklToken: docToken,
    isPro
  }
}
