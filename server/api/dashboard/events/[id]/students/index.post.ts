import { defineEventHandler, getRouterParam, readBody, createError } from 'h3'
import { generateId, generateVerifyToken, requireAuthSchool } from '~/server/utils/crypto'
import { getDb } from '~/server/utils/db'
import { isAccountPro } from '~/server/utils/license'
import {
  normalizeBirthDate,
  normalizeGraduationStatus,
  normalizeNisn
} from '~/utils/studentImport'

export default defineEventHandler(async (event) => {
  const school = await requireAuthSchool(event)
  const eventId = getRouterParam(event, 'id') || ''
  const config = useRuntimeConfig(event)
  const freeLimit = Number(config.public.freeStudentLimit || 50)

  const db = await getDb(event)
  const evt = await db
    .prepare('SELECT id, plan, is_demo FROM events WHERE id = ? AND school_id = ?')
    .bind(eventId, school.id)
    .first<{ id: string; plan: string; is_demo: number }>()

  if (!evt) {
    throw createError({ statusCode: 404, statusMessage: 'Event tidak ditemukan.' })
  }
  if (evt.is_demo === 1) {
    throw createError({ statusCode: 403, statusMessage: 'Data demo tidak dapat diubah.' })
  }

  const body = await readBody<{
    nisn?: string
    name?: string
    birthDate?: string
    birthPlace?: string | null
    className?: string | null
    examNumber?: string | null
    status?: string
    averageScore?: number | null
    customNote?: string | null
  }>(event)

  const nisn = normalizeNisn(body?.nisn)
  const birthDate = normalizeBirthDate(body?.birthDate)
  const name = body?.name?.trim() || ''
  const status = normalizeGraduationStatus(body?.status)

  if (!nisn || !birthDate || !name || !status) {
    throw createError({
      statusCode: 400,
      statusMessage: 'NISN, Nama Lengkap, Tanggal Lahir, dan Status wajib diisi dengan benar.'
    })
  }

  const existing = await db
    .prepare('SELECT id FROM students WHERE event_id = ? AND nisn = ?')
    .bind(eventId, nisn)
    .first<{ id: string }>()

  if (!existing && !isAccountPro(school.plan, evt.plan)) {
    const countRow = await db
      .prepare('SELECT COUNT(*) AS cnt FROM students WHERE event_id = ?')
      .bind(eventId)
      .first<{ cnt: number }>()
    if ((countRow?.cnt ?? 0) >= freeLimit) {
      throw createError({
        statusCode: 402,
        statusMessage: `Kuota Paket Starter (${freeLimit} siswa) sudah penuh. Aktifkan Paket Pro untuk menambah siswa.`
      })
    }
  }

  const avgScore =
    body?.averageScore !== undefined && body?.averageScore !== null && String(body.averageScore) !== ''
      ? Number(body.averageScore)
      : null

  if (existing) {
    await db
      .prepare(
        `UPDATE students SET
          birth_date = ?, birth_place = ?, name = ?, class_name = ?,
          exam_number = ?, status = ?, average_score = ?, custom_note = ?
         WHERE id = ?`
      )
      .bind(
        birthDate,
        body?.birthPlace?.trim() || null,
        name,
        body?.className?.trim() || null,
        body?.examNumber?.trim() || null,
        status,
        Number.isFinite(avgScore) ? avgScore : null,
        body?.customNote?.trim() || null,
        existing.id
      )
      .run()

    return { ok: true, id: existing.id, action: 'updated' }
  }

  const id = generateId('stu')
  await db
    .prepare(
      `INSERT INTO students (
        id, event_id, nisn, birth_date, birth_place, name,
        class_name, exam_number, status, average_score, custom_note,
        verify_token, checked_count
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`
    )
    .bind(
      id,
      eventId,
      nisn,
      birthDate,
      body?.birthPlace?.trim() || null,
      name,
      body?.className?.trim() || null,
      body?.examNumber?.trim() || null,
      status,
      Number.isFinite(avgScore) ? avgScore : null,
      body?.customNote?.trim() || null,
      generateVerifyToken()
    )
    .run()

  return { ok: true, id, action: 'inserted' }
})
