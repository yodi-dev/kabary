import { defineEventHandler, getHeader, createError } from 'h3'
import { getDb } from '~/server/utils/db'

export default defineEventHandler(async (event) => {
  const secret = getHeader(event, 'x-admin-secret') || ''
  const config = useRuntimeConfig(event)

  if (!secret || secret !== config.adminSecret) {
    throw createError({ statusCode: 401, statusMessage: 'Admin secret tidak valid.' })
  }

  const db = await getDb(event)

  const { results: schools } = await db
    .prepare(
      `SELECT s.id, s.name, s.org_type, s.jenjang, s.email, s.plan, s.addons_json,
              s.pro_activated_at, s.pro_receipt_number, s.created_at,
              COUNT(e.id) AS event_count
       FROM schools s
       LEFT JOIN events e ON e.school_id = s.id
       WHERE s.email != 'demo@kabary.awanbeo.my.id'
       GROUP BY s.id
       ORDER BY s.created_at DESC
       LIMIT 100`
    )
    .all()

  const { results: events } = await db
    .prepare(
      `SELECT e.id, e.slug, e.title, e.plan, e.status, e.academic_year, e.is_demo, e.created_at,
              s.name AS school_name, s.email AS school_email, s.jenjang, s.plan AS school_plan,
              COUNT(st.id) AS student_count
       FROM events e
       JOIN schools s ON s.id = e.school_id
       LEFT JOIN students st ON st.event_id = e.id
       GROUP BY e.id
       ORDER BY e.created_at DESC
       LIMIT 100`
    )
    .all()

  const { results: licenses } = await db
    .prepare(
      `SELECT l.code, l.plan, l.scope, l.note, l.max_uses, l.used_count,
              l.redeemed_event_id, l.redeemed_school_id, l.redeemed_at, l.created_at,
              e.slug AS redeemed_slug,
              s.name AS redeemed_school_name
       FROM license_codes l
       LEFT JOIN events e ON e.id = l.redeemed_event_id
       LEFT JOIN schools s ON s.id = l.redeemed_school_id
       ORDER BY l.created_at DESC
       LIMIT 100`
    )
    .all()

  return { schools, events, licenses }
})
