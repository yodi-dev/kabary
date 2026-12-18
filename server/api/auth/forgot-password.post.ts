import { defineEventHandler, readBody, createError, getRequestIP } from 'h3'
import { getDb } from '~/server/utils/db'
import { checkRateLimit } from '~/server/utils/rateLimit'
import { createPasswordResetToken, sendResetEmailViaProvider } from '~/server/utils/passwordReset'

export default defineEventHandler(async (event) => {
  const ip = getRequestIP(event, { xForwardedFor: true }) || 'unknown'
  const rl = checkRateLimit(`forgot:${ip}`, 5, 60_000)
  if (!rl.allowed) {
    throw createError({
      statusCode: 429,
      statusMessage: `Terlalu banyak permintaan reset sandi. Coba lagi dalam ${rl.retryAfterSeconds} detik.`
    })
  }

  const body = await readBody<{ email?: string }>(event)
  const email = body?.email?.trim().toLowerCase() || ''
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw createError({ statusCode: 400, statusMessage: 'Format email tidak valid.' })
  }

  const config = useRuntimeConfig(event)
  const hasEmailProvider = Boolean(config.resendApiKey || config.brevoApiKey)

  const db = await getDb(event)
  const school = await db
    .prepare('SELECT id, name, email, password_hash FROM schools WHERE email = ?')
    .bind(email)
    .first<{ id: string; name: string; email: string; password_hash: string }>()

  let mode: 'email' | 'admin_manual' = hasEmailProvider ? 'email' : 'admin_manual'

  if (school && school.password_hash !== 'demo-account-locked' && hasEmailProvider) {
    const { rawToken } = await createPasswordResetToken(db, school.id, 30)
    const appUrl = String(config.public.appUrl || 'https://kabary.awanbeo.my.id').replace(/\/+$/, '')
    const resetUrl = `${appUrl}/forgot-password?token=${encodeURIComponent(rawToken)}`

    mode = await sendResetEmailViaProvider({
      toEmail: school.email,
      schoolName: school.name,
      resetUrl,
      resendApiKey: config.resendApiKey,
      brevoApiKey: config.brevoApiKey,
      mailFrom: config.mailFrom
    })
  }

  return { ok: true, mode }
})
