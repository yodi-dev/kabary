import { defineEventHandler, getRouterParam, readBody, createError } from 'h3'
import { requireAuthSchool } from '~/server/utils/crypto'
import { getDb } from '~/server/utils/db'
import { redeemLicenseCode } from '~/server/utils/license'

export default defineEventHandler(async (event) => {
  const school = await requireAuthSchool(event)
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
