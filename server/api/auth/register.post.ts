import { defineEventHandler, readBody, createError, getRequestIP } from 'h3'
import { getDb } from '~/server/utils/db'
import {
  generateId,
  getPasswordVersion,
  getValidatedSessionSecret,
  hashPassword,
  setSessionCookie,
  signSessionToken
} from '~/server/utils/crypto'
import { checkRateLimit } from '~/server/utils/rateLimit'

export default defineEventHandler(async (event) => {
  const ip = getRequestIP(event, { xForwardedFor: true }) || 'unknown'
  const rl = checkRateLimit(`register:${ip}`, 5, 60_000)
  if (!rl.allowed) {
    throw createError({
      statusCode: 429,
      statusMessage: `Terlalu banyak percobaan pendaftaran. Coba lagi dalam ${rl.retryAfterSeconds} detik.`
    })
  }

  const body = await readBody<{
    schoolName?: string
    orgType?: string
    jenjang?: string
    npsn?: string
    kabupaten?: string
    email?: string
    password?: string
  }>(event)

  const schoolName = body?.schoolName?.trim() || ''
  const allowedOrgTypes = ['SEKOLAH', 'MADRASAH', 'LEMBAGA', 'INSTANSI']
  const rawOrgType = (body?.orgType?.trim() || 'SEKOLAH').toUpperCase()
  const orgType = allowedOrgTypes.includes(rawOrgType) ? rawOrgType : 'SEKOLAH'
  const jenjang = (body?.jenjang?.trim() || 'SD').toUpperCase()
  const npsn = body?.npsn?.trim() || null
  const kabupaten = body?.kabupaten?.trim() || null
  const email = body?.email?.trim().toLowerCase() || ''
  const password = body?.password || ''

  if (schoolName.length < 3) {
    throw createError({ statusCode: 400, statusMessage: 'Nama sekolah minimal 3 karakter.' })
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw createError({ statusCode: 400, statusMessage: 'Format email tidak valid.' })
  }
  if (password.length < 8) {
    throw createError({ statusCode: 400, statusMessage: 'Kata sandi minimal 8 karakter.' })
  }

  const db = await getDb(event)

  const existing = await db
    .prepare('SELECT id FROM schools WHERE email = ?')
    .bind(email)
    .first<{ id: string }>()

  if (existing || email === 'demo@kabary.awanbeo.my.id') {
    throw createError({ statusCode: 409, statusMessage: 'Email sudah terdaftar. Silakan masuk.' })
  }

  const schoolId = generateId('sch')
  const passwordHash = await hashPassword(password)
  const nowIso = new Date().toISOString()

  await db
    .prepare(
      `INSERT INTO schools (
        id, name, org_type, npsn, jenjang, kabupaten, logo_url, email, password_hash, plan, addons_json, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'FREE', '{}', ?)`
    )
    .bind(
      schoolId,
      schoolName,
      orgType,
      npsn,
      jenjang,
      kabupaten,
      '/images/tut-wuri.png',
      email,
      passwordHash,
      nowIso
    )
    .run()

  const sessionSecret = getValidatedSessionSecret(event)
  const pwdSig = await getPasswordVersion(passwordHash)
  const token = await signSessionToken({ schoolId, email, pwdSig }, sessionSecret)
  setSessionCookie(event, token)

  return {
    school: {
      id: schoolId,
      name: schoolName,
      org_type: orgType,
      jenjang,
      email,
      plan: 'FREE'
    },
    starterEventId: null
  }
})
