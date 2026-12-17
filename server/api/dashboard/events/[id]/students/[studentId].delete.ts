import { defineEventHandler, getRouterParam, createError } from 'h3'
import { requireAuthSchool } from '~/server/utils/crypto'
import { getDb } from '~/server/utils/db'

export default defineEventHandler(async (event) => {
  const school = await requireAuthSchool(event)
  const eventId = getRouterParam(event, 'id') || ''
  const studentId = getRouterParam(event, 'studentId') || ''

  const db = await getDb(event)
  const evt = await db
    .prepare('SELECT id, is_demo FROM events WHERE id = ? AND school_id = ?')
    .bind(eventId, school.id)
    .first<{ id: string; is_demo: number }>()

  if (!evt) {
    throw createError({ statusCode: 404, statusMessage: 'Event tidak ditemukan.' })
  }
  if (evt.is_demo === 1) {
    throw createError({ statusCode: 403, statusMessage: 'Data demo tidak dapat dihapus.' })
  }

  await db
    .prepare('DELETE FROM students WHERE id = ? AND event_id = ?')
    .bind(studentId, eventId)
    .run()

  return { ok: true }
})
