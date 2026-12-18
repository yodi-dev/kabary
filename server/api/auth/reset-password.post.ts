import { defineEventHandler, readBody, createError, getRequestIP } from 'h3'
import { getDb } from '~/server/utils/db'
import { checkRateLimit } from '~/server/utils/rateLimit'
import { consumePasswordResetToken } from '~/server/utils/passwordReset'

export default defineEventHandler(async (event) => {
  const ip = getRequestIP(event, { xForwardedFor: true }) || 'unknown'
  const rl = checkRateLimit(`reset:${ip}`, 10, 60_000)
  if (!rl.allowed) {
    throw createError({
      statusCode: 429,
      statusMessage: `Terlalu banyak percobaan reset sandi. Coba lagi dalam ${rl.retryAfterSeconds} detik.`
    })
  }

  const body = await readBody<{ token?: string; newPassword?: string }>(event)
  const db = await getDb(event)

  await consumePasswordResetToken(db, body?.token || '', body?.newPassword || '')

  return { ok: true }
})
