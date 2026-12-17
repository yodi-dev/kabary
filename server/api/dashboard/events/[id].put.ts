import { defineEventHandler, getRouterParam, readBody, createError } from 'h3'
import { requireAuthSchool } from '~/server/utils/crypto'
import { getDb } from '~/server/utils/db'
import { slugifySchoolText } from '~/utils/studentImport'
import { localDateTimeToUtcIso, type IndonesiaTimezone } from '~/utils/timezone'

export default defineEventHandler(async (event) => {
  const school = await requireAuthSchool(event)
  const id = getRouterParam(event, 'id') || ''

  const db = await getDb(event)
  const existing = await db
    .prepare('SELECT * FROM events WHERE id = ? AND school_id = ?')
    .bind(id, school.id)
    .first<{ id: string; is_demo: number; slug: string; timezone: string }>()

  if (!existing) {
    throw createError({ statusCode: 404, statusMessage: 'Event pengumuman tidak ditemukan.' })
  }
  if (existing.is_demo === 1) {
    throw createError({ statusCode: 403, statusMessage: 'Data demo tidak dapat diubah.' })
  }

  const body = await readBody<{
    title?: string
    slug?: string
    event_type?: string
    academic_year?: string
    announcement_local?: string
    announcement_at?: string
    timezone?: IndonesiaTimezone
    theme_color?: string
    status?: string
    welcome_note?: string | null
    graduation_note?: string | null
    skl_number_format?: string | null
    skl_issue_place_date?: string | null
    skl_intro_text?: string | null
  }>(event)

  const title = body?.title?.trim() || ''
  if (title.length < 3) {
    throw createError({ statusCode: 400, statusMessage: 'Judul pengumuman minimal 3 karakter.' })
  }

  const cleanSlug = slugifySchoolText(body?.slug || existing.slug)
  if (cleanSlug.length < 3) {
    throw createError({ statusCode: 400, statusMessage: 'Slug URL minimal 3 karakter.' })
  }

  const conflict = await db
    .prepare('SELECT id FROM events WHERE slug = ? AND id != ?')
    .bind(cleanSlug, id)
    .first<{ id: string }>()

  if (conflict) {
    throw createError({
      statusCode: 409,
      statusMessage: `Slug "${cleanSlug}" sudah dipakai sekolah lain. Gunakan nama yang lebih spesifik.`
    })
  }

  const timezone: IndonesiaTimezone =
    body?.timezone === 'WITA' || body?.timezone === 'WIT' ? body.timezone : 'WIB'

  const announcementAt = body?.announcement_local
    ? localDateTimeToUtcIso(body.announcement_local, timezone)
    : body?.announcement_at || new Date().toISOString()

  const themeColor = ['navy', 'emerald', 'maroon', 'royal'].includes(body?.theme_color || '')
    ? body!.theme_color!
    : 'navy'

  const status = body?.status === 'DRAFT' ? 'DRAFT' : 'PUBLISHED'

  await db
    .prepare(
      `UPDATE events SET
        title = ?, slug = ?, event_type = ?, academic_year = ?,
        announcement_at = ?, timezone = ?, theme_color = ?, status = ?,
        welcome_note = ?, graduation_note = ?, skl_number_format = ?,
        skl_issue_place_date = ?, skl_intro_text = ?
       WHERE id = ? AND school_id = ?`
    )
    .bind(
      title,
      cleanSlug,
      (body?.event_type || 'KELULUSAN').toUpperCase(),
      body?.academic_year?.trim() || '2025/2026',
      announcementAt,
      timezone,
      themeColor,
      status,
      body?.welcome_note?.trim() || null,
      body?.graduation_note?.trim() || null,
      body?.skl_number_format?.trim() || null,
      body?.skl_issue_place_date?.trim() || null,
      body?.skl_intro_text?.trim() || null,
      id,
      school.id
    )
    .run()

  return { ok: true, slug: cleanSlug, announcement_at: announcementAt }
})
