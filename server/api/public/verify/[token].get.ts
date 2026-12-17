import { defineEventHandler, getRouterParam, createError } from 'h3'
import { getDb } from '~/server/utils/db'

export default defineEventHandler(async (event) => {
  const token = getRouterParam(event, 'token') || ''
  const db = await getDb(event)

  const row = await db
    .prepare(
      `SELECT st.nisn, st.name, st.class_name, st.status AS student_status, st.verify_token,
              ev.title AS event_title, ev.academic_year, ev.skl_number_format,
              ev.skl_issue_place_date, ev.plan, ev.slug,
              sc.name AS school_name, sc.npsn, sc.jenjang, sc.kabupaten, sc.logo_url
       FROM students st
       JOIN events ev ON ev.id = st.event_id
       JOIN schools sc ON sc.id = ev.school_id
       WHERE st.verify_token = ?`
    )
    .bind(token)
    .first<Record<string, any>>()

  if (!row || row.plan !== 'PRO' || row.student_status !== 'LULUS') {
    throw createError({
      statusCode: 404,
      statusMessage: 'Dokumen SKL tidak valid atau tidak terdaftar di sistem verifikasi Kabary.'
    })
  }

  return {
    verified: true,
    checkedAt: new Date().toISOString(),
    document: {
      verifyToken: row.verify_token,
      sklNumber: row.skl_number_format || `SKL-${row.nisn}`,
      issuePlaceDate: row.skl_issue_place_date,
      academicYear: row.academic_year,
      eventTitle: row.event_title,
      portalSlug: row.slug
    },
    student: {
      name: row.name,
      nisn: row.nisn,
      className: row.class_name,
      status: row.student_status
    },
    school: {
      name: row.school_name,
      npsn: row.npsn,
      jenjang: row.jenjang,
      kabupaten: row.kabupaten,
      logoUrl: row.logo_url || '/images/tut-wuri.png'
    }
  }
})
