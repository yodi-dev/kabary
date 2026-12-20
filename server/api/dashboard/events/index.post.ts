import { defineEventHandler, readBody, createError } from 'h3'
import { generateId, generateVerifyToken, requireAuthSchool } from '~/server/utils/crypto'
import { getDb } from '~/server/utils/db'
import { getEventPreset } from '~/utils/eventPresets'
import { slugifySchoolText } from '~/utils/studentImport'
import { localDateTimeToUtcIso, type IndonesiaTimezone } from '~/utils/timezone'

export default defineEventHandler(async (event) => {
  const school = await requireAuthSchool(event)
  const body = await readBody<{
    title?: string
    event_type?: string
    academic_year?: string
    slug?: string
    announcement_local?: string
    timezone?: IndonesiaTimezone
  }>(event)

  const title = body?.title?.trim() || ''
  if (title.length < 3) {
    throw createError({ statusCode: 400, statusMessage: 'Judul pengumuman minimal 3 karakter.' })
  }

  const eventType = (body?.event_type?.trim() || 'KELULUSAN').toUpperCase()
  const academicYear = body?.academic_year?.trim() || '2025/2026'
  const timezone: IndonesiaTimezone =
    body?.timezone === 'WITA' || body?.timezone === 'WIT' ? body.timezone : 'WIB'

  let slug = slugifySchoolText(body?.slug || `${school.name}-${academicYear}`)
  if (slug.length < 3) {
    slug = `portal-${Math.random().toString(36).slice(2, 7)}`
  }

  const db = await getDb(event)
  const config = useRuntimeConfig(event)
  const freeActiveEventLimit = Number(config.public.freeActiveEventLimit || 1)

  if (school.plan !== 'PRO') {
    const activeRow = await db
      .prepare(`SELECT COUNT(*) AS cnt FROM events WHERE school_id = ? AND status != 'ARCHIVED'`)
      .bind(school.id)
      .first<{ cnt: number }>()

    if ((activeRow?.cnt ?? 0) >= freeActiveEventLimit) {
      throw createError({
        statusCode: 402,
        statusMessage: `Paket Starter dibatasi maksimal ${freeActiveEventLimit} event aktif. Arsipkan event lama atau upgrade ke Pro Sekolah (Rp 299.000 sekali bayar).`
      })
    }
  }

  const slugConflict = await db
    .prepare('SELECT id FROM events WHERE slug = ?')
    .bind(slug)
    .first<{ id: string }>()

  if (slugConflict) {
    slug = `${slug}-${Math.random().toString(36).slice(2, 5)}`
  }

  const announcementAt = body?.announcement_local
    ? localDateTimeToUtcIso(body.announcement_local, timezone)
    : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()

  const id = generateId('evt')
  const previewToken = generateVerifyToken()
  const nowIso = new Date().toISOString()

  const eventPlan = school.plan === 'PRO' ? 'PRO' : 'FREE'
  const preset = getEventPreset(eventType)

  await db
    .prepare(
      `INSERT INTO events (
        id, school_id, slug, title, event_type, academic_year,
        announcement_at, timezone, theme_color, status, plan,
        preview_token, welcome_note, graduation_note, wa_template, skl_intro_text,
        primary_key_label, secondary_key_mode, secondary_key_label, doc_template,
        is_demo, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'teal', 'PUBLISHED', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)`
    )
    .bind(
      id,
      school.id,
      slug,
      title,
      preset.key,
      academicYear,
      announcementAt,
      timezone,
      eventPlan,
      previewToken,
      preset.defaultWelcomeNote,
      preset.defaultGraduationNote,
      preset.defaultWaTemplate,
      preset.defaultDocIntroText,
      preset.defaultPrimaryKeyLabel,
      preset.defaultSecondaryKeyMode,
      preset.defaultSecondaryKeyLabel || null,
      preset.defaultDocTemplate,
      nowIso
    )
    .run()

  return { id, slug }
})
