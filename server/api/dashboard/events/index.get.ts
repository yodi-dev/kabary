import { defineEventHandler } from 'h3'
import { requireAuthSchool } from '~/server/utils/crypto'
import { getDb } from '~/server/utils/db'

export default defineEventHandler(async (event) => {
  const school = await requireAuthSchool(event)
  const db = await getDb(event)

  const { results } = await db
    .prepare(
      `SELECT e.*,
              COUNT(s.id) AS total_students,
              SUM(CASE WHEN s.checked_count > 0 THEN 1 ELSE 0 END) AS checked_students,
              SUM(CASE WHEN s.status = 'LULUS' THEN 1 ELSE 0 END) AS graduated_students
       FROM events e
       LEFT JOIN students s ON s.event_id = e.id
       WHERE e.school_id = ?
       GROUP BY e.id
       ORDER BY e.created_at DESC`
    )
    .bind(school.id)
    .all()

  return { events: results }
})
