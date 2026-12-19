import { defineEventHandler, getRouterParam, readBody, createError } from 'h3'
import { requireAuthSchool } from '~/server/utils/crypto'
import { getDb } from '~/server/utils/db'

export default defineEventHandler(async (event) => {
  const school = await requireAuthSchool(event)
  const eventId = getRouterParam(event, 'id') || ''

  const db = await getDb(event)
  const evt = await db
    .prepare('SELECT id, slug, is_demo FROM events WHERE id = ? AND school_id = ?')
    .bind(eventId, school.id)
    .first<{ id: string; slug: string; is_demo: number }>()

  if (!evt) {
    throw createError({ statusCode: 404, statusMessage: 'Event tidak ditemukan.' })
  }
  if (evt.is_demo === 1) {
    throw createError({ statusCode: 403, statusMessage: 'Data demo tidak dapat dihapus.' })
  }

  const body = await readBody<{ confirmSlug?: string }>(event)
  if ((body?.confirmSlug || '').trim() !== evt.slug) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Konfirmasi slug portal tidak sesuai. Penghapusan massal dibatalkan.'
    })
  }

  const res = await db.prepare('DELETE FROM students WHERE event_id = ?').bind(eventId).run()

  return {
    ok: true,
    deletedCount: Number(res.meta?.changes ?? 0)
  }
})
