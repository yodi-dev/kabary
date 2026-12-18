import { defineEventHandler, getRouterParam, createError } from 'h3'
import { requireAuthSchool } from '~/server/utils/crypto'
import { getDb } from '~/server/utils/db'

export default defineEventHandler(async (event) => {
  const school = await requireAuthSchool(event)
  const id = getRouterParam(event, 'id') || ''

  const db = await getDb(event)
  const evt = await db
    .prepare('SELECT * FROM events WHERE id = ? AND school_id = ?')
    .bind(id, school.id)
    .first()

  if (!evt) {
    throw createError({ statusCode: 404, statusMessage: 'Event pengumuman tidak ditemukan.' })
  }

  const { results: students } = await db
    .prepare(
      `SELECT id, nisn, birth_date, birth_place, access_code, name, class_name, exam_number,
              status, average_score, grades_json, custom_note, doc_number, row_order,
              extra_fields_json, verify_token, checked_count, first_checked_at, last_checked_at
       FROM students
       WHERE event_id = ?
       ORDER BY row_order ASC, class_name ASC, name ASC`
    )
    .bind(id)
    .all()

  return {
    school,
    event: evt,
    students
  }
})
