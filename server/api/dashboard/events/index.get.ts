import { defineEventHandler } from 'h3'
import { requireAuthSchool } from '~/server/utils/crypto'
import { getDb } from '~/server/utils/db'
import { parseAddonsJson } from '~/server/utils/license'

export default defineEventHandler(async (event) => {
  const school = await requireAuthSchool(event)
  const config = useRuntimeConfig(event)
  const freeActiveEventLimit = Number(config.public.freeActiveEventLimit || 1)
  const freeStudentLimit = Number(config.public.freeStudentLimit || 50)
  const db = await getDb(event)

  const { results } = await db
    .prepare(
      `SELECT e.*,
              COUNT(s.id) AS total_students,
              SUM(CASE WHEN s.checked_count > 0 THEN 1 ELSE 0 END) AS checked_students,
              SUM(CASE WHEN s.status IN ('LULUS', 'DITERIMA', 'LOLOS', 'TERDAFTAR') THEN 1 ELSE 0 END) AS graduated_students
       FROM events e
       LEFT JOIN students s ON s.event_id = e.id
       WHERE e.school_id = ?
       GROUP BY e.id
       ORDER BY e.created_at DESC`
    )
    .bind(school.id)
    .all<{ status?: string }>()

  const activeCount = results.filter((e) => e.status !== 'ARCHIVED').length
  const isPro = school.plan === 'PRO'

  return {
    events: results,
    quota: {
      plan: school.plan || 'FREE',
      addons: parseAddonsJson(school.addons_json),
      activeCount,
      maxActive: isPro ? null : freeActiveEventLimit,
      maxStudentsPerEvent: isPro ? null : freeStudentLimit
    }
  }
})
