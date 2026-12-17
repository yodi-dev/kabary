import { defineEventHandler, getRouterParam, readBody, createError } from 'h3'
import { requireAuthSchool } from '~/server/utils/crypto'
import { getDb } from '~/server/utils/db'

export default defineEventHandler(async (event) => {
  const school = await requireAuthSchool(event)
  const eventId = getRouterParam(event, 'id') || ''
  const body = await readBody<{ code?: string }>(event)
  const code = (body?.code || '').trim().toUpperCase()

  if (!code) {
    throw createError({ statusCode: 400, statusMessage: 'Masukkan kode lisensi terlebih dahulu.' })
  }

  const db = await getDb(event)
  const evt = await db
    .prepare('SELECT id, plan, is_demo FROM events WHERE id = ? AND school_id = ?')
    .bind(eventId, school.id)
    .first<{ id: string; plan: string; is_demo: number }>()

  if (!evt) {
    throw createError({ statusCode: 404, statusMessage: 'Event tidak ditemukan.' })
  }
  if (evt.plan === 'PRO') {
    throw createError({ statusCode: 400, statusMessage: 'Event ini sudah berstatus Pro.' })
  }

  const license = await db
    .prepare('SELECT code, plan, max_uses, used_count FROM license_codes WHERE code = ?')
    .bind(code)
    .first<{ code: string; plan: string; max_uses: number; used_count: number }>()

  if (!license) {
    throw createError({ statusCode: 404, statusMessage: 'Kode lisensi tidak valid atau tidak ditemukan.' })
  }
  if (license.used_count >= license.max_uses) {
    throw createError({ statusCode: 409, statusMessage: 'Kode lisensi ini sudah pernah digunakan.' })
  }

  const nowIso = new Date().toISOString()
  await db
    .prepare(
      `UPDATE license_codes
       SET used_count = used_count + 1, redeemed_event_id = ?, redeemed_at = ?
       WHERE code = ? AND used_count < max_uses`
    )
    .bind(eventId, nowIso, code)
    .run()

  await db
    .prepare(`UPDATE events SET plan = 'PRO' WHERE id = ?`)
    .bind(eventId)
    .run()

  return { ok: true, plan: 'PRO' }
})
