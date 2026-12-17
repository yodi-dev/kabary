import { defineEventHandler, getRouterParam, getQuery, createError } from 'h3'
import QRCode from 'qrcode'
import { getDb } from '~/server/utils/db'

export default defineEventHandler(async (event) => {
  const token = getRouterParam(event, 'token') || ''
  const query = getQuery(event)
  const preview = typeof query.preview === 'string' ? query.preview.trim() : ''

  const db = await getDb(event)
  const row = await db
    .prepare(
      `SELECT st.nisn, st.birth_date, st.birth_place, st.name, st.class_name,
              st.exam_number, st.status AS student_status, st.average_score,
              st.grades_json, st.verify_token,
              ev.slug, ev.title AS event_title, ev.academic_year, ev.announcement_at,
              ev.status AS event_status, ev.plan, ev.preview_token,
              ev.skl_number_format, ev.skl_issue_place_date, ev.skl_intro_text,
              sc.name AS school_name, sc.npsn, sc.jenjang, sc.kabupaten, sc.provinsi,
              sc.address, sc.kop_header_1, sc.kop_header_2,
              sc.principal_name, sc.principal_nip, sc.logo_url, sc.signature_url
       FROM students st
       JOIN events ev ON ev.id = st.event_id
       JOIN schools sc ON sc.id = ev.school_id
       WHERE st.verify_token = ?`
    )
    .bind(token)
    .first<Record<string, any>>()

  if (!row) {
    throw createError({ statusCode: 404, statusMessage: 'Dokumen SKL tidak ditemukan.' })
  }

  const isPreview = Boolean(preview && preview === row.preview_token)
  if (row.plan !== 'PRO') {
    throw createError({
      statusCode: 403,
      statusMessage: 'Fitur cetak SKL PDF resmi hanya aktif pada Paket Pro Sekolah.'
    })
  }
  if (row.student_status !== 'LULUS') {
    throw createError({
      statusCode: 403,
      statusMessage: 'SKL hanya diterbitkan untuk peserta didik yang dinyatakan LULUS.'
    })
  }

  const announcementMs = Date.parse(row.announcement_at)
  if (!isPreview && (row.event_status === 'DRAFT' || Number.isNaN(announcementMs) || Date.now() < announcementMs)) {
    throw createError({ statusCode: 403, statusMessage: 'SKL belum dapat diakses sebelum jadwal rilis.' })
  }

  let grades: { subject: string; score: number | string }[] = []
  if (row.grades_json) {
    try {
      grades = JSON.parse(row.grades_json)
    } catch {
      grades = []
    }
  }

  const config = useRuntimeConfig(event)
  const baseUrl = String(config.public.appUrl || 'https://kabary.awanbeo.my.id').replace(/\/$/, '')
  const verifyUrl = `${baseUrl}/verify/${row.verify_token}`

  const qrSvg = await QRCode.toString(verifyUrl, {
    type: 'svg',
    margin: 1,
    width: 112,
    color: { dark: '#1B2C45', light: '#FFFFFF' }
  })

  return {
    verifyUrl,
    qrSvg,
    student: {
      nisn: row.nisn,
      name: row.name,
      birthDate: row.birth_date,
      birthPlace: row.birth_place,
      className: row.class_name,
      examNumber: row.exam_number,
      status: row.student_status,
      averageScore: row.average_score,
      grades
    },
    event: {
      slug: row.slug,
      title: row.event_title,
      academicYear: row.academic_year,
      sklNumberFormat: row.skl_number_format || `421/${row.nisn.slice(-4)}/SKL/${row.academic_year.slice(0, 4)}`,
      sklIssuePlaceDate: row.skl_issue_place_date || `${row.kabupaten || 'Indonesia'}, Juni 2026`,
      sklIntroText:
        row.skl_intro_text ||
        `Yang bertanda tangan di bawah ini Kepala ${row.school_name} menerangkan bahwa peserta didik berikut:`
    },
    school: {
      name: row.school_name,
      npsn: row.npsn,
      jenjang: row.jenjang,
      kabupaten: row.kabupaten,
      provinsi: row.provinsi,
      address: row.address,
      kopHeader1: row.kop_header_1 || `PEMERINTAH ${(row.kabupaten || 'DAERAH').toUpperCase()}`,
      kopHeader2: row.kop_header_2 || 'DINAS PENDIDIKAN DAN KEBUDAYAAN',
      principalName: row.principal_name || 'Kepala Sekolah',
      principalNip: row.principal_nip,
      logoUrl: row.logo_url || '/images/tut-wuri.png',
      signatureUrl: row.signature_url
    }
  }
})
