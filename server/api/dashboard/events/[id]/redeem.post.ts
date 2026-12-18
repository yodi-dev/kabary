import { defineEventHandler, getRouterParam, readBody, createError } from 'h3'
import { requireAuthSchool } from '~/server/utils/crypto'
import { getDb } from '~/server/utils/db'
import { redeemLicenseCode } from '~/server/utils/license'
import { checkRateLimit } from '~/server/utils/rateLimit'

export default defineEventHandler(async (event) => {
  const school = await requireAuthSchool(event)
  const rl = checkRateLimit(`redeem:${school.id}`, 10, 60_000)
  if (!rl.allowed) {
    throw createError({
      statusCode: 429,
      statusMessage: `Terlalu banyak percobaan aktivasi kode. Coba lagi dalam ${rl.retryAfterSeconds} detik.`
    })
  }

  const eventId = getRouterParam(event, 'id') || ''
  const body = await readBody<{ code?: string }>(event)

  const db = await getDb(event)
  const evt = await db
    .prepare('SELECT id FROM events WHERE id = ? AND school_id = ?')
    .bind(eventId, school.id)
    .first<{ id: string }>()

  if (!evt) {
    throw createError({ statusCode: 404, statusMessage: 'Event tidak ditemukan.' })
  }

  return redeemLicenseCode(db, school.id, body?.code || '', eventId)
})
