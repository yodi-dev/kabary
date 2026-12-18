import { defineEventHandler, readBody } from 'h3'
import { generateRandomCode, requireAdminAuth } from '~/server/utils/crypto'
import { getDb } from '~/server/utils/db'
import { getCodePrefixForScope, type LicenseScope } from '~/server/utils/license'

const ALLOWED_SCOPES: LicenseScope[] = ['PRO_ACCOUNT', 'ADDON_PRESTIGE', 'ADDON_WHITELABEL']

export default defineEventHandler(async (event) => {
  requireAdminAuth(event)

  const body = await readBody<{
    scope?: string
    count?: number
    note?: string
    maxUses?: number
  }>(event)

  const rawScope = (body?.scope || 'PRO_ACCOUNT').trim().toUpperCase() as LicenseScope
  const scope: LicenseScope = ALLOWED_SCOPES.includes(rawScope) ? rawScope : 'PRO_ACCOUNT'
  const count = Math.min(20, Math.max(1, Math.floor(Number(body?.count || 1))))
  const maxUses = Math.min(100, Math.max(1, Math.floor(Number(body?.maxUses || 1))))
  const note = body?.note?.trim() || null
  const nowIso = new Date().toISOString()
  const prefix = getCodePrefixForScope(scope)

  const db = await getDb(event)
  const generated: string[] = []

  for (let i = 0; i < count; i++) {
    const code = generateRandomCode(prefix)
    await db
      .prepare(
        `INSERT INTO license_codes (code, plan, scope, note, max_uses, used_count, created_at)
         VALUES (?, 'PRO', ?, ?, ?, 0, ?)`
      )
      .bind(code, scope, note, maxUses, nowIso)
      .run()
    generated.push(code)
  }

  return { scope, codes: generated }
})
