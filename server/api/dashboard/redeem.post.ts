import { defineEventHandler, readBody } from 'h3'
import { requireAuthSchool } from '~/server/utils/crypto'
import { getDb } from '~/server/utils/db'
import { redeemLicenseCode } from '~/server/utils/license'

export default defineEventHandler(async (event) => {
  const school = await requireAuthSchool(event)
  const body = await readBody<{ code?: string }>(event)
  const db = await getDb(event)

  return redeemLicenseCode(db, school.id, body?.code || '')
})
