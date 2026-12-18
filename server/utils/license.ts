import { createError } from 'h3'
import type { DbAdapter } from './db'

export interface SchoolAddons {
  prestige?: boolean
  whitelabel?: boolean
}

export type LicenseScope = 'PRO_ACCOUNT' | 'ADDON_PRESTIGE' | 'ADDON_WHITELABEL'

export function parseAddonsJson(raw?: string | null): SchoolAddons {
  if (!raw) return {}
  try {
    const parsed = JSON.parse(raw)
    if (parsed && typeof parsed === 'object') {
      return {
        prestige: Boolean(parsed.prestige),
        whitelabel: Boolean(parsed.whitelabel)
      }
    }
  } catch {
    // Ignore malformed JSON and fallback to empty addons
  }
  return {}
}

export function isAccountPro(schoolPlan?: string | null, eventPlan?: string | null): boolean {
  return schoolPlan === 'PRO' || eventPlan === 'PRO'
}

export function generateReceiptNumber(date = new Date()): string {
  const yyyy = date.getUTCFullYear()
  const mm = String(date.getUTCMonth() + 1).padStart(2, '0')
  const bytes = globalThis.crypto.getRandomValues(new Uint8Array(2))
  const suffix = Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0').toUpperCase())
    .join('')
  return `KBR/BOS/${yyyy}/${mm}/${suffix}`
}

export function getCodePrefixForScope(scope: LicenseScope): string {
  switch (scope) {
    case 'ADDON_PRESTIGE':
      return 'KABARY-PRESTIGE'
    case 'ADDON_WHITELABEL':
      return 'KABARY-WL'
    case 'PRO_ACCOUNT':
    default:
      return 'KABARY-PRO'
  }
}

export async function redeemLicenseCode(
  db: DbAdapter,
  schoolId: string,
  rawCode: string,
  eventId?: string | null
) {
  const code = (rawCode || '').trim().toUpperCase()
  if (!code) {
    throw createError({ statusCode: 400, statusMessage: 'Masukkan kode lisensi terlebih dahulu.' })
  }

  const school = await db
    .prepare('SELECT id, plan, addons_json, pro_activated_at, pro_receipt_number FROM schools WHERE id = ?')
    .bind(schoolId)
    .first<{
      id: string
      plan: string
      addons_json: string | null
      pro_activated_at: string | null
      pro_receipt_number: string | null
    }>()

  if (!school) {
    throw createError({ statusCode: 404, statusMessage: 'Akun sekolah tidak ditemukan.' })
  }

  const license = await db
    .prepare('SELECT code, plan, scope, max_uses, used_count FROM license_codes WHERE code = ?')
    .bind(code)
    .first<{
      code: string
      plan: string
      scope: string | null
      max_uses: number
      used_count: number
    }>()

  if (!license) {
    throw createError({ statusCode: 404, statusMessage: 'Kode lisensi tidak valid atau tidak ditemukan.' })
  }
  if (license.used_count >= license.max_uses) {
    throw createError({ statusCode: 409, statusMessage: 'Kode lisensi ini sudah pernah digunakan.' })
  }

  const scope = (license.scope || 'PRO_ACCOUNT') as LicenseScope
  const currentAddons = parseAddonsJson(school.addons_json)

  if (scope === 'PRO_ACCOUNT' && school.plan === 'PRO') {
    throw createError({ statusCode: 400, statusMessage: 'Akun sekolah ini sudah berstatus Pro Sekolah.' })
  }
  if (scope === 'ADDON_PRESTIGE' && currentAddons.prestige) {
    throw createError({ statusCode: 400, statusMessage: 'Add-on Prestige sudah aktif di akun sekolah ini.' })
  }
  if (scope === 'ADDON_WHITELABEL' && currentAddons.whitelabel) {
    throw createError({ statusCode: 400, statusMessage: 'Add-on White-Label sudah aktif di akun sekolah ini.' })
  }

  const nowIso = new Date().toISOString()
  const claim = await db
    .prepare(
      `UPDATE license_codes
       SET used_count = used_count + 1,
           redeemed_school_id = ?,
           redeemed_event_id = COALESCE(?, redeemed_event_id),
           redeemed_at = ?
       WHERE code = ? AND used_count < max_uses`
    )
    .bind(schoolId, eventId || null, nowIso, code)
    .run()

  if ((claim.meta?.changes ?? 0) !== 1) {
    throw createError({ statusCode: 409, statusMessage: 'Kode lisensi ini sudah pernah digunakan.' })
  }

  let nextPlan = school.plan || 'FREE'
  let nextAddons: SchoolAddons = { ...currentAddons }
  let nextReceipt = school.pro_receipt_number

  if (scope === 'PRO_ACCOUNT') {
    nextPlan = 'PRO'
    nextReceipt = school.pro_receipt_number || generateReceiptNumber()
    await db
      .prepare(
        `UPDATE schools
         SET plan = 'PRO',
             pro_activated_at = COALESCE(pro_activated_at, ?),
             pro_receipt_number = ?
         WHERE id = ?`
      )
      .bind(nowIso, nextReceipt, schoolId)
      .run()

    await db.prepare(`UPDATE events SET plan = 'PRO' WHERE school_id = ?`).bind(schoolId).run()
  } else if (scope === 'ADDON_PRESTIGE') {
    nextAddons = { ...currentAddons, prestige: true }
    await db
      .prepare('UPDATE schools SET addons_json = ? WHERE id = ?')
      .bind(JSON.stringify(nextAddons), schoolId)
      .run()
  } else if (scope === 'ADDON_WHITELABEL') {
    nextAddons = { ...currentAddons, whitelabel: true }
    await db
      .prepare('UPDATE schools SET addons_json = ? WHERE id = ?')
      .bind(JSON.stringify(nextAddons), schoolId)
      .run()
  }

  return {
    ok: true,
    scope,
    plan: nextPlan,
    addons: nextAddons,
    proReceiptNumber: nextReceipt
  }
}
