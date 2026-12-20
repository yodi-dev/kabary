export type EventTypeKey = 'KELULUSAN' | 'PPDB' | 'PEMBAGIAN_KELAS' | 'SELEKSI_UMUM'
export type SecondaryKeyMode = 'BIRTH_DATE' | 'ACCESS_CODE' | 'NONE'
export type DocTemplateKey = 'SKL' | 'SPMB' | 'KELAS' | 'SURAT_KETERANGAN'

export interface EventPresetConfig {
  key: EventTypeKey
  label: string
  shortLabel: string
  shortDescription: string
  suggestedTitle: string
  includeGradesInTemplate: boolean
  defaultPrimaryKeyLabel: string
  defaultSecondaryKeyMode: SecondaryKeyMode
  defaultSecondaryKeyLabel: string
  defaultDocTemplate: DocTemplateKey
  defaultWelcomeNote: string
  defaultGraduationNote: string
  defaultDocIntroText: string
  defaultWaTemplate: string
  defaultPositiveStatus: string
}

export const EVENT_PRESETS: Record<EventTypeKey, EventPresetConfig> = {
  KELULUSAN: {
    key: 'KELULUSAN',
    label: 'Pengumuman Kelulusan',
    shortLabel: 'Kelulusan & SKL',
    shortDescription: 'NISN + Tgl Lahir · Nilai & cetak SKL otomatis.',
    suggestedTitle: 'Pengumuman Kelulusan Siswa',
    includeGradesInTemplate: true,
    defaultPrimaryKeyLabel: 'NISN',
    defaultSecondaryKeyMode: 'BIRTH_DATE',
    defaultSecondaryKeyLabel: 'Tanggal Lahir',
    defaultDocTemplate: 'SKL',
    defaultWelcomeNote:
      'Masukkan NISN dan Tanggal Lahir siswa untuk melihat hasil kelulusan serta mengunduh Surat Keterangan Lulus (SKL) resmi.',
    defaultGraduationNote:
      'Selamat kepada peserta didik yang dinyatakan lulus. Harap menjaga ketertiban dan mengikuti arahan resmi sekolah.',
    defaultDocIntroText:
      'Yang bertanda tangan di bawah ini Kepala Sekolah menerangkan bahwa peserta didik berikut telah memenuhi kriteria kelulusan:',
    defaultWaTemplate: `*PENGUMUMAN KELULUSAN RESMI*
*{JUDUL_EVENT}*
{NAMA_SEKOLAH} · TA {TAHUN_AJARAN}

Yth. Bapak/Ibu Orang Tua/Wali Murid,
Hasil kelulusan dan Surat Keterangan Lulus (SKL) digital dapat diakses secara online mulai:

Jadwal: *{JADWAL}*
Syarat Cek: {KUNCI_CEK}

Tautan resmi:
{LINK_PORTAL}

Terima kasih atas perhatian dan kerja samanya.
_Pesan resmi dari {NAMA_SEKOLAH}._`,
    defaultPositiveStatus: 'LULUS'
  },
  PPDB: {
    key: 'PPDB',
    label: 'Seleksi SPMB / PPDB',
    shortLabel: 'SPMB / PPDB',
    shortDescription: 'No. Pendaftaran + Tgl Lahir · Bukti diterima.',
    suggestedTitle: 'Pengumuman Hasil SPMB / PPDB',
    includeGradesInTemplate: true,
    defaultPrimaryKeyLabel: 'Nomor Pendaftaran',
    defaultSecondaryKeyMode: 'BIRTH_DATE',
    defaultSecondaryKeyLabel: 'Tanggal Lahir',
    defaultDocTemplate: 'SPMB',
    defaultWelcomeNote:
      'Masukkan Nomor Pendaftaran dan Tanggal Lahir calon peserta didik untuk melihat hasil seleksi SPMB / PPDB.',
    defaultGraduationNote:
      'Bagi peserta yang dinyatakan DITERIMA, harap melakukan daftar ulang sesuai jadwal yang tertera pada bukti penerimaan.',
    defaultDocIntroText:
      'Berdasarkan hasil verifikasi dan seleksi penerimaan peserta didik baru, panitia menerangkan bahwa calon peserta didik berikut:',
    defaultWaTemplate: `*PENGUMUMAN SELEKSI SPMB / PPDB*
*{JUDUL_EVENT}*
{NAMA_SEKOLAH} · TA {TAHUN_AJARAN}

Yth. Bapak/Ibu Orang Tua/Calon Peserta Didik,
Hasil seleksi penerimaan dan bukti diterima dapat diakses secara online mulai:

Jadwal: *{JADWAL}*
Syarat Cek: {KUNCI_CEK}

Tautan resmi:
{LINK_PORTAL}

Bagi yang dinyatakan diterima, mohon mengikuti jadwal daftar ulang sesuai keterangan pada dokumen. Terima kasih.
_Pesan resmi dari {NAMA_SEKOLAH}._`,
    defaultPositiveStatus: 'DITERIMA'
  },
  PEMBAGIAN_KELAS: {
    key: 'PEMBAGIAN_KELAS',
    label: 'Pembagian Kelas / Rombel',
    shortLabel: 'Pembagian Kelas',
    shortDescription: 'Cukup NISN / ID Siswa · Tanpa kolom nilai.',
    suggestedTitle: 'Pengumuman Pembagian Kelas',
    includeGradesInTemplate: false,
    defaultPrimaryKeyLabel: 'NISN / ID Siswa',
    defaultSecondaryKeyMode: 'NONE',
    defaultSecondaryKeyLabel: '',
    defaultDocTemplate: 'KELAS',
    defaultWelcomeNote:
      'Masukkan NISN atau ID Siswa untuk melihat penempatan kelas, ruang belajar, dan wali kelas Anda.',
    defaultGraduationNote:
      'Silakan mencatat ruang kelas serta nama wali kelas Anda untuk hari pertama masuk sekolah.',
    defaultDocIntroText:
      'Dengan ini disampaikan penetapan penempatan kelas/rombongan belajar bagi peserta didik berikut:',
    defaultWaTemplate: `*INFO PEMBAGIAN KELAS*
*{JUDUL_EVENT}*
{NAMA_SEKOLAH} · TA {TAHUN_AJARAN}

Yth. Bapak/Ibu Orang Tua/Wali Murid,
Informasi penempatan kelas dan ruang belajar dapat dilihat secara online mulai:

Jadwal: *{JADWAL}*
Syarat Cek: {KUNCI_CEK}

Tautan resmi:
{LINK_PORTAL}

Silakan mencatat ruang kelas serta informasi wali kelas untuk hari pertama masuk sekolah. Terima kasih.
_Pesan resmi dari {NAMA_SEKOLAH}._`,
    defaultPositiveStatus: 'TERDAFTAR'
  },
  SELEKSI_UMUM: {
    key: 'SELEKSI_UMUM',
    label: 'Seleksi Umum / Beasiswa / Lomba',
    shortLabel: 'Seleksi Umum',
    shortDescription: 'ID Peserta + PIN Akses · Surat hasil.',
    suggestedTitle: 'Pengumuman Hasil Seleksi',
    includeGradesInTemplate: true,
    defaultPrimaryKeyLabel: 'ID Peserta',
    defaultSecondaryKeyMode: 'ACCESS_CODE',
    defaultSecondaryKeyLabel: 'PIN / Kode Akses',
    defaultDocTemplate: 'SURAT_KETERANGAN',
    defaultWelcomeNote:
      'Masukkan ID Peserta dan PIN / Kode Akses dari kartu peserta untuk melihat hasil seleksi resmi.',
    defaultGraduationNote:
      'Peserta yang dinyatakan LOLOS dimohon mengikuti tahap pemberkasan atau pengarahan selanjutnya.',
    defaultDocIntroText:
      'Panitia pelaksana dengan ini menerangkan hasil evaluasi dan penetapan terhadap peserta berikut:',
    defaultWaTemplate: `*PENGUMUMAN HASIL SELEKSI*
*{JUDUL_EVENT}*
{NAMA_SEKOLAH} · {TAHUN_AJARAN}

Yth. Peserta / Orang Tua / Wali,
Hasil seleksi resmi dapat diakses secara online mulai:

Jadwal: *{JADWAL}*
Syarat Cek: {KUNCI_CEK}

Tautan resmi:
{LINK_PORTAL}

Terima kasih atas partisipasi Anda.
_Pesan resmi dari {NAMA_SEKOLAH}._`,
    defaultPositiveStatus: 'LOLOS'
  }
}

