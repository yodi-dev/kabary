import { defineEventHandler, getHeader, readBody, createError } from 'h3'
import { generateRandomCode } from '~/server/utils/crypto'
import { getDb } from '~/server/utils/db'

export default defineEventHandler(async (event) => {
  const secret = getHeader(event, 'x-admin-secret') || ''
  const config = useRuntimeConfig(event)

  if (!secret || secret !== config.adminSecret) {
    throw createError({ statusCode: 401, statusMessage: 'Admin secret tidak valid.' })
  }

  const body = await readBody<{
    count?: number
    note?: string
    maxUses?: number
  }>(event)

  const count = Math.min(20, Math.max(1, Number(body?.count || 1)))
  const maxUses = Math.min(100, Math.max(1, Number(body?.maxUses || 1)))
  const note = body?.note?.trim() || null
  const nowIso = new Date().toISOString()

  const db = await getDb(event)
  const generated: string[] = []

  for (let i = 0; i < count; i++) {
    const code = generateRandomCode('KABARY-PRO')
    await db
      .prepare(
        `INSERT INTO license_codes (code, plan, note, max_uses, used_count, created_at)
         VALUES (?, 'PRO', ?, ?, 0, ?)`
      )
      .bind(code, note, maxUses, nowIso)
      .run()
    generated.push(code)
  }

  return { codes: generated }
})
