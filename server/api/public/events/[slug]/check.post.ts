import { defineEventHandler, getRouterParam, readBody, createError, getRequestIP } from 'h3'
import { getDb } from '~/server/utils/db'
import { checkRateLimit } from '~/server/utils/rateLimit'
import { verifyPublicCheck, type PublicCheckInput } from '~/server/utils/publicCheck'

export default defineEventHandler(async (event) => {
  const slug = getRouterParam(event, 'slug') || ''
  const ip = getRequestIP(event, { xForwardedFor: true }) || 'unknown'

  const rl = checkRateLimit(`check:${ip}:${slug}`, 15, 60_000)
  if (!rl.allowed) {
    throw createError({
      statusCode: 429,
      statusMessage: `Terlalu banyak percobaan pengecekan. Silakan tunggu ${rl.retryAfterSeconds} detik.`
    })
  }

  const body = await readBody<PublicCheckInput>(event)
  const db = await getDb(event)

  return verifyPublicCheck(db, slug, body || {})
})
