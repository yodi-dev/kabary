import { defineEventHandler, getRouterParam } from 'h3'
import { getDb } from '~/server/utils/db'
import { verifyPublicDocumentToken } from '~/server/utils/publicDoc'

export default defineEventHandler(async (event) => {
  const token = getRouterParam(event, 'token') || ''
  const db = await getDb(event)

  return verifyPublicDocumentToken(db, token)
})
