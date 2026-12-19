import { defineEventHandler, getRouterParam, setHeader, createError } from 'h3'
import { getDb } from '~/server/utils/db'

export default defineEventHandler(async (event) => {
  const key = getRouterParam(event, 'key') || ''
  if (!key || key.includes('..')) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid media key' })
  }

  const r2Bucket = (event as any)?.context?.cloudflare?.env?.BUCKET
  if (r2Bucket) {
    const obj = await r2Bucket.get(key)
    if (obj) {
      const contentType = obj.httpMetadata?.contentType || 'image/webp'
      const headers = {
        'Content-Type': contentType,
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'public, max-age=31536000, immutable'
      }
      if (obj.body) {
        return new Response(obj.body, { headers })
      }
      const bytes = new Uint8Array(await obj.arrayBuffer())
      return new Response(bytes, { headers })
    }
  }

  const db = await getDb(event)
  const row = await db
    .prepare('SELECT mime_type, data_base64 FROM media_files WHERE key = ?')
    .bind(key)
    .first<{ mime_type: string; data_base64: string }>()

  if (!row) {
    throw createError({ statusCode: 404, statusMessage: 'Media tidak ditemukan.' })
  }

  const binary = atob(row.data_base64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i)
  }

  setHeader(event, 'Content-Type', row.mime_type)
  setHeader(event, 'X-Content-Type-Options', 'nosniff')
  setHeader(event, 'Cache-Control', 'public, max-age=31536000, immutable')
  return bytes
})
