export type EventTypeKey = 'KELULUSAN' | 'PPDB' | 'PEMBAGIAN_KELAS' | 'SELEKSI_UMUM'
export type SecondaryKeyMode = 'BIRTH_DATE' | 'ACCESS_CODE' | 'NONE'
export type DocTemplateKey = 'SKL' | 'SPMB' | 'KELAS' | 'SURAT_KETERANGAN'

export interface EventPresetConfig {
  key: EventTypeKey
  label: string
  defaultPrimaryKeyLabel: string
  defaultSecondaryKeyMode: SecondaryKeyMode
  defaultSecondaryKeyLabel: string
  defaultDocTemplate: DocTemplateKey
  defaultWelcomeNote: string
  defaultGraduationNote: string
  defaultDocIntroText: string
  defaultPositiveStatus: string
}

export const EVENT_PRESETS: Record<EventTypeKey, EventPresetConfig> = {
  KELULUSAN: {
    key: 'KELULUSAN',
    label: 'Pengumuman Kelulusan',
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
    defaultPositiveStatus: 'LULUS'
  },
  PPDB: {
    key: 'PPDB',
    label: 'Seleksi SPMB / PPDB',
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
    defaultPositiveStatus: 'DITERIMA'
  },
  PEMBAGIAN_KELAS: {
    key: 'PEMBAGIAN_KELAS',
    label: 'Pembagian Kelas / Rombel',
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
    defaultPositiveStatus: 'TERDAFTAR'
  },
  SELEKSI_UMUM: {
    key: 'SELEKSI_UMUM',
    label: 'Seleksi Umum / Beasiswa / Lomba',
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

export const DEFAULT_WA_TEMPLATE = `Yth. Bapak/Ibu Orang Tua/Wali Murid {NAMA_SEKOLAH},

{JUDUL_EVENT} Tahun Ajaran {TAHUN_AJARAN} dapat diakses secara online mulai:
Jadwal: {JADWAL}

Silakan buka tautan resmi berikut:
{LINK_PORTAL}

{KUNCI_CEK} Terima kasih.`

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
