import { defineEventHandler, getRouterParam, readBody, createError } from 'h3'
import { generateId, generateVerifyToken, requireAuthSchool } from '~/server/utils/crypto'
import { getDb } from '~/server/utils/db'
import { isAccountPro } from '~/server/utils/license'
import {
  normalizeBirthDate,
  normalizeGraduationStatus,
  normalizeNisn,
  type StudentGradeItem
} from '~/utils/studentImport'

interface IncomingStudent {
  nisn: string
  name: string
  birthDate: string
  birthPlace?: string | null
  className?: string | null
  examNumber?: string | null
  status?: string
  averageScore?: number | null
  grades?: StudentGradeItem[] | null
  customNote?: string | null
}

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
    mode?: 'replace' | 'upsert'
    students?: IncomingStudent[]
  }>(event)

  const mode = body?.mode === 'replace' ? 'replace' : 'upsert'
  const rawList = Array.isArray(body?.students) ? body.students : []

  if (rawList.length === 0) {
    throw createError({ statusCode: 400, statusMessage: 'Tidak ada data siswa yang dikirim.' })
  }

  // Server-side validation & deduplication
  const cleanMap = new Map<string, IncomingStudent & { status: 'LULUS' | 'TIDAK LULUS' | 'DITUNDA' }>()
  for (let i = 0; i < rawList.length; i++) {
    const item = rawList[i]
    const nisn = normalizeNisn(item?.nisn)
    const birthDate = normalizeBirthDate(item?.birthDate)
    const name = item?.name?.trim() || ''
    const status = normalizeGraduationStatus(item?.status)

    if (!nisn || !birthDate || !name || !status) {
      throw createError({
        statusCode: 400,
        statusMessage: `Baris ke-${i + 1} tidak valid (pastikan NISN, Nama, Tanggal Lahir, dan Status benar).`
      })
    }

    cleanMap.set(nisn, {
      ...item,
      nisn,
      name,
      birthDate,
      status
    })
  }

  const cleanList = Array.from(cleanMap.values())

  // Enforce Freemium quota
  if (!isAccountPro(school.plan, evt.plan)) {
    if (mode === 'replace') {
      if (cleanList.length > freeLimit) {
        throw createError({
          statusCode: 402,
          statusMessage: `Paket Starter (Gratis) dibatasi maksimal ${freeLimit} siswa per pengumuman. Anda mencoba mengimpor ${cleanList.length} siswa. Aktifkan Paket Pro di tab Paket & Aktivasi.`
        })
      }
    } else {
      const { results: existingRows } = await db
        .prepare('SELECT nisn FROM students WHERE event_id = ?')
        .bind(eventId)
        .all<{ nisn: string }>()
      const mergedSet = new Set(existingRows.map((r) => r.nisn))
      for (const s of cleanList) mergedSet.add(s.nisn)

      if (mergedSet.size > freeLimit) {
        throw createError({
          statusCode: 402,
          statusMessage: `Total siswa akan menjadi ${mergedSet.size}, melebihi batas Paket Starter (${freeLimit} siswa). Aktifkan Paket Pro untuk kuota tanpa batas.`
        })
      }
    }
  }

  if (mode === 'replace') {
    await db.prepare('DELETE FROM students WHERE event_id = ?').bind(eventId).run()
  }

  let inserted = 0
  let updated = 0

  for (const s of cleanList) {
    const existing = await db
      .prepare('SELECT id FROM students WHERE event_id = ? AND nisn = ?')
      .bind(eventId, s.nisn)
      .first<{ id: string }>()

    const gradesJson = s.grades && s.grades.length > 0 ? JSON.stringify(s.grades) : null
    const avgScore =
      s.averageScore !== undefined && s.averageScore !== null && Number.isFinite(Number(s.averageScore))
        ? Number(s.averageScore)
        : null

    if (existing) {
      await db
        .prepare(
          `UPDATE students SET
            birth_date = ?, birth_place = ?, name = ?, class_name = ?,
            exam_number = ?, status = ?, average_score = ?, grades_json = ?, custom_note = ?
           WHERE id = ?`
        )
        .bind(
          s.birthDate,
          s.birthPlace?.trim() || null,
          s.name,
          s.className?.trim() || null,
          s.examNumber?.trim() || null,
          s.status,
          avgScore,
          gradesJson,
          s.customNote?.trim() || null,
          existing.id
        )
        .run()
      updated++
    } else {
      await db
        .prepare(
          `INSERT INTO students (
            id, event_id, nisn, birth_date, birth_place, name,
            class_name, exam_number, status, average_score, grades_json,
            custom_note, verify_token, checked_count
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`
        )
        .bind(
          generateId('stu'),
          eventId,
          s.nisn,
          s.birthDate,
          s.birthPlace?.trim() || null,
          s.name,
          s.className?.trim() || null,
          s.examNumber?.trim() || null,
          s.status,
          avgScore,
          gradesJson,
          s.customNote?.trim() || null,
          generateVerifyToken()
        )
        .run()
      inserted++
    }
  }

  return { ok: true, inserted, updated, totalProcessed: cleanList.length }
})
