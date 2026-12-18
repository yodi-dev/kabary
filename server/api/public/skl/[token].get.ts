import { defineEventHandler, getRouterParam, getQuery } from 'h3'
import { getDb } from '~/server/utils/db'
import { getPublicDocumentByToken } from '~/server/utils/publicDoc'

export default defineEventHandler(async (event) => {
  const token = getRouterParam(event, 'token') || ''
  const query = getQuery(event)
  const preview = typeof query.preview === 'string' ? query.preview : ''
  const config = useRuntimeConfig(event)
  const db = await getDb(event)

  return getPublicDocumentByToken(db, token, {
    preview,
    baseUrl: String(config.public.appUrl || 'https://kabary.awanbeo.my.id')
  })
})
