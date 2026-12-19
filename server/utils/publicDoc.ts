import { createError } from 'h3'
// @ts-expect-error browser build has zero Node.js dependencies for Cloudflare Workers
import QRCode from 'qrcode/lib/browser.js'
import { resolveDocumentNumber } from '../../utils/eventPresets'
import type { DbAdapter } from './db'
import { isAccountPro, parseAddonsJson } from './license'
import { POSITIVE_STATUSES } from './publicCheck'

export const DOC_TEMPLATE_META: Record<
  string,
  { heading: string; decisionLead: string; closingText: string }
> = {
  SKL: {
    heading: 'SURAT KETERANGAN LULUS',
    decisionLead: 'Berdasarkan hasil rapat dewan guru, peserta didik tersebut dinyatakan:',
    closingText:
      'Surat Keterangan Lulus ini berlaku sebagai pengganti sementara ijazah asli sampai diterbitkannya ijazah resmi.'
  },
  SPMB: {
    heading: 'BUKTI DITERIMA SELEKSI SPMB / PPDB',
    decisionLead: 'Berdasarkan hasil seleksi panitia penerimaan peserta didik baru, calon peserta dinyatakan:',
    closingText:
      'Bukti ini merupakan dokumen resmi hasil seleksi. Harap melakukan daftar ulang sesuai jadwal yang ditetapkan sekolah.'
  },
  KELAS: {
    heading: 'SURAT KETERANGAN PENEMPATAN KELAS',
    decisionLead: 'Berdasarkan penetapan panitia akademik, peserta didik tersebut dinyatakan:',
    closingText:
      'Surat keterangan penempatan kelas ini digunakan sebagai acuan resmi pembagian rombongan belajar.'
  },
  SURAT_KETERANGAN: {
    heading: 'SURAT KETERANGAN HASIL SELEKSI',
    decisionLead: 'Berdasarkan hasil evaluasi dan penetapan panitia pelaksana, peserta tersebut dinyatakan:',
    closingText:
      'Surat keterangan ini diterbitkan secara resmi untuk keperluan administrasi tahap selanjutnya.'
  }
}

function timezoneToIana(tz?: string | null): string {
  if (tz === 'WITA') return 'Asia/Makassar'
  if (tz === 'WIT') return 'Asia/Jayapura'
  return 'Asia/Jakarta'
}

export function formatEventLocalDate(isoDate: string, timezone?: string | null): string {
  const d = new Date(isoDate)
  if (Number.isNaN(d.getTime())) return ''
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: timezoneToIana(timezone)
  }).format(d)
}