export function getEventPreset(eventType?: string | null): EventPresetConfig {
  const key = (eventType || 'KELULUSAN').toUpperCase() as EventTypeKey
  if (key in EVENT_PRESETS) {
    return EVENT_PRESETS[key]
  }
  return EVENT_PRESETS.KELULUSAN
}

export function getWaTemplateForEventType(eventType?: string | null): string {
  return getEventPreset(eventType).defaultWaTemplate || DEFAULT_WA_TEMPLATE
}

export function resolveDocumentNumber(opts: {
  studentDocNumber?: string | null
  eventDocFormat?: string | null
  legacySklFormat?: string | null
  rowOrder?: number | null
}): string {
  const override = opts.studentDocNumber?.trim()
  if (override) {
    return override
  }

  const format = (opts.eventDocFormat || opts.legacySklFormat || '').trim()
  if (!format) {
    return ''
  }

  if (format.includes('{NO_URUT}')) {
    const seq = String(Math.max(1, Number(opts.rowOrder || 1))).padStart(3, '0')
    return format.replaceAll('{NO_URUT}', seq)
  }

  return format
}

export const DOC_TEMPLATE_HEADINGS: Record<DocTemplateKey, string> = {
  SKL: 'SURAT KETERANGAN LULUS',
  SPMB: 'BUKTI DITERIMA SELEKSI SPMB / PPDB',
  KELAS: 'SURAT KETERANGAN PENEMPATAN KELAS',
  SURAT_KETERANGAN: 'SURAT KETERANGAN HASIL SELEKSI'
}

