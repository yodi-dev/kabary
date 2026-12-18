import { defineEventHandler, readBody, createError } from 'h3'
import { requireAuthSchool } from '~/server/utils/crypto'
import { getDb } from '~/server/utils/db'

function sanitizeMediaUrl(raw: string | null | undefined, fallback: string | null): string | null {
  if (raw === undefined) return fallback
  if (raw === null) return null
  const trimmed = raw.trim()
  if (!trimmed) return null
  if (trimmed.includes('..') || (!trimmed.startsWith('/api/media/') && !trimmed.startsWith('/images/'))) {
    throw createError({ statusCode: 400, statusMessage: 'URL logo atau tanda tangan tidak valid.' })
  }
  return trimmed
}

export default defineEventHandler(async (event) => {
  const school = await requireAuthSchool(event)
  const body = await readBody<{
    name?: string
    npsn?: string | null
    jenjang?: string
    kabupaten?: string | null
    provinsi?: string | null
    address?: string | null
    kop_header_1?: string | null
    kop_header_2?: string | null
    principal_name?: string | null
    principal_nip?: string | null
    logo_url?: string | null
    signature_url?: string | null
  }>(event)

  const name = body?.name?.trim() || school.name
  if (name.length < 3) {
    throw createError({ statusCode: 400, statusMessage: 'Nama sekolah minimal 3 karakter.' })
  }

  const logoUrl = sanitizeMediaUrl(body?.logo_url, school.logo_url)
  const signatureUrl = sanitizeMediaUrl(body?.signature_url, school.signature_url)

  const db = await getDb(event)
  await db
    .prepare(
      `UPDATE schools SET
        name = ?, npsn = ?, jenjang = ?, kabupaten = ?, provinsi = ?,
        address = ?, kop_header_1 = ?, kop_header_2 = ?,
        principal_name = ?, principal_nip = ?, logo_url = ?, signature_url = ?
       WHERE id = ?`
    )
    .bind(
      name,
      body?.npsn?.trim() || null,
      (body?.jenjang?.trim() || school.jenjang || 'SD').toUpperCase(),
      body?.kabupaten?.trim() || null,
      body?.provinsi?.trim() || null,
      body?.address?.trim() || null,
      body?.kop_header_1?.trim() || null,
      body?.kop_header_2?.trim() || null,
      body?.principal_name?.trim() || null,
      body?.principal_nip?.trim() || null,
      logoUrl,
      signatureUrl,
      school.id
    )
    .run()

  return { ok: true }
})