export async function getPublicDocumentByToken(
  db: DbAdapter,
  token: string,
  opts: { preview?: string; baseUrl: string }
) {
  const row = await db
    .prepare(
      `SELECT st.nisn, st.birth_date, st.birth_place, st.name, st.class_name,
              st.exam_number, st.status AS student_status, st.average_score,
              st.grades_json, st.extra_fields_json, st.doc_number, st.row_order, st.verify_token,
              ev.slug, ev.title AS event_title, ev.academic_year, ev.announcement_at,
              ev.timezone, ev.status AS event_status, ev.plan, ev.preview_token,
              ev.doc_template, ev.doc_number_format, ev.primary_key_label,
              ev.skl_number_format, ev.skl_issue_place_date, ev.skl_intro_text,
              sc.name AS school_name, sc.npsn, sc.jenjang, sc.kabupaten, sc.provinsi,
              sc.address, sc.kop_header_1, sc.kop_header_2,
              sc.principal_name, sc.principal_nip, sc.logo_url, sc.signature_url,
              sc.plan AS school_plan, sc.addons_json
       FROM students st
       JOIN events ev ON ev.id = st.event_id
       JOIN schools sc ON sc.id = ev.school_id
       WHERE st.verify_token = ?`
    )
    .bind(token)
    .first<Record<string, any>>()

  if (!row) {
    throw createError({ statusCode: 404, statusMessage: 'Dokumen resmi tidak ditemukan.' })
  }

  const preview = opts.preview?.trim() || ''
  const isPreview = Boolean(preview && preview === row.preview_token)
  const studentStatus = String(row.student_status || '').toUpperCase()

  if (!POSITIVE_STATUSES.includes(studentStatus)) {
    throw createError({
      statusCode: 403,
      statusMessage: 'Dokumen resmi hanya diterbitkan untuk peserta dengan status lolos/lulus/diterima.'
    })
  }

  const announcementMs = Date.parse(row.announcement_at)
  if (
    !isPreview &&
    (row.event_status === 'DRAFT' ||
      row.event_status === 'ARCHIVED' ||
      Number.isNaN(announcementMs) ||
      Date.now() < announcementMs)
  ) {
    throw createError({
      statusCode: 403,
      statusMessage: 'Dokumen resmi belum dapat diakses sebelum jadwal rilis.'
    })
  }

  let grades: { subject: string; score: number | string }[] = []
  if (row.grades_json) {
    try {
      grades = JSON.parse(row.grades_json)
    } catch {
      grades = []
    }
  }

  let extraFields: Record<string, string> | null = null
  if (row.extra_fields_json) {
    try {
      extraFields = JSON.parse(row.extra_fields_json)
    } catch {
      extraFields = null
    }
  }

  const isPro = isAccountPro(row.school_plan, row.plan)
  const addons = parseAddonsJson(row.addons_json)
  const isWhiteLabel = Boolean(addons.whitelabel)
  const templateKey = (row.doc_template || 'SKL').toUpperCase()
  const meta = DOC_TEMPLATE_META[templateKey] || DOC_TEMPLATE_META.SKL

  const resolvedDocNumber =
    resolveDocumentNumber({
      studentDocNumber: row.doc_number,
      eventDocFormat: row.doc_number_format,
      legacySklFormat: row.skl_number_format,
      rowOrder: row.row_order
    }) || `421/${String(row.nisn).slice(-4)}/KBR/${String(row.academic_year || '2026').slice(0, 4)}`

  const baseUrl = String(opts.baseUrl || 'https://kabary.awanbeo.my.id').replace(/\/$/, '')
  const verifyUrl = `${baseUrl}/verify/${row.verify_token}`

  const qrSvg = await QRCode.toString(verifyUrl, {
    type: 'svg',
    margin: 1,
    width: 104,
    color: { dark: '#0F252B', light: '#FFFFFF' }
  })

  const issuePlaceDate =
    row.skl_issue_place_date ||
    `${row.kabupaten || 'Indonesia'}, ${formatEventLocalDate(row.announcement_at, row.timezone)}`

  return {
    verifyUrl,
    qrSvg,
    isPro,
    isWhiteLabel,
    student: {
      nisn: row.nisn,
      name: row.name,
      birthDate: row.birth_date,
      birthPlace: row.birth_place,
      className: row.class_name,
      examNumber: row.exam_number,
      status: row.student_status,
      averageScore: row.average_score,
      grades,
      extraFields
    },
    event: {
      slug: row.slug,
      title: row.event_title,
      academicYear: row.academic_year,
      timezone: row.timezone || 'WIB',
      primaryKeyLabel: row.primary_key_label || 'NISN',
      docTemplate: templateKey,
      docHeading: meta.heading,
      docDecisionLead: meta.decisionLead,
      docClosingText: meta.closingText,
      docNumber: resolvedDocNumber,
      sklNumberFormat: resolvedDocNumber,
      sklIssuePlaceDate: issuePlaceDate,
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
}

export async function verifyPublicDocumentToken(db: DbAdapter, token: string) {
  const row = await db
    .prepare(
      `SELECT st.nisn, st.name, st.class_name, st.status AS student_status,
              st.doc_number, st.row_order, st.verify_token,
              ev.title AS event_title, ev.academic_year, ev.announcement_at, ev.timezone, ev.status AS event_status,
              ev.doc_template, ev.doc_number_format, ev.primary_key_label,
              ev.skl_number_format, ev.skl_issue_place_date, ev.plan, ev.slug,
              sc.name AS school_name, sc.npsn, sc.jenjang, sc.kabupaten, sc.logo_url,
              sc.plan AS school_plan
       FROM students st
       JOIN events ev ON ev.id = st.event_id
       JOIN schools sc ON sc.id = ev.school_id
       WHERE st.verify_token = ?`
    )
    .bind(token)
    .first<Record<string, any>>()

  const studentStatus = String(row?.student_status || '').toUpperCase()
  if (
    !row ||
    row.event_status === 'DRAFT' ||
    row.event_status === 'ARCHIVED' ||
    !POSITIVE_STATUSES.includes(studentStatus)
  ) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Dokumen tidak valid atau tidak terdaftar di sistem verifikasi Kabary.'
    })
  }

  const announcementMs = Date.parse(row.announcement_at)
  if (Number.isNaN(announcementMs) || Date.now() < announcementMs) {
    throw createError({
      statusCode: 403,
      statusMessage: 'Dokumen resmi belum dapat diverifikasi sebelum jadwal rilis.'
    })
  }

  const isPro = isAccountPro(row.school_plan, row.plan)
  const addons = parseAddonsJson(row.addons_json)
  const isWhiteLabel = Boolean(addons.whitelabel)
  const templateKey = (row.doc_template || 'SKL').toUpperCase()
  const meta = DOC_TEMPLATE_META[templateKey] || DOC_TEMPLATE_META.SKL
  const docNumber =
    resolveDocumentNumber({
      studentDocNumber: row.doc_number,
      eventDocFormat: row.doc_number_format,
      legacySklFormat: row.skl_number_format,
      rowOrder: row.row_order
    }) || `KBR-${row.nisn}`

  const checkedAt = new Date().toISOString()

  return {
    verified: true,
    checkedAt,
    verifiedAtLocal: formatEventLocalDate(checkedAt, row.timezone),
    isPro,
    document: {
      verifyToken: row.verify_token,
      docTemplate: templateKey,
      docHeading: meta.heading,
      docNumber,
      sklNumber: docNumber,
      issuePlaceDate: row.skl_issue_place_date,
      academicYear: row.academic_year,
      eventTitle: row.event_title,
      portalSlug: row.slug,
      primaryKeyLabel: row.primary_key_label || 'NISN'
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
}
