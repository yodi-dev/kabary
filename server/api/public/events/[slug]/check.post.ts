import { defineEventHandler, getRouterParam, readBody, createError, getRequestIP } from 'h3'
import { getDb } from '~/server/utils/db'
import { checkRateLimit } from '~/server/utils/rateLimit'
import { normalizeBirthDate, normalizeNisn } from '~/utils/studentImport'

export default defineEventHandler(async (event) => {
  const slug = getRouterParam(event, 'slug') || ''
  const ip = getRequestIP(event, { xForwardedFor: true }) || 'unknown'

  const rl = checkRateLimit(`check:${ip}:${slug}`, 15, 60_000)
  if (!rl.allowed) {
    throw createError({
      statusCode: 429,
      statusMessage: `Terlalu banyak percobaan pengecekan. Silakan tunggu ${rl.retryAfterSeconds} detik.`
    })
  }

  const body = await readBody<{
    nisn?: string
    birthDate?: string
    previewToken?: string
  }>(event)

  const nisn = normalizeNisn(body?.nisn)
  const birthDate = normalizeBirthDate(body?.birthDate)
  const previewToken = body?.previewToken?.trim() || ''

  if (!nisn || !birthDate) {
    throw createError({
      statusCode: 400,
      statusMessage: 'NISN dan Tanggal Lahir wajib diisi dengan format yang benar.'
    })
  }

  const db = await getDb(event)
  const evt = await db
    .prepare(
      `SELECT id, status, plan, announcement_at, preview_token, graduation_note
       FROM events WHERE slug = ?`
    )
    .bind(slug)
    .first<{
      id: string
      status: string
      plan: string
      announcement_at: string
      preview_token: string
      graduation_note: string | null
    }>()

  if (!evt) {
    throw createError({ statusCode: 404, statusMessage: 'Portal pengumuman tidak ditemukan.' })
  }

  const isPreview = Boolean(previewToken && previewToken === evt.preview_token)
  if (evt.status === 'DRAFT' && !isPreview) {
    throw createError({ statusCode: 404, statusMessage: 'Portal pengumuman belum dipublikasikan.' })
  }

  const announcementMs = Date.parse(evt.announcement_at)
  if (!isPreview && (Number.isNaN(announcementMs) || Date.now() < announcementMs)) {
    throw createError({
      statusCode: 403,
      statusMessage: 'Pengumuman belum dibuka oleh server sekolah. Harap tunggu hingga waktu rilis.'
    })
  }

  const student = await db
    .prepare(
      `SELECT id, nisn, birth_date, birth_place, name, class_name, exam_number,
              status, average_score, grades_json, custom_note, verify_token
       FROM students
       WHERE event_id = ? AND nisn = ? AND birth_date = ?`
    )
    .bind(evt.id, nisn, birthDate)
    .first<{
      id: string
      nisn: string
      birth_date: string
      birth_place: string | null
      name: string
      class_name: string | null
      exam_number: string | null
      status: string
      average_score: number | null
      grades_json: string | null
      custom_note: string | null
      verify_token: string
    }>()

  if (!student) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Data tidak ditemukan. Pastikan NISN dan Tanggal Lahir sudah sesuai.'
    })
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

  const sklToken = evt.plan === 'PRO' && student.status === 'LULUS' ? student.verify_token : null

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
      customNote: student.custom_note
    },
    graduationNote: evt.graduation_note,
    sklToken,
    isPro: evt.plan === 'PRO'
  }
})