export const DEFAULT_WA_TEMPLATE = `*PENGUMUMAN RESMI*
*{JUDUL_EVENT}*
{NAMA_SEKOLAH} · TA {TAHUN_AJARAN}

Yth. Bapak/Ibu Orang Tua/Wali Murid,
Hasil pengumuman dapat diakses secara online mulai:

Jadwal: *{JADWAL}*
Syarat Cek: {KUNCI_CEK}

Tautan resmi:
{LINK_PORTAL}

Terima kasih atas perhatian dan kerja samanya.
_Pesan resmi dari {NAMA_SEKOLAH}._`

export interface WaTemplatePreset {
  key: 'release' | 'reminder' | 'followup'
  label: string
  template: string
}

export const WA_TEMPLATE_PRESETS: WaTemplatePreset[] = [
  {
    key: 'release',
    label: 'Resmi / Rilis',
    template: DEFAULT_WA_TEMPLATE
  },
  {
    key: 'reminder',
    label: 'Pengingat H-1',
    template: `*PENGINGAT JADWAL PENGUMUMAN*
*{JUDUL_EVENT}*
{NAMA_SEKOLAH} · TA {TAHUN_AJARAN}

Yth. Bapak/Ibu Orang Tua/Wali Murid,
Kami mengingatkan bahwa pengumuman resmi akan dibuka pada:

Jadwal: *{JADWAL}*
Persiapan: {KUNCI_CEK}

Portal akan terbuka otomatis sesuai jadwal melalui tautan:
{LINK_PORTAL}

Mohon simpan pesan ini agar memudahkan saat pengecekan. Terima kasih.
_Pesan resmi dari {NAMA_SEKOLAH}._`
  },
  {
    key: 'followup',
    label: 'Belum Cek',
    template: `*PENGINGAT PENGECEKAN HASIL*
*{JUDUL_EVENT}*
{NAMA_SEKOLAH}

Yth. Bapak/Ibu Orang Tua/Wali Murid,
Bagi yang belum sempat membuka hasil pengumuman, silakan segera mengakses tautan resmi berikut:

{LINK_PORTAL}

Syarat Cek: {KUNCI_CEK}

Apabila ada kendala saat mengakses data, silakan hubungi panitia/wali kelas. Terima kasih.
_Pesan resmi dari {NAMA_SEKOLAH}._`
  }
]

export function renderWaBroadcastTemplate(
  template: string | null | undefined,
  vars: {
    schoolName: string
    eventTitle: string
    academicYear: string
    schedule: string
    portalUrl: string
    keyInstruction: string
  }
): string {
  const raw = template && template.trim() ? template : DEFAULT_WA_TEMPLATE
  return raw
    .replaceAll('{NAMA_SEKOLAH}', vars.schoolName)
    .replaceAll('{JUDUL_EVENT}', vars.eventTitle)
    .replaceAll('{TAHUN_AJARAN}', vars.academicYear)
    .replaceAll('{JADWAL}', vars.schedule)
    .replaceAll('{LINK_PORTAL}', vars.portalUrl)
    .replaceAll('{KUNCI_CEK}', vars.keyInstruction)
}
