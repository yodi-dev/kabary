import { defineEventHandler, getRouterParam, getQuery, createError } from 'h3'
import { getDb } from '~/server/utils/db'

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
              s.name AS school_name, s.npsn, s.jenjang, s.kabupaten, s.provinsi, s.logo_url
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
      school_name: string
      npsn: string | null
      jenjang: string
      kabupaten: string | null
      provinsi: string | null
      logo_url: string | null
    }>()

  if (!row) {
    throw createError({ statusCode: 404, statusMessage: 'Portal pengumuman sekolah tidak ditemukan.' })
  }

  const isPreview = Boolean(preview && preview === row.preview_token)
  if (row.status === 'DRAFT' && !isPreview) {
    throw createError({ statusCode: 404, statusMessage: 'Portal pengumuman belum dipublikasikan oleh sekolah.' })
  }

  const serverNowMs = Date.now()
  const announcementMs = Date.parse(row.announcement_at)
  const isOpen = isPreview || (!Number.isNaN(announcementMs) && serverNowMs >= announcementMs)

  const demoHints =
    row.is_demo === 1 && isOpen
      ? [
          { label: 'Bima (LULUS + SKL)', nisn: '0134567890', birthDate: '2014-05-12' },
          { label: 'Citra (LULUS + Nilai)', nisn: '0139876543', birthDate: '2014-08-21' },
          { label: 'Rafi (DITUNDA)', nisn: '0131122334', birthDate: '2014-02-14' }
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
      plan: row.plan,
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
    demoHints
  }
})
