import { defineEventHandler, getRouterParam, getQuery, createError } from 'h3'
import { getDb } from '~/server/utils/db'
import { isAccountPro, parseAddonsJson } from '~/server/utils/license'

export default defineEventHandler(async (event) => {
  const slug = getRouterParam(event, 'slug') || ''
  const query = getQuery(event)
  const preview = typeof query.preview === 'string' ? query.preview.trim() : ''

  const db = await getDb(event)
  const row = await db
    .prepare(
      `SELECT e.id, e.slug, e.title, e.event_type, e.academic_year,
              e.announcement_at, e.timezone, e.theme_color, e.status, e.plan,
              e.preview_token, e.welcome_note, e.graduation_note, e.is_demo,
              e.primary_key_label, e.secondary_key_mode, e.secondary_key_label,
              e.doc_template, e.prestige_config_json,
              s.name AS school_name, s.npsn, s.jenjang, s.kabupaten, s.provinsi,
              s.logo_url, s.plan AS school_plan, s.addons_json
       FROM events e
       JOIN schools s ON s.id = e.school_id
       WHERE e.slug = ?`
    )
    .bind(slug)
    .first<{
      id: string
      slug: string
      title: string
      event_type: string
      academic_year: string
      announcement_at: string
      timezone: string
      theme_color: string
      status: string
      plan: string
      preview_token: string
      welcome_note: string | null
      graduation_note: string | null
      is_demo: number
      primary_key_label: string | null
      secondary_key_mode: string | null
      secondary_key_label: string | null
      doc_template: string | null
      prestige_config_json: string | null
      school_name: string
      npsn: string | null
      jenjang: string
      kabupaten: string | null
      provinsi: string | null
      logo_url: string | null
      school_plan: string | null
      addons_json: string | null
    }>()

  if (!row) {
    throw createError({ statusCode: 404, statusMessage: 'Portal pengumuman sekolah tidak ditemukan.' })
  }

  const isPreview = Boolean(preview && preview === row.preview_token)
  if ((row.status === 'DRAFT' || row.status === 'ARCHIVED') && !isPreview) {
    throw createError({ statusCode: 404, statusMessage: 'Portal pengumuman belum dipublikasikan oleh sekolah.' })
  }

  const serverNowMs = Date.now()
  const announcementMs = Date.parse(row.announcement_at)
  const isOpen = isPreview || (!Number.isNaN(announcementMs) && serverNowMs >= announcementMs)
  const isPro = isAccountPro(row.school_plan, row.plan)
  const addons = parseAddonsJson(row.addons_json)

  const demoHints =
    row.is_demo === 1 && isOpen
      ? [
          { label: 'Bima (LULUS + SKL)', primaryKey: '0134567890', secondaryKey: '2014-05-12' },
          { label: 'Citra (LULUS + Nilai)', primaryKey: '0139876543', secondaryKey: '2014-08-21' },
          { label: 'Rafi (DITUNDA)', primaryKey: '0131122334', secondaryKey: '2014-02-14' }
        ]
      : undefined

  return {
    serverNow: new Date(serverNowMs).toISOString(),
    isOpen,
    isPreview,
    event: {
      slug: row.slug,
      title: row.title,
      eventType: row.event_type,
      academicYear: row.academic_year,
      announcementAt: row.announcement_at,
      timezone: row.timezone,
      themeColor: row.theme_color,
      plan: isPro ? 'PRO' : 'FREE',
      isPro,
      primaryKeyLabel: row.primary_key_label || 'NISN',
      secondaryKeyMode: row.secondary_key_mode || 'BIRTH_DATE',
      secondaryKeyLabel: row.secondary_key_label || 'Tanggal Lahir',
      docTemplate: row.doc_template || 'SKL',
      welcomeNote: row.welcome_note,
      graduationNote: row.graduation_note,
      isDemo: row.is_demo === 1
    },
    school: {
      name: row.school_name,
      npsn: row.npsn,
      jenjang: row.jenjang,
      kabupaten: row.kabupaten,
      provinsi: row.provinsi,
      logoUrl: row.logo_url || '/images/tut-wuri.png'
    },
    prestige: addons.prestige ? { enabled: true } : null,
    demoHints
  }
})
