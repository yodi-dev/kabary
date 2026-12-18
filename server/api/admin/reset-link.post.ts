import { defineEventHandler, getHeader, readBody, createError } from 'h3'
import { getDb } from '~/server/utils/db'
import { createPasswordResetToken } from '~/server/utils/passwordReset'

export default defineEventHandler(async (event) => {
  const secret = getHeader(event, 'x-admin-secret') || ''
  const config = useRuntimeConfig(event)

  if (!secret || secret !== config.adminSecret) {
    throw createError({ statusCode: 401, statusMessage: 'Admin secret tidak valid.' })
  }

  const body = await readBody<{ schoolId?: string }>(event)
  const schoolId = body?.schoolId?.trim() || ''
  if (!schoolId) {
    throw createError({ statusCode: 400, statusMessage: 'schoolId wajib diisi.' })
  }

  const db = await getDb(event)
  const school = await db
    .prepare('SELECT id, name, email, password_hash FROM schools WHERE id = ?')
    .bind(schoolId)
    .first<{ id: string; name: string; email: string; password_hash: string }>()

  if (!school || school.password_hash === 'demo-account-locked') {
    throw createError({ statusCode: 404, statusMessage: 'Akun sekolah tidak ditemukan.' })
  }

  const { rawToken, expiresAt } = await createPasswordResetToken(db, school.id, 30)
  const appUrl = String(config.public.appUrl || 'https://kabary.awanbeo.my.id').replace(/\/+$/, '')
  const resetUrl = `${appUrl}/forgot-password?token=${encodeURIComponent(rawToken)}`

  return {
    resetUrl,
    expiresAt,
    schoolName: school.name,
    schoolEmail: school.email
  }
})
