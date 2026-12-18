import { defineEventHandler, readBody, createError, getRequestIP } from 'h3'
import { getDb } from '~/server/utils/db'
import {
  getPasswordVersion,
  getValidatedSessionSecret,
  setSessionCookie,
  signSessionToken,
  verifyPassword
} from '~/server/utils/crypto'
import { checkRateLimit } from '~/server/utils/rateLimit'

export default defineEventHandler(async (event) => {
  const ip = getRequestIP(event, { xForwardedFor: true }) || 'unknown'
  const rl = checkRateLimit(`login:${ip}`, 10, 60_000)
  if (!rl.allowed) {
    throw createError({
      statusCode: 429,
      statusMessage: `Terlalu banyak percobaan login. Coba lagi dalam ${rl.retryAfterSeconds} detik.`
    })
  }

  const body = await readBody<{ email?: string; password?: string }>(event)
  const email = body?.email?.trim().toLowerCase() || ''
  const password = body?.password || ''

  if (!email || !password) {
    throw createError({ statusCode: 400, statusMessage: 'Email dan kata sandi wajib diisi.' })
  }

  const db = await getDb(event)
  const school = await db
    .prepare('SELECT id, name, email, password_hash FROM schools WHERE email = ?')
    .bind(email)
    .first<{ id: string; name: string; email: string; password_hash: string }>()

  if (!school || school.password_hash === 'demo-account-locked') {
    throw createError({ statusCode: 401, statusMessage: 'Email atau kata sandi salah.' })
  }

  const valid = await verifyPassword(password, school.password_hash)
  if (!valid) {
    throw createError({ statusCode: 401, statusMessage: 'Email atau kata sandi salah.' })
  }

  const sessionSecret = getValidatedSessionSecret(event)
  const pwdSig = await getPasswordVersion(school.password_hash)
  const token = await signSessionToken(
    { schoolId: school.id, email: school.email, pwdSig },
    sessionSecret
  )
  setSessionCookie(event, token)

  return {
    school: {
      id: school.id,
      name: school.name,
      email: school.email
    }
  }
})
