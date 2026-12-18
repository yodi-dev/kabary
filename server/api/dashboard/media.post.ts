import { defineEventHandler, readBody, createError } from 'h3'
import { requireAuthSchool } from '~/server/utils/crypto'
import { getDb } from '~/server/utils/db'

const ALLOWED_MIMES = new Set(['image/png', 'image/jpeg', 'image/webp'])

export default defineEventHandler(async (event) => {
  const school = await requireAuthSchool(event)
  const body = await readBody<{
    kind?: 'logo' | 'signature'
    mimeType?: string
    dataBase64?: string
  }>(event)

  const kind = body?.kind === 'signature' ? 'signature' : 'logo'
  const mimeType = body?.mimeType?.trim() || ''
  const rawB64 = (body?.dataBase64 || '').replace(/^data:[^;]+;base64,/, '')

  if (!ALLOWED_MIMES.has(mimeType)) {
    throw createError({ statusCode: 400, statusMessage: 'Format gambar harus PNG, JPG, atau WebP.' })
  }
  if (!rawB64 || rawB64.length > 250_000) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Ukuran gambar terlalu besar (maksimal ~180 KB setelah kompresi).'
    })
  }

  const ext = mimeType === 'image/png' ? 'png' : mimeType === 'image/webp' ? 'webp' : 'jpg'
  const key = `schools/${school.id}/${kind}-${Date.now()}.${ext}`

  const r2Bucket = (event as any)?.context?.cloudflare?.env?.BUCKET
  if (r2Bucket) {
    let bytes: Uint8Array
    try {
      const binary = atob(rawB64)
      bytes = new Uint8Array(binary.length)
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i)
      }
    } catch {
      throw createError({ statusCode: 400, statusMessage: 'Data gambar base64 tidak valid.' })
    }
    await r2Bucket.put(key, bytes, {
      httpMetadata: { contentType: mimeType }
    })
  } else {
    const db = await getDb(event)
    await db
      .prepare(
        `INSERT INTO media_files (key, mime_type, data_base64, school_id, created_at)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(key) DO UPDATE SET mime_type = excluded.mime_type, data_base64 = excluded.data_base64`
      )
      .bind(key, mimeType, rawB64, school.id, new Date().toISOString())
      .run()
  }

  const url = `/api/media/${key}`
  const db = await getDb(event)
  const col = kind === 'signature' ? 'signature_url' : 'logo_url'
  await db.prepare(`UPDATE schools SET ${col} = ? WHERE id = ?`).bind(url, school.id).run()

  return { url }
})
