import { defineEventHandler, getRouterParam, readBody, createError } from 'h3'
import { requireAuthSchool } from '~/server/utils/crypto'
import { getDb } from '~/server/utils/db'
import { normalizeThemeKey } from '~/utils/themes'
import { slugifySchoolText } from '~/utils/studentImport'
import { localDateTimeToUtcIso, type IndonesiaTimezone } from '~/utils/timezone'

export default defineEventHandler(async (event) => {
  const school = await requireAuthSchool(event)
  const id = getRouterParam(event, 'id') || ''

  const db = await getDb(event)
  const existing = await db
    .prepare('SELECT * FROM events WHERE id = ? AND school_id = ?')
    .bind(id, school.id)
    .first<{ id: string; is_demo: number; slug: string; timezone: string; status: string }>()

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
    wa_template?: string | null
    skl_number_format?: string | null
    skl_issue_place_date?: string | null
    skl_intro_text?: string | null
    primary_key_label?: string | null
    secondary_key_mode?: string | null
    secondary_key_label?: string | null
    doc_template?: string | null
    doc_number_format?: string | null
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

  const themeColor = normalizeThemeKey(body?.theme_color)

  const rawStatus = (body?.status || 'PUBLISHED').toUpperCase()
  const status = rawStatus === 'DRAFT' || rawStatus === 'ARCHIVED' ? rawStatus : 'PUBLISHED'

  const primaryKeyLabel = body?.primary_key_label?.trim() || 'NISN'
  const rawSecMode = (body?.secondary_key_mode || 'BIRTH_DATE').toUpperCase()
  const secondaryKeyMode =
    rawSecMode === 'ACCESS_CODE' || rawSecMode === 'NONE' ? rawSecMode : 'BIRTH_DATE'
  const secondaryKeyLabel = body?.secondary_key_label?.trim() || null
  const rawDocTemplate = (body?.doc_template || 'SKL').toUpperCase()
  const docTemplate = ['SKL', 'SPMB', 'KELAS', 'SURAT_KETERANGAN'].includes(rawDocTemplate)
    ? rawDocTemplate
    : 'SKL'
  const docNumberFormat =
    body?.doc_number_format?.trim() || body?.skl_number_format?.trim() || null

  const waTemplate =
    typeof body?.wa_template === 'string'
      ? body.wa_template.trim().slice(0, 2000) || null
      : undefined

  if (existing.status === 'ARCHIVED' && status !== 'ARCHIVED' && school.plan !== 'PRO') {
    const config = useRuntimeConfig(event)
    const freeActiveEventLimit = Number(config.public.freeActiveEventLimit || 1)
    const activeRow = await db
      .prepare(`SELECT COUNT(*) AS cnt FROM events WHERE school_id = ? AND status != 'ARCHIVED' AND id != ?`)
      .bind(school.id, id)
      .first<{ cnt: number }>()

    if ((activeRow?.cnt ?? 0) >= freeActiveEventLimit) {
      throw createError({
        statusCode: 402,
        statusMessage: `Paket Starter dibatasi maksimal ${freeActiveEventLimit} event aktif. Arsipkan event lain terlebih dahulu atau upgrade ke Pro Sekolah.`
      })
    }
  }

  const currentWaTemplate =
    waTemplate !== undefined ? waTemplate : ((existing as any).wa_template ?? null)

  await db
    .prepare(
      `UPDATE events SET
        title = ?, slug = ?, event_type = ?, academic_year = ?,
        announcement_at = ?, timezone = ?, theme_color = ?, status = ?,
        welcome_note = ?, graduation_note = ?, wa_template = ?, skl_number_format = ?,
        skl_issue_place_date = ?, skl_intro_text = ?,
        primary_key_label = ?, secondary_key_mode = ?, secondary_key_label = ?,
        doc_template = ?, doc_number_format = ?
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
      currentWaTemplate,
      docNumberFormat,
      body?.skl_issue_place_date?.trim() || null,
      body?.skl_intro_text?.trim() || null,
      primaryKeyLabel,
      secondaryKeyMode,
      secondaryKeyLabel,
      docTemplate,
      docNumberFormat,
      id,
      school.id
    )
    .run()

  return { ok: true, slug: cleanSlug, announcement_at: announcementAt }
})
