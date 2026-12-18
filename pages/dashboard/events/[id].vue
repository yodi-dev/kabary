<script setup lang="ts">
import * as XLSX from 'xlsx'
import {
  ArrowLeft,
  Download,
  Upload,
  Plus,
  Copy,
  Check,
  ExternalLink,
  Trash2,
  Sparkles,
  Eye,
  FileCheck2,
  MessageCircle,
  KeyRound,
  Save,
  AlertTriangle
} from 'lucide-vue-next'
import { PORTAL_THEMES, normalizeThemeKey } from '~/utils/themes'
import {
  EVENT_PRESETS,
  getEventPreset,
  resolveDocumentNumber,
  type DocTemplateKey,
  type EventTypeKey,
  type SecondaryKeyMode
} from '~/utils/eventPresets'
import {
  parseSpreadsheetRows,
  sanitizeExcelCell,
  type NormalizedStudentRow
} from '~/utils/studentImport'
import {
  utcIsoToLocalDateTimeInput,
  formatIndonesianAnnouncementTime,
  type IndonesiaTimezone
} from '~/utils/timezone'

const route = useRoute()
const eventId = computed(() => String(route.params.id || ''))
const config = useRuntimeConfig()
const freeLimit = Number(config.public.freeStudentLimit || 50)

const { data, error: loadError, refresh } = await useFetch(() => `/api/dashboard/events/${eventId.value}`)
if (loadError.value?.statusCode === 401) {
  await navigateTo('/login')
}

const school = computed(() => data.value?.school as any)
const evt = computed(() => data.value?.event as any)
const students = computed(() => (data.value?.students || []) as any[])

const isPro = computed(() => school.value?.plan === 'PRO' || evt.value?.plan === 'PRO')
const primaryKeyLabel = computed(() => evt.value?.primary_key_label || 'NISN')
const secondaryKeyMode = computed(
  () => (evt.value?.secondary_key_mode || 'BIRTH_DATE') as SecondaryKeyMode
)
const secondaryKeyLabel = computed(() => {
  if (secondaryKeyMode.value === 'ACCESS_CODE') {
    return evt.value?.secondary_key_label || 'PIN / Kode Akses'
  }
  if (secondaryKeyMode.value === 'BIRTH_DATE') {
    return 'Tanggal Lahir'
  }
  return ''
})

const activeTab = ref<'students' | 'portal' | 'skl' | 'pro'>('students')
const toastMsg = ref('')
const toastType = ref<'success' | 'error'>('success')

function notify(msg: string, type: 'success' | 'error' = 'success') {
  toastMsg.value = msg
  toastType.value = type
  setTimeout(() => {
    if (toastMsg.value === msg) toastMsg.value = ''
  }, 4500)
}

function getStatusBadgeClass(status: string) {
  const upper = (status || '').toUpperCase()
  if (['LULUS', 'DITERIMA', 'LOLOS', 'TERDAFTAR'].includes(upper)) {
    return 'bg-status-positive-bg text-status-positive'
  }
  if (['DITUNDA', 'CADANGAN', 'VERIFIKASI'].includes(upper)) {
    return 'bg-status-pending-bg text-status-pending'
  }
  return 'bg-status-negative-bg text-status-negative'
}

// ---------- TAB 1: STUDENTS & EXCEL ----------
const searchQuery = ref('')
const filterStatus = ref<'ALL' | 'CHECKED' | 'UNCHECKED' | 'POSITIVE' | 'PENDING' | 'NEGATIVE'>('ALL')

const filteredStudents = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  return students.value.filter((s) => {
    const matchText =
      !q ||
      s.name.toLowerCase().includes(q) ||
      s.nisn.toLowerCase().includes(q) ||
      (s.class_name || '').toLowerCase().includes(q)
    if (!matchText) return false
    if (filterStatus.value === 'CHECKED') return Number(s.checked_count || 0) > 0
    if (filterStatus.value === 'UNCHECKED') return Number(s.checked_count || 0) === 0
    const upper = (s.status || '').toUpperCase()
    if (filterStatus.value === 'POSITIVE') return ['LULUS', 'DITERIMA', 'LOLOS', 'TERDAFTAR'].includes(upper)
    if (filterStatus.value === 'PENDING') return ['DITUNDA', 'CADANGAN', 'VERIFIKASI'].includes(upper)
    if (filterStatus.value === 'NEGATIVE') return ['TIDAK LULUS', 'BELUM DITERIMA'].includes(upper)
    return true
  })
})

const checkedCount = computed(() => students.value.filter((s) => Number(s.checked_count || 0) > 0).length)

// Excel Template Download
function downloadExcelTemplate() {
  const pkLabel = primaryKeyLabel.value
  const preset = getEventPreset(evt.value?.event_type)
  const sampleRow1: Record<string, unknown> = {
    [pkLabel]: "'0134567890",
    'Nama Lengkap': 'Bima Arya Pratama'
  }
  const sampleRow2: Record<string, unknown> = {
    [pkLabel]: "'0131122334",
    'Nama Lengkap': 'Rafi Ahmad Fauzan'
  }

  if (secondaryKeyMode.value === 'BIRTH_DATE') {
    sampleRow1['Tanggal Lahir'] = '2014-05-12'
    sampleRow2['Tanggal Lahir'] = '2014-02-14'
  } else if (secondaryKeyMode.value === 'ACCESS_CODE') {
    sampleRow1['PIN'] = '482910'
    sampleRow2['PIN'] = '917304'
  }

  Object.assign(sampleRow1, {
    'Tempat Lahir': 'Sleman',
    Kelas: 'VI-A',
    'No Peserta': '01-001-001',
    Status: preset.defaultPositiveStatus,
    'Nomor Surat': '',
    'Nilai: Pendidikan Agama': 90,
    'Nilai: Bahasa Indonesia': 89,
    'Nilai: Matematika': 87,
    Catatan: ''
  })

  Object.assign(sampleRow2, {
    'Tempat Lahir': 'Bantul',
    Kelas: 'VI-B',
    'No Peserta': '01-002-014',
    Status: 'DITUNDA',
    'Nomor Surat': '',
    'Nilai: Pendidikan Agama': '',
    'Nilai: Bahasa Indonesia': '',
    'Nilai: Matematika': '',
    Catatan: 'Harap melengkapi berkas administrasi'
  })

  const ws = XLSX.utils.json_to_sheet([sampleRow1, sampleRow2])
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Data Peserta')
  XLSX.writeFile(wb, `Template-Kabary-${evt.value?.slug || 'portal'}.xlsx`)
}

// Export student check recap with formula-injection sanitization
function exportRecapExcel() {
  const pkLabel = primaryKeyLabel.value
  const rows = students.value.map((s) => ({
    [pkLabel]: sanitizeExcelCell(s.nisn),
    'Nama Lengkap': sanitizeExcelCell(s.name),
    Kelas: sanitizeExcelCell(s.class_name || ''),
    'Tanggal Lahir': sanitizeExcelCell(s.birth_date || '-'),
    Status: sanitizeExcelCell(s.status),
    'Nomor Surat': sanitizeExcelCell(
      resolveDocumentNumber({
        studentDocNumber: s.doc_number,
        eventDocFormat: evt.value?.doc_number_format,
        legacySklFormat: evt.value?.skl_number_format,
        rowOrder: s.row_order
      })
    ),
    'Rata-rata': s.average_score ?? '',
    'Sudah Cek': Number(s.checked_count || 0) > 0 ? 'SUDAH' : 'BELUM',
    'Jumlah Buka': s.checked_count || 0,
    'Pertama Dibuka': sanitizeExcelCell(s.first_checked_at || '-')
  }))
  const ws = XLSX.utils.json_to_sheet(rows)
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Rekap Pembukaan')
  XLSX.writeFile(wb, `Rekap-Kabary-${evt.value?.slug || 'portal'}.xlsx`)
}

// Import Excel Upload with extension & size guard (max 5 MB)
const parsedPreview = ref<{
  validStudents: NormalizedStudentRow[]
  errors: { row: number; message: string }[]
  detectedSubjects: string[]
} | null>(null)
const importMode = ref<'upsert' | 'replace'>('upsert')
const importing = ref(false)

async function handleFileSelect(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return

  if (!/\.(xlsx|xls|csv)$/i.test(file.name)) {
    notify('Format file tidak didukung. Gunakan file .xlsx, .xls, atau .csv.', 'error')
    input.value = ''
    return
  }
  if (file.size > 5 * 1024 * 1024) {
    notify('Ukuran file Excel maksimal 5 MB.', 'error')
    input.value = ''
    return
  }

  try {
    const buffer = await file.arrayBuffer()
    const wb = XLSX.read(buffer, { type: 'array' })
    const firstSheet = wb.SheetNames[0]
    const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets[firstSheet], {
      defval: ''
    })
    parsedPreview.value = parseSpreadsheetRows(rawRows, {
      secondaryKeyMode: secondaryKeyMode.value
    })
  } catch {
    notify('Gagal membaca file Excel. Pastikan file tidak rusak atau terproteksi kata sandi.', 'error')
  } finally {
    input.value = ''
  }
}

async function commitImport() {
  if (!parsedPreview.value || parsedPreview.value.validStudents.length === 0) return
  importing.value = true
  try {
    const res = await $fetch<{ inserted: number; updated: number }>(
      `/api/dashboard/events/${eventId.value}/students/import`,
      {
        method: 'POST',
        body: {
          mode: importMode.value,
          students: parsedPreview.value.validStudents
        }
      }
    )
    notify(`Berhasil menyimpan data: ${res.inserted} peserta baru, ${res.updated} diperbarui.`)
    parsedPreview.value = null
    await refresh()
  } catch (err: any) {
    notify(err?.data?.statusMessage || 'Gagal mengimpor data peserta.', 'error')
    if (err?.statusCode === 402) {
      activeTab.value = 'pro'
    }
  } finally {
    importing.value = false
  }
}

// Manual Add Student Dialog
const addDialogRef = ref<HTMLDialogElement | null>(null)
const { openDialog: openAddDialog, closeDialog: closeAddDialog } = useDialogLightDismiss(addDialogRef)
const manualForm = reactive({
  nisn: '',
  name: '',
  birthDate: '',
  accessCode: '',
  birthPlace: '',
  className: '',
  examNumber: '',
  status: 'LULUS',
  averageScore: '',
  docNumber: '',
  customNote: ''
})
const savingManual = ref(false)

async function submitManualStudent() {
  savingManual.value = true
  try {
    await $fetch(`/api/dashboard/events/${eventId.value}/students`, {
      method: 'POST',
      body: {
        ...manualForm,
        averageScore: manualForm.averageScore ? Number(manualForm.averageScore) : null
      }
    })
    closeAddDialog()
    Object.assign(manualForm, {
      nisn: '',
      name: '',
      birthDate: '',
      accessCode: '',
      birthPlace: '',
      className: '',
      examNumber: '',
      status: getEventPreset(evt.value?.event_type).defaultPositiveStatus,
      averageScore: '',
      docNumber: '',
      customNote: ''
    })
    notify('Data peserta berhasil disimpan.')
    await refresh()
  } catch (err: any) {
    notify(err?.data?.statusMessage || 'Gagal menyimpan peserta.', 'error')
    if (err?.statusCode === 402) {
      closeAddDialog()
      activeTab.value = 'pro'
    }
  } finally {
    savingManual.value = false
  }
}

// Delete single student (native <dialog>, no browser confirm)
const deleteDialogRef = ref<HTMLDialogElement | null>(null)
const { openDialog: openDeleteDialog, closeDialog: closeDeleteDialog } = useDialogLightDismiss(deleteDialogRef)
const deleteTarget = ref<{ id: string; name: string } | null>(null)
const deletingSingle = ref(false)

function promptDeleteStudent(studentId: string, name: string) {
  deleteTarget.value = { id: studentId, name }
  openDeleteDialog()
}

async function confirmDeleteStudent() {
  if (!deleteTarget.value) return
  deletingSingle.value = true
  try {
    await $fetch(`/api/dashboard/events/${eventId.value}/students/${deleteTarget.value.id}`, {
      method: 'DELETE'
    })
    notify(`Peserta ${deleteTarget.value.name} dihapus.`)
    closeDeleteDialog()
    deleteTarget.value = null
    await refresh()
  } catch (err: any) {
    notify(err?.data?.statusMessage || 'Gagal menghapus peserta.', 'error')
  } finally {
    deletingSingle.value = false
  }
}

// Purge all students (UU PDP compliance)
const purgeDialogRef = ref<HTMLDialogElement | null>(null)
const { openDialog: openPurgeDialog, closeDialog: closePurgeDialog } = useDialogLightDismiss(purgeDialogRef)
const purgeConfirmSlug = ref('')
const purging = ref(false)
const purgeError = ref('')

async function confirmPurgeStudents() {
  purgeError.value = ''
  purging.value = true
  try {
    const res = await $fetch<{ deletedCount: number }>(
      `/api/dashboard/events/${eventId.value}/students/purge`,
      {
        method: 'DELETE',
        body: { confirmSlug: purgeConfirmSlug.value.trim() }
      }
    )
    closePurgeDialog()
    purgeConfirmSlug.value = ''
    notify(`Seluruh data peserta (${res.deletedCount} data) berhasil dibersihkan secara permanen.`)
    await refresh()
  } catch (err: any) {
    purgeError.value = err?.data?.statusMessage || 'Gagal menghapus data peserta.'
  } finally {
    purging.value = false
  }
}

// ---------- TAB 2: PORTAL, SCHEDULE & VERIFICATION KEYS ----------
const portalForm = reactive({
  title: '',
  slug: '',
  event_type: 'KELULUSAN' as EventTypeKey,
  academic_year: '2025/2026',
  announcement_local: '',
  timezone: 'WIB' as IndonesiaTimezone,
  theme_color: 'teal',
  status: 'PUBLISHED',
  primary_key_label: 'NISN',
  secondary_key_mode: 'BIRTH_DATE' as SecondaryKeyMode,
  secondary_key_label: 'Tanggal Lahir',
  welcome_note: '',
  graduation_note: ''
})

// ---------- TAB 3: KOP SURAT & DOKUMEN ----------
const sklForm = reactive({
  schoolName: '',
  npsn: '',
  kabupaten: '',
  address: '',
  kop_header_1: '',
  kop_header_2: '',
  principal_name: '',
  principal_nip: '',
  doc_template: 'SKL' as DocTemplateKey,
  doc_number_format: '',
  skl_issue_place_date: '',
  skl_intro_text: ''
})

const docNumberPreview = computed(() =>
  resolveDocumentNumber({
    eventDocFormat: sklForm.doc_number_format,
    rowOrder: 1
  }) || 'Belum diatur'
)

watch(
  [evt, school],
  ([e, s]) => {
    if (e) {
      portalForm.title = e.title || ''
      portalForm.slug = e.slug || ''
      portalForm.event_type = (e.event_type || 'KELULUSAN') as EventTypeKey
      portalForm.academic_year = e.academic_year || '2025/2026'
      portalForm.timezone = (e.timezone || 'WIB') as IndonesiaTimezone
      portalForm.announcement_local = utcIsoToLocalDateTimeInput(e.announcement_at, portalForm.timezone)
      portalForm.theme_color = normalizeThemeKey(e.theme_color)
      portalForm.status = e.status || 'PUBLISHED'
      portalForm.primary_key_label = e.primary_key_label || 'NISN'
      portalForm.secondary_key_mode = (e.secondary_key_mode || 'BIRTH_DATE') as SecondaryKeyMode
      portalForm.secondary_key_label = e.secondary_key_label || ''
      portalForm.welcome_note = e.welcome_note || ''
      portalForm.graduation_note = e.graduation_note || ''

      sklForm.doc_template = (e.doc_template || 'SKL') as DocTemplateKey
      sklForm.doc_number_format = e.doc_number_format || e.skl_number_format || ''
      sklForm.skl_issue_place_date = e.skl_issue_place_date || ''
      sklForm.skl_intro_text = e.skl_intro_text || ''
    }
    if (s) {
      sklForm.schoolName = s.name || ''
      sklForm.npsn = s.npsn || ''
      sklForm.kabupaten = s.kabupaten || ''
      sklForm.address = s.address || ''
      sklForm.kop_header_1 = s.kop_header_1 || ''
      sklForm.kop_header_2 = s.kop_header_2 || ''
      sklForm.principal_name = s.principal_name || ''
      sklForm.principal_nip = s.principal_nip || ''
    }
  },
  { immediate: true }
)

function applyEventPresetDefaults() {
  const preset = getEventPreset(portalForm.event_type)
  portalForm.primary_key_label = preset.defaultPrimaryKeyLabel
  portalForm.secondary_key_mode = preset.defaultSecondaryKeyMode
  portalForm.secondary_key_label = preset.defaultSecondaryKeyLabel
  portalForm.welcome_note = preset.defaultWelcomeNote
  portalForm.graduation_note = preset.defaultGraduationNote
  sklForm.doc_template = preset.defaultDocTemplate
  sklForm.doc_number_format = sklForm.doc_number_format || ''
  sklForm.skl_intro_text = preset.defaultDocIntroText
  notify(`Preset "${preset.label}" diterapkan. Klik Simpan untuk menyimpan perubahan.`)
}

const savingPortal = ref(false)
async function savePortalSettings() {
  savingPortal.value = true
  try {
    await $fetch(`/api/dashboard/events/${eventId.value}`, {
      method: 'PUT',
      body: {
        ...portalForm,
        doc_template: sklForm.doc_template,
        doc_number_format: sklForm.doc_number_format,
        skl_number_format: sklForm.doc_number_format,
        skl_issue_place_date: sklForm.skl_issue_place_date,
        skl_intro_text: sklForm.skl_intro_text
      }
    })
    notify('Pengaturan portal, jadwal, dan kunci cek berhasil disimpan.')
    await refresh()
  } catch (err: any) {
    notify(err?.data?.statusMessage || 'Gagal menyimpan pengaturan portal.', 'error')
  } finally {
    savingPortal.value = false
  }
}

const savingSkl = ref(false)
async function saveSklSettings() {
  savingSkl.value = true
  try {
    await $fetch('/api/dashboard/school', {
      method: 'PUT',
      body: {
        name: sklForm.schoolName,
        npsn: sklForm.npsn,
        kabupaten: sklForm.kabupaten,
        address: sklForm.address,
        kop_header_1: sklForm.kop_header_1,
        kop_header_2: sklForm.kop_header_2,
        principal_name: sklForm.principal_name,
        principal_nip: sklForm.principal_nip
      }
    })
    await $fetch(`/api/dashboard/events/${eventId.value}`, {
      method: 'PUT',
      body: {
        ...portalForm,
        doc_template: sklForm.doc_template,
        doc_number_format: sklForm.doc_number_format,
        skl_number_format: sklForm.doc_number_format,
        skl_issue_place_date: sklForm.skl_issue_place_date,
        skl_intro_text: sklForm.skl_intro_text
      }
    })
    notify('Kop surat & pengaturan dokumen resmi berhasil disimpan.')
    await refresh()
  } catch (err: any) {
    notify(err?.data?.statusMessage || 'Gagal menyimpan kop surat dokumen.', 'error')
  } finally {
    savingSkl.value = false
  }
}

// Canvas image resize & upload for Logo / Signature
const uploadingKind = ref<'logo' | 'signature' | null>(null)
async function handleMediaUpload(e: Event, kind: 'logo' | 'signature') {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return

  uploadingKind.value = kind
  try {
    const img = new Image()
    const objectUrl = URL.createObjectURL(file)
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve()
      img.onerror = () => reject(new Error('Gagal membaca gambar'))
      img.src = objectUrl
    })

    const maxDim = 360
    const scale = Math.min(1, maxDim / Math.max(img.width, img.height))
    const w = Math.max(1, Math.round(img.width * scale))
    const h = Math.max(1, Math.round(img.height * scale))

    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')!
    ctx.drawImage(img, 0, 0, w, h)
    URL.revokeObjectURL(objectUrl)

    const mimeType = 'image/png'
    const dataBase64 = canvas.toDataURL(mimeType, 0.85)

    await $fetch('/api/dashboard/media', {
      method: 'POST',
      body: { kind, mimeType, dataBase64 }
    })
    notify(`${kind === 'logo' ? 'Logo sekolah' : 'Tanda tangan Kepsek'} berhasil diunggah.`)
    await refresh()
  } catch (err: any) {
    notify(err?.data?.statusMessage || 'Gagal mengunggah gambar.', 'error')
  } finally {
    uploadingKind.value = null
    input.value = ''
  }
}

// Copy links & WA Broadcast
const copiedType = ref('')
async function copyText(text: string, label: string) {
  await navigator.clipboard.writeText(text)
  copiedType.value = label
  setTimeout(() => {
    copiedType.value = ''
  }, 2000)
}

const publicUrl = computed(() => {
  const base = (config.public.appUrl || 'https://kabary.awanbeo.my.id').replace(/\/$/, '')
  return `${base}/s/${evt.value?.slug || ''}`
})

const waBroadcastText = computed(() => {
  if (!evt.value || !school.value) return ''
  const schedule = formatIndonesianAnnouncementTime(evt.value.announcement_at, evt.value.timezone)
  const keyInstruction =
    secondaryKeyMode.value === 'NONE'
      ? `Siapkan ${primaryKeyLabel.value} peserta.`
      : `Siapkan ${primaryKeyLabel.value} dan ${secondaryKeyLabel.value} peserta.`
  return `Yth. Bapak/Ibu Orang Tua/Wali Murid ${school.value.name},\n\n${evt.value.title} Tahun Ajaran ${evt.value.academic_year} dapat diakses secara online mulai:\nJadwal: ${schedule}\n\nSilakan buka tautan resmi berikut:\n${publicUrl.value}\n\n${keyInstruction} Terima kasih.`
})

// ---------- TAB 4: PRO UPGRADE ----------
const licenseInput = ref('')
const redeeming = ref(false)

async function handleRedeem() {
  if (!licenseInput.value.trim()) return
  redeeming.value = true
  try {
    const res = await $fetch<{ scope: string }>('/api/dashboard/redeem', {
      method: 'POST',
      body: { code: licenseInput.value }
    })
    licenseInput.value = ''
    notify(
      res.scope === 'PRO_ACCOUNT'
        ? 'Selamat! Paket Pro Sekolah permanen berhasil diaktifkan untuk akun Anda.'
        : 'Add-on berhasil diaktifkan untuk akun sekolah Anda.'
    )
    await refresh()
  } catch (err: any) {
    notify(err?.data?.statusMessage || 'Kode lisensi tidak valid.', 'error')
  } finally {
    redeeming.value = false
  }
}

const waOrderLink = computed(() => {
  const wa = String(config.public.adminWa || '6281234567890').replace(/\D/g, '')
  const msg = `Halo Admin Awanbeo, saya ingin mengaktifkan Paket Pro Sekolah Kabary (Rp 299.000 sekali bayar permanen) untuk:\n- Instansi: ${school.value?.name || ''}\n- Email: ${school.value?.email || ''}\n\nMohon info QRIS / pembayarannya.`
  return `https://wa.me/${wa}?text=${encodeURIComponent(msg)}`
})

const firstDocStudent = computed(() =>
  students.value.find((s) => ['LULUS', 'DITERIMA', 'LOLOS', 'TERDAFTAR'].includes((s.status || '').toUpperCase()))
)
</script>

<template>
  <div class="min-h-screen bg-canvas text-ink">
    <!-- Header -->
    <header class="border-b border-hairline bg-surface">
      <div class="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
        <div class="flex items-center gap-3">
          <NuxtLink
            to="/dashboard"
            class="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-hairline px-3 py-2 text-xs font-semibold text-ink hover:bg-canvas"
          >
            <ArrowLeft class="h-3.5 w-3.5" />
            <span>Dashboard</span>
          </NuxtLink>
          <div>
            <div class="flex items-center gap-2">
              <h1 class="text-sm font-bold text-ink sm:text-base">{{ evt?.title || 'Memuat...' }}</h1>
              <span
                v-if="evt"
                :class="isPro ? 'bg-primary text-white' : 'bg-canvas border border-hairline text-ink'"
                class="rounded-full px-2 py-0.5 text-[10px] font-bold"
              >
                {{ isPro ? 'PRO' : 'STARTER' }}
              </span>
            </div>
            <p class="text-xs text-ink-muted">{{ school?.name }} · /s/{{ evt?.slug }}</p>
          </div>
        </div>

        <div v-if="evt" class="flex items-center gap-2">
          <NuxtLink
            :to="`/s/${evt.slug}?preview=${evt.preview_token}`"
            target="_blank"
            class="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-hairline bg-canvas px-3.5 py-2 text-xs font-semibold text-ink hover:bg-primary-soft"
          >
            <Eye class="h-3.5 w-3.5" />
            <span>Pratinjau Portal</span>
          </NuxtLink>
          <NuxtLink
            :to="`/s/${evt.slug}`"
            target="_blank"
            class="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-primary px-3.5 py-2 text-xs font-semibold text-white hover:bg-primary-hover"
          >
            <ExternalLink class="h-3.5 w-3.5" />
            <span>Link Publik</span>
          </NuxtLink>
        </div>
      </div>

      <!-- Tabs -->
      <div class="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4 sm:px-6">
        <button
          type="button"
          :class="activeTab === 'students' ? 'border-primary text-primary font-bold' : 'border-transparent text-ink-muted hover:text-ink'"
          class="border-b-2 px-4 py-3 text-sm whitespace-nowrap transition tabular-nums"
          @click="activeTab = 'students'"
        >
          1. Data Peserta ({{ students.length }}{{ !isPro ? `/${freeLimit}` : '' }})
        </button>
        <button
          type="button"
          :class="activeTab === 'portal' ? 'border-primary text-primary font-bold' : 'border-transparent text-ink-muted hover:text-ink'"
          class="border-b-2 px-4 py-3 text-sm whitespace-nowrap transition"
          @click="activeTab = 'portal'"
        >
          2. Jadwal &amp; Kunci Cek
        </button>
        <button
          type="button"
          :class="activeTab === 'skl' ? 'border-primary text-primary font-bold' : 'border-transparent text-ink-muted hover:text-ink'"
          class="border-b-2 px-4 py-3 text-sm whitespace-nowrap transition"
          @click="activeTab = 'skl'"
        >
          3. Kop Surat &amp; Dokumen
        </button>
        <button
          type="button"
          :class="activeTab === 'pro' ? 'border-primary text-primary font-bold' : 'border-transparent text-ink-muted hover:text-ink'"
          class="border-b-2 px-4 py-3 text-sm whitespace-nowrap transition flex items-center gap-1.5"
          @click="activeTab = 'pro'"
        >
          <Sparkles class="h-3.5 w-3.5" />
          <span>4. Paket &amp; Aktivasi</span>
        </button>
      </div>
    </header>

    <!-- Toast -->
    <div v-if="toastMsg" class="mx-auto mt-4 max-w-6xl px-4 sm:px-6">
      <div
        role="status"
        aria-live="polite"
        :class="
          toastType === 'error'
            ? 'border-status-negative-border bg-status-negative-bg text-status-negative'
            : 'border-status-positive-border bg-status-positive-bg text-status-positive'
        "
        class="rounded-xl border px-4 py-3 text-sm font-medium"
      >
        {{ toastMsg }}
      </div>
    </div>

    <main v-if="evt" class="mx-auto max-w-6xl px-4 py-7 sm:px-6">
      <!-- ==================== TAB 1: STUDENTS ==================== -->
      <div v-show="activeTab === 'students'" class="space-y-6">
        <!-- Import Action Box -->
        <div class="rounded-2xl border border-hairline bg-surface p-6 shadow-sm">
          <div class="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 class="text-lg font-bold text-ink">Import Data Peserta dari Excel</h2>
              <p class="mt-1 text-xs text-ink-muted">
                Template otomatis menyesuaikan kunci cek ({{ primaryKeyLabel }}
                <template v-if="secondaryKeyMode !== 'NONE'">+ {{ secondaryKeyLabel }}</template>
                ) serta kolom opsional <code>Nomor Surat</code>.
              </p>
            </div>
            <div class="flex flex-wrap gap-2.5">
              <button
                type="button"
                class="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-hairline bg-canvas px-4 py-2 text-xs font-semibold text-ink hover:bg-primary-soft"
                @click="downloadExcelTemplate"
              >
                <Download class="h-4 w-4" />
                <span>Unduh Template Excel</span>
              </button>

              <label class="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-white hover:bg-primary-hover">
                <Upload class="h-4 w-4" />
                <span>Upload File Excel (.xlsx / .csv)</span>
                <input type="file" accept=".xlsx,.xls,.csv" class="sr-only" @change="handleFileSelect" />
              </label>

              <button
                type="button"
                class="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-hairline bg-surface px-4 py-2 text-xs font-semibold text-ink hover:bg-canvas"
                @click="openAddDialog"
              >
                <Plus class="h-4 w-4" />
                <span>Tambah Manual</span>
              </button>
            </div>
          </div>

          <!-- Excel Parse Preview -->
          <div v-if="parsedPreview" class="mt-5 rounded-2xl border border-hairline bg-canvas p-4 space-y-3">
            <div class="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p class="text-sm font-bold text-ink">
                  Pratinjau Import: {{ parsedPreview.validStudents.length }} peserta siap disimpan
                </p>
                <p v-if="parsedPreview.detectedSubjects.length" class="text-xs text-ink-muted">
                  Kolom nilai terdeteksi: {{ parsedPreview.detectedSubjects.join(', ') }}
                </p>
              </div>
              <div class="flex items-center gap-3">
                <select
                  v-model="importMode"
                  aria-label="Mode import"
                  class="min-h-[40px] rounded-xl border border-hairline bg-surface px-3 py-2 text-xs font-semibold text-ink"
                >
                  <option value="upsert">Tambah &amp; Perbarui (Aman)</option>
                  <option value="replace">Ganti Semua Data Lama</option>
                </select>
                <button
                  type="button"
                  :disabled="importing || parsedPreview.validStudents.length === 0"
                  class="min-h-[40px] rounded-xl bg-status-positive px-4 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
                  @click="commitImport"
                >
                  {{ importing ? 'Menyimpan...' : 'Simpan ke Server' }}
                </button>
                <button
                  type="button"
                  class="text-xs font-semibold text-ink-muted hover:text-ink"
                  @click="parsedPreview = null"
                >
                  Batal
                </button>
              </div>
            </div>

            <div
              v-if="parsedPreview.errors.length"
              class="rounded-xl border border-status-negative-border bg-status-negative-bg p-3 text-xs text-status-negative space-y-1"
            >
              <p class="font-bold">{{ parsedPreview.errors.length }} baris bermasalah (dilewati):</p>
              <p v-for="err in parsedPreview.errors.slice(0, 5)" :key="err.row">
                • Baris {{ err.row }}: {{ err.message }}
              </p>
            </div>
          </div>
        </div>

        <!-- Student Table & Filters -->
        <div class="rounded-2xl border border-hairline bg-surface p-6 shadow-sm">
          <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-4">
            <div class="flex flex-wrap items-center gap-3">
              <h2 id="student-table-heading" class="text-base font-bold text-ink">
                Daftar Peserta ({{ students.length }})
              </h2>
              <span class="rounded-full bg-status-positive-bg px-3 py-1 text-xs font-semibold text-status-positive tabular-nums">
                Sudah Cek: {{ checkedCount }} / {{ students.length }}
              </span>
            </div>

            <div class="flex flex-wrap items-center gap-2">
              <button
                v-if="students.length > 0"
                type="button"
                class="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-hairline px-3.5 py-2 text-xs font-semibold text-ink hover:bg-canvas"
                @click="exportRecapExcel"
              >
                <Download class="h-3.5 w-3.5" />
                <span>Ekspor Rekap (.xlsx)</span>
              </button>
              <button
                v-if="students.length > 0 && evt.is_demo !== 1"
                type="button"
                class="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-status-negative-border bg-status-negative-bg px-3.5 py-2 text-xs font-semibold text-status-negative hover:opacity-90"
                @click="openPurgeDialog"
              >
                <Trash2 class="h-3.5 w-3.5" />
                <span>Bersihkan Data (UU PDP)</span>
              </button>
            </div>
          </div>

          <search class="mb-4 flex flex-col gap-2.5 sm:flex-row">
            <input
              v-model="searchQuery"
              type="search"
              aria-label="Cari nama, kunci primer, atau kelas"
              :placeholder="`Cari nama, ${primaryKeyLabel}, atau kelas...`"
              class="flex-1 min-h-[44px] rounded-xl border border-hairline bg-surface px-3.5 text-sm text-ink focus:border-primary focus:outline-none"
            />
            <select
              v-model="filterStatus"
              aria-label="Filter status peserta"
              class="min-h-[44px] rounded-xl border border-hairline bg-surface px-3.5 text-sm text-ink focus:border-primary focus:outline-none"
            >
              <option value="ALL">Semua Peserta</option>
              <option value="CHECKED">Sudah Membuka</option>
              <option value="UNCHECKED">Belum Membuka</option>
              <option value="POSITIVE">Status Positif (Lulus/Diterima/Lolos)</option>
              <option value="PENDING">Status Tunda / Cadangan</option>
              <option value="NEGATIVE">Status Tidak Lulus / Belum Diterima</option>
            </select>
          </search>

          <div v-if="filteredStudents.length === 0" class="rounded-xl border border-dashed border-hairline py-10 text-center text-sm text-ink-muted">
            Belum ada data peserta yang sesuai. Silakan unduh template Excel atau tambah peserta secara manual.
          </div>

          <div v-else tabindex="0" role="region" aria-labelledby="student-table-heading" class="overflow-x-auto">
            <table class="w-full text-left text-xs">
              <thead class="border-b border-hairline text-ink-muted">
                <tr>
                  <th class="py-2.5 pr-3">{{ primaryKeyLabel }}</th>
                  <th class="py-2.5 pr-3">Nama Peserta</th>
                  <th class="py-2.5 pr-3">Kelas</th>
                  <th v-if="secondaryKeyMode !== 'NONE'" class="py-2.5 pr-3">{{ secondaryKeyLabel }}</th>
                  <th class="py-2.5 pr-3">Status</th>
                  <th class="py-2.5 pr-3">Cek Portal</th>
                  <th class="py-2.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-hairline">
                <tr v-for="stu in filteredStudents" :key="stu.id" class="hover:bg-canvas/50">
                  <td class="py-3 pr-3 font-mono font-semibold text-ink">{{ stu.nisn }}</td>
                  <td class="py-3 pr-3 font-bold text-ink">{{ stu.name }}</td>
                  <td class="py-3 pr-3 text-ink-muted">{{ stu.class_name || '-' }}</td>
                  <td v-if="secondaryKeyMode !== 'NONE'" class="py-3 pr-3 font-mono text-ink-muted">
                    {{ secondaryKeyMode === 'ACCESS_CODE' ? (stu.access_code || '-') : (stu.birth_date || '-') }}
                  </td>
                  <td class="py-3 pr-3">
                    <span :class="getStatusBadgeClass(stu.status)" class="rounded-full px-2.5 py-0.5 font-bold">
                      {{ stu.status }}
                    </span>
                  </td>
                  <td class="py-3 pr-3 tabular-nums">
                    <span v-if="stu.checked_count > 0" class="font-semibold text-status-positive">
                      {{ stu.checked_count }}x dibuka
                    </span>
                    <span v-else class="text-ink-muted">Belum</span>
                  </td>
                  <td class="py-3 text-right space-x-2 whitespace-nowrap">
                    <NuxtLink
                      :to="`/doc/${stu.verify_token}?preview=${evt.preview_token}`"
                      target="_blank"
                      class="inline-flex items-center gap-1 rounded-lg border border-hairline px-2 py-1 font-semibold text-ink hover:bg-canvas"
                    >
                      <FileCheck2 class="h-3.5 w-3.5" />
                      <span>Dokumen</span>
                    </NuxtLink>
                    <button
                      v-if="evt.is_demo !== 1"
                      type="button"
                      class="inline-flex items-center rounded-lg p-1.5 text-status-negative hover:bg-status-negative-bg"
                      :aria-label="`Hapus ${stu.name}`"
                      @click="promptDeleteStudent(stu.id, stu.name)"
                    >
                      <Trash2 class="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- ==================== TAB 2: PORTAL, SCHEDULE & KEYS ==================== -->
      <div v-show="activeTab === 'portal'" class="grid gap-6 lg:grid-cols-3">
        <form class="lg:col-span-2 rounded-2xl border border-hairline bg-surface p-6 shadow-sm space-y-5" @submit.prevent="savePortalSettings">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h2 class="text-lg font-bold text-ink">Pengaturan Portal, Jadwal &amp; Kunci Cek</h2>
          </div>

          <div class="grid gap-3 sm:grid-cols-3">
            <div class="sm:col-span-2">
              <label for="p-type" class="block text-sm font-semibold text-ink">Jenis Event / Pengumuman</label>
              <select
                id="p-type"
                v-model="portalForm.event_type"
                class="mt-1 block w-full min-h-[46px] rounded-xl border border-hairline bg-surface px-3 text-sm text-ink focus:border-primary focus:outline-none"
              >
                <option v-for="preset in Object.values(EVENT_PRESETS)" :key="preset.key" :value="preset.key">
                  {{ preset.label }}
                </option>
              </select>
            </div>
            <div class="flex items-end">
              <button
                type="button"
                class="w-full min-h-[46px] rounded-xl border border-hairline bg-canvas px-3 text-xs font-semibold text-primary hover:bg-primary-soft transition"
                @click="applyEventPresetDefaults"
              >
                Terapkan Default Preset
              </button>
            </div>
          </div>

          <div>
            <label for="p-title" class="block text-sm font-semibold text-ink">Judul Pengumuman</label>
            <input
              id="p-title"
              v-model="portalForm.title"
              type="text"
              required
              class="mt-1 block w-full min-h-[46px] rounded-xl border border-hairline bg-surface px-3.5 text-sm text-ink focus:border-primary focus:outline-none"
            />
          </div>

          <div class="grid gap-3 sm:grid-cols-2">
            <div>
              <label for="p-slug" class="block text-sm font-semibold text-ink">Slug URL Sekolah</label>
              <input
                id="p-slug"
                v-model="portalForm.slug"
                type="text"
                required
                class="mt-1 block w-full min-h-[46px] rounded-xl border border-hairline bg-surface px-3.5 font-mono text-sm text-ink focus:border-primary focus:outline-none"
              />
            </div>
            <div>
              <label for="p-year" class="block text-sm font-semibold text-ink">Tahun Ajaran / Periode</label>
              <input
                id="p-year"
                v-model="portalForm.academic_year"
                type="text"
                required
                class="mt-1 block w-full min-h-[46px] rounded-xl border border-hairline bg-surface px-3.5 text-sm text-ink focus:border-primary focus:outline-none"
              />
            </div>
          </div>

          <div class="grid gap-3 sm:grid-cols-3">
            <div class="sm:col-span-2">
              <label for="p-date" class="block text-sm font-semibold text-ink">Waktu Rilis Pengumuman</label>
              <input
                id="p-date"
                v-model="portalForm.announcement_local"
                type="datetime-local"
                required
                class="mt-1 block w-full min-h-[46px] rounded-xl border border-hairline bg-surface px-3.5 text-sm text-ink focus:border-primary focus:outline-none"
              />
            </div>
            <div>
              <label for="p-tz" class="block text-sm font-semibold text-ink">Zona Waktu</label>
              <select
                id="p-tz"
                v-model="portalForm.timezone"
                class="mt-1 block w-full min-h-[46px] rounded-xl border border-hairline bg-surface px-3 text-sm text-ink focus:border-primary focus:outline-none"
              >
                <option value="WIB">WIB (+07:00)</option>
                <option value="WITA">WITA (+08:00)</option>
                <option value="WIT">WIT (+09:00)</option>
              </select>
            </div>
          </div>

          <!-- Flexible Check Key Config -->
          <div class="rounded-xl border border-hairline bg-canvas p-4 space-y-3">
            <p class="text-sm font-bold text-ink">Kunci Verifikasi Peserta</p>
            <div class="grid gap-3 sm:grid-cols-2">
              <div>
                <label for="p-pk-label" class="block text-xs font-semibold text-ink">Label Kunci Primer</label>
                <input
                  id="p-pk-label"
                  v-model="portalForm.primary_key_label"
                  type="text"
                  required
                  placeholder="NISN / No. Pendaftaran / ID Peserta"
                  class="mt-1 block w-full min-h-[44px] rounded-xl border border-hairline bg-surface px-3 text-sm text-ink focus:border-primary focus:outline-none"
                />
              </div>
              <div>
                <label for="p-sk-mode" class="block text-xs font-semibold text-ink">Kunci Sekunder</label>
                <select
                  id="p-sk-mode"
                  v-model="portalForm.secondary_key_mode"
                  class="mt-1 block w-full min-h-[44px] rounded-xl border border-hairline bg-surface px-3 text-sm text-ink focus:border-primary focus:outline-none"
                >
                  <option value="BIRTH_DATE">Tanggal Lahir</option>
                  <option value="ACCESS_CODE">PIN / Kode Akses</option>
                  <option value="NONE">Tanpa Kunci Kedua (Cukup Primer)</option>
                </select>
              </div>
            </div>
            <div v-if="portalForm.secondary_key_mode === 'ACCESS_CODE'">
              <label for="p-sk-label" class="block text-xs font-semibold text-ink">Label Input PIN / Kode Akses</label>
              <input
                id="p-sk-label"
                v-model="portalForm.secondary_key_label"
                type="text"
                placeholder="Contoh: PIN Ujian / Kode Akses"
                class="mt-1 block w-full min-h-[44px] rounded-xl border border-hairline bg-surface px-3 text-sm text-ink focus:border-primary focus:outline-none"
              />
            </div>
          </div>

          <div class="grid gap-3 sm:grid-cols-2">
            <div>
              <label for="p-status" class="block text-sm font-semibold text-ink">Status Publikasi</label>
              <select
                id="p-status"
                v-model="portalForm.status"
                class="mt-1 block w-full min-h-[46px] rounded-xl border border-hairline bg-surface px-3 text-sm text-ink focus:border-primary focus:outline-none"
              >
                <option value="PUBLISHED">Publik (Aktif)</option>
                <option value="DRAFT">Draft (Disembunyikan)</option>
                <option value="ARCHIVED">Arsip (Bebaskan Slot Starter)</option>
              </select>
            </div>
            <div>
              <span class="block text-sm font-semibold text-ink">Preset Tema Portal (5 Pilihan)</span>
              <div class="mt-2 flex flex-wrap gap-2.5">
                <button
                  v-for="t in Object.values(PORTAL_THEMES)"
                  :key="t.key"
                  type="button"
                  :title="t.label"
                  :aria-label="t.label"
                  :class="portalForm.theme_color === t.key ? 'ring-2 ring-offset-2 ring-primary' : ''"
                  class="h-8 w-8 rounded-full border border-white shadow-sm transition"
                  :style="{ backgroundColor: t.swatch }"
                  @click="portalForm.theme_color = t.key"
                />
              </div>
              <p class="mt-1 text-[11px] text-ink-muted">
                Dipilih: {{ PORTAL_THEMES[normalizeThemeKey(portalForm.theme_color)].label }}
              </p>
            </div>
          </div>

          <div>
            <label for="p-welcome" class="block text-sm font-semibold text-ink">Sambutan / Petunjuk di Halaman Awal</label>
            <textarea
              id="p-welcome"
              v-model="portalForm.welcome_note"
              rows="2"
              class="mt-1 block w-full rounded-xl border border-hairline bg-surface p-3 text-sm text-ink focus:border-primary focus:outline-none"
            />
          </div>

          <div>
            <label for="p-gradnote" class="block text-sm font-semibold text-ink">Pesan / Himbauan Setelah Hasil Muncul</label>
            <textarea
              id="p-gradnote"
              v-model="portalForm.graduation_note"
              rows="2"
              class="mt-1 block w-full rounded-xl border border-hairline bg-surface p-3 text-sm text-ink focus:border-primary focus:outline-none"
            />
          </div>

          <button
            type="submit"
            :disabled="savingPortal"
            class="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60 transition"
          >
            <Save class="h-4 w-4" />
            <span>{{ savingPortal ? 'Menyimpan...' : 'Simpan Pengaturan Portal' }}</span>
          </button>
        </form>

        <!-- Share & WA Broadcast Helper -->
        <div class="rounded-2xl border border-hairline bg-surface p-6 shadow-sm space-y-5 h-fit">
          <div>
            <h3 class="text-base font-bold text-ink">Bagikan ke Wali Murid</h3>
            <p class="mt-1 text-xs text-ink-muted">Salin tautan atau format pesan WhatsApp siap kirim ke grup kelas.</p>
          </div>

          <div class="rounded-xl border border-hairline bg-canvas p-3">
            <p class="text-[11px] font-semibold text-ink-muted">URL Portal Resmi:</p>
            <p class="mt-1 font-mono text-xs text-ink break-all">{{ publicUrl }}</p>
            <button
              type="button"
              class="mt-2.5 inline-flex items-center gap-1.5 rounded-lg bg-surface border border-hairline px-3 py-1.5 text-xs font-semibold text-ink hover:bg-primary-soft"
              @click="copyText(publicUrl, 'url')"
            >
              <Check v-if="copiedType === 'url'" class="h-3.5 w-3.5 text-status-positive" />
              <Copy v-else class="h-3.5 w-3.5" />
              <span>{{ copiedType === 'url' ? 'Tersalin!' : 'Salin Link' }}</span>
            </button>
          </div>

          <div class="rounded-xl border border-hairline bg-canvas p-3">
            <p class="text-[11px] font-semibold text-ink-muted">Template Broadcast WhatsApp:</p>
            <pre class="mt-1.5 whitespace-pre-wrap font-sans text-xs text-ink">{{ waBroadcastText }}</pre>
            <button
              type="button"
              class="mt-2.5 inline-flex items-center gap-1.5 rounded-lg bg-status-positive px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90"
              @click="copyText(waBroadcastText, 'wa')"
            >
              <Check v-if="copiedType === 'wa'" class="h-3.5 w-3.5" />
              <Copy v-else class="h-3.5 w-3.5" />
              <span>{{ copiedType === 'wa' ? 'Tersalin!' : 'Salin Pesan WA' }}</span>
            </button>
          </div>
        </div>
      </div>

      <!-- ==================== TAB 3: KOP SURAT & DOKUMEN ==================== -->
      <div v-show="activeTab === 'skl'" class="grid gap-6 lg:grid-cols-3">
        <form class="lg:col-span-2 rounded-2xl border border-hairline bg-surface p-6 shadow-sm space-y-4" @submit.prevent="saveSklSettings">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h2 class="text-lg font-bold text-ink">Kop Surat &amp; Format Dokumen Resmi</h2>
            <NuxtLink
              v-if="firstDocStudent"
              :to="`/doc/${firstDocStudent.verify_token}?preview=${evt.preview_token}`"
              target="_blank"
              class="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-status-positive px-3.5 py-2 text-xs font-semibold text-white hover:opacity-90"
            >
              <Eye class="h-3.5 w-3.5" />
              <span>Pratinjau Cetak A4</span>
            </NuxtLink>
          </div>

          <div class="grid gap-3 sm:grid-cols-2">
            <div>
              <label for="skl-kop1" class="block text-sm font-semibold text-ink">Kop Baris 1 (Pemda / Yayasan)</label>
              <input
                id="skl-kop1"
                v-model="sklForm.kop_header_1"
                type="text"
                placeholder="PEMERINTAH KABUPATEN SLEMAN"
                class="mt-1 block w-full min-h-[44px] rounded-xl border border-hairline bg-surface px-3.5 text-sm text-ink focus:border-primary focus:outline-none"
              />
            </div>
            <div>
              <label for="skl-kop2" class="block text-sm font-semibold text-ink">Kop Baris 2 (Dinas / Kementerian)</label>
              <input
                id="skl-kop2"
                v-model="sklForm.kop_header_2"
                type="text"
                placeholder="DINAS PENDIDIKAN"
                class="mt-1 block w-full min-h-[44px] rounded-xl border border-hairline bg-surface px-3.5 text-sm text-ink focus:border-primary focus:outline-none"
              />
            </div>
          </div>

          <div class="grid gap-3 sm:grid-cols-2">
            <div>
              <label for="skl-schname" class="block text-sm font-semibold text-ink">Nama Sekolah / Instansi</label>
              <input
                id="skl-schname"
                v-model="sklForm.schoolName"
                type="text"
                required
                class="mt-1 block w-full min-h-[44px] rounded-xl border border-hairline bg-surface px-3.5 text-sm text-ink focus:border-primary focus:outline-none"
              />
            </div>
            <div>
              <label for="skl-npsn" class="block text-sm font-semibold text-ink">NPSN</label>
              <input
                id="skl-npsn"
                v-model="sklForm.npsn"
                type="text"
                class="mt-1 block w-full min-h-[44px] rounded-xl border border-hairline bg-surface px-3.5 text-sm text-ink focus:border-primary focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label for="skl-addr" class="block text-sm font-semibold text-ink">Alamat Lengkap Kop Surat</label>
            <input
              id="skl-addr"
              v-model="sklForm.address"
              type="text"
              placeholder="Jl. Pendidikan No. 12, Kec. ..."
              class="mt-1 block w-full min-h-[44px] rounded-xl border border-hairline bg-surface px-3.5 text-sm text-ink focus:border-primary focus:outline-none"
            />
          </div>

          <div class="grid gap-3 sm:grid-cols-2">
            <div>
              <label for="skl-kepsek" class="block text-sm font-semibold text-ink">Nama Kepala Sekolah / Pimpinan</label>
              <input
                id="skl-kepsek"
                v-model="sklForm.principal_name"
                type="text"
                placeholder="Dra. Siti Aminah, M.Pd."
                class="mt-1 block w-full min-h-[44px] rounded-xl border border-hairline bg-surface px-3.5 text-sm text-ink focus:border-primary focus:outline-none"
              />
            </div>
            <div>
              <label for="skl-nip" class="block text-sm font-semibold text-ink">NIP / NIY</label>
              <input
                id="skl-nip"
                v-model="sklForm.principal_nip"
                type="text"
                placeholder="197204151998032004"
                class="mt-1 block w-full min-h-[44px] rounded-xl border border-hairline bg-surface px-3.5 text-sm text-ink focus:border-primary focus:outline-none"
              />
            </div>
          </div>

          <div class="grid gap-3 sm:grid-cols-2">
            <div>
              <label for="doc-template" class="block text-sm font-semibold text-ink">Template Dokumen</label>
              <select
                id="doc-template"
                v-model="sklForm.doc_template"
                class="mt-1 block w-full min-h-[44px] rounded-xl border border-hairline bg-surface px-3 text-sm text-ink focus:border-primary focus:outline-none"
              >
                <option value="SKL">Surat Keterangan Lulus (SKL)</option>
                <option value="SPMB">Bukti Diterima SPMB / PPDB</option>
                <option value="KELAS">Surat Penempatan Kelas</option>
                <option value="SURAT_KETERANGAN">Surat Keterangan Hasil Seleksi</option>
              </select>
            </div>
            <div>
              <label for="skl-placedate" class="block text-sm font-semibold text-ink">Tempat &amp; Tanggal Terbit</label>
              <input
                id="skl-placedate"
                v-model="sklForm.skl_issue_place_date"
                type="text"
                placeholder="Simpang Nibung, 2 Juni 2026"
                class="mt-1 block w-full min-h-[44px] rounded-xl border border-hairline bg-surface px-3.5 text-sm text-ink focus:border-primary focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label for="skl-num" class="block text-sm font-semibold text-ink">Format Nomor Surat</label>
            <input
              id="skl-num"
              v-model="sklForm.doc_number_format"
              type="text"
              placeholder="421.2/{NO_URUT}/SDN-206/VI/2026"
              class="mt-1 block w-full min-h-[44px] rounded-xl border border-hairline bg-surface px-3.5 font-mono text-sm text-ink focus:border-primary focus:outline-none"
            />
            <p class="mt-1 text-xs text-ink-muted">
              Mendukung nomor kolektif, pola dinamis <code>{NO_URUT}</code>, atau override kolom <code>Nomor Surat</code> di Excel.
              Pratinjau #1: <span class="font-mono font-semibold text-ink">{{ docNumberPreview }}</span>
            </p>
          </div>

          <div>
            <label for="skl-intro" class="block text-sm font-semibold text-ink">Paragraf Pembuka Dokumen</label>
            <textarea
              id="skl-intro"
              v-model="sklForm.skl_intro_text"
              rows="2"
              placeholder="Yang bertanda tangan di bawah ini Kepala Sekolah menerangkan bahwa..."
              class="mt-1 block w-full rounded-xl border border-hairline bg-surface p-3 text-sm text-ink focus:border-primary focus:outline-none"
            />
          </div>

          <button
            type="submit"
            :disabled="savingSkl"
            class="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60 transition"
          >
            <Save class="h-4 w-4" />
            <span>{{ savingSkl ? 'Menyimpan...' : 'Simpan Kop & Format Dokumen' }}</span>
          </button>
        </form>

        <!-- Logo & Signature Upload -->
        <div class="rounded-2xl border border-hairline bg-surface p-6 shadow-sm space-y-6 h-fit">
          <div>
            <h3 class="text-sm font-bold text-ink">Logo Instansi (Kop &amp; Portal)</h3>
            <div class="mt-3 flex items-center gap-4">
              <img
                :src="school?.logo_url || '/images/tut-wuri.png'"
                alt="Logo Instansi"
                class="h-16 w-16 rounded-xl border border-hairline object-contain p-1 bg-canvas"
              />
              <label class="cursor-pointer rounded-xl border border-hairline bg-surface px-3.5 py-2 text-xs font-semibold text-ink hover:bg-canvas">
                {{ uploadingKind === 'logo' ? 'Mengunggah...' : 'Ganti Logo' }}
                <input type="file" accept="image/png,image/jpeg,image/webp" class="sr-only" @change="(e) => handleMediaUpload(e, 'logo')" />
              </label>
            </div>
          </div>

          <div class="border-t border-hairline pt-5">
            <h3 class="text-sm font-bold text-ink">Tanda Tangan / Stempel</h3>
            <p class="mt-1 text-xs text-ink-muted">Gunakan PNG transparan agar rapi di dokumen cetak A4.</p>
            <div class="mt-3 flex items-center gap-4">
              <div class="flex h-16 w-24 items-center justify-center rounded-xl border border-hairline bg-canvas p-1">
                <img
                  v-if="school?.signature_url"
                  :src="school.signature_url"
                  alt="Tanda Tangan"
                  class="max-h-14 object-contain"
                />
                <span v-else class="text-[11px] text-ink-muted">Kosong</span>
              </div>
              <label class="cursor-pointer rounded-xl border border-hairline bg-surface px-3.5 py-2 text-xs font-semibold text-ink hover:bg-canvas">
                {{ uploadingKind === 'signature' ? 'Mengunggah...' : 'Upload TTD' }}
                <input type="file" accept="image/png,image/jpeg,image/webp" class="sr-only" @change="(e) => handleMediaUpload(e, 'signature')" />
              </label>
            </div>
          </div>
        </div>
      </div>

      <!-- ==================== TAB 4: PRO ACTIVATION ==================== -->
      <div v-show="activeTab === 'pro'" class="grid gap-6 md:grid-cols-2">
        <div class="rounded-2xl border border-hairline bg-surface p-6 shadow-sm">
          <span
            :class="isPro ? 'bg-status-positive text-white' : 'bg-canvas border border-hairline text-ink'"
            class="inline-block rounded-full px-3 py-1 text-xs font-bold"
          >
            {{ isPro ? 'PAKET PRO SEKOLAH AKTIF' : 'PAKET STARTER (GRATIS)' }}
          </span>
          <h2 class="mt-3 font-serif text-2xl font-medium text-ink">
            {{ isPro ? 'Semua Fitur Pro Terbuka Permanen' : 'Upgrade ke Pro Sekolah — Rp 299.000' }}
          </h2>
          <p class="mt-2 text-sm text-ink-muted leading-relaxed">
            {{
              isPro
                ? 'Akun sekolah ini sudah mendukung event & peserta tanpa batas (Fair Use), semua preset dokumen, badge minimal, dan kwitansi SPJ BOS.'
                : `Paket Starter gratis selamanya untuk 1 event aktif dan maksimal ${freeLimit} peserta (sudah termasuk cetak PDF A4 + QR Code). Upgrade sekali bayar permanen per akun sekolah untuk membuka seluruh batasan.`
            }}
          </p>

          <div v-if="isPro" class="mt-6">
            <NuxtLink
              to="/dashboard/receipt"
              target="_blank"
              class="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-hairline bg-canvas px-4 py-2.5 text-xs font-semibold text-ink hover:bg-primary-soft transition"
            >
              <FileCheck2 class="h-4 w-4 text-primary" />
              <span>Cetak Kwitansi SPJ BOS (Rp 299.000)</span>
            </NuxtLink>
          </div>

          <div v-if="!isPro" class="mt-6 space-y-4">
            <div class="rounded-xl border border-hairline bg-canvas p-4 text-xs text-ink space-y-1.5">
              <p class="font-bold">Cara Aktivasi Cepat:</p>
              <p>1. Klik tombol WhatsApp di bawah untuk mendapatkan QRIS / Rekening Awanbeo ({{ config.public.qrisInfo }}).</p>
              <p>2. Setelah transfer, Admin Awanbeo akan mengirimkan <strong>Kode Lisensi Pro</strong>.</p>
              <p>3. Masukkan kode di kolom sebelah untuk mengaktifkan Pro Sekolah secara instan.</p>
            </div>

            <a
              :href="waOrderLink"
              target="_blank"
              class="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-status-positive px-5 py-3 text-sm font-semibold text-white hover:opacity-90 transition"
            >
              <MessageCircle class="h-4 w-4" />
              <span>Pesan Kode Lisensi Pro via WhatsApp</span>
            </a>
          </div>
        </div>

        <div class="rounded-2xl border border-hairline bg-surface p-6 shadow-sm">
          <h3 class="flex items-center gap-2 text-base font-bold text-ink">
            <KeyRound class="h-5 w-5 text-primary" />
            <span>{{ isPro ? 'Aktivasi Kode Add-on Opsional' : 'Aktivasi Kode Lisensi' }}</span>
          </h3>
          <p class="mt-1.5 text-sm text-ink-muted">
            Masukkan kode lisensi <strong>Pro Sekolah</strong> atau <strong>Add-on (Prestige / White-Label)</strong> dari Awanbeo.
          </p>

          <form class="mt-5 space-y-4" @submit.prevent="handleRedeem">
            <div>
              <label for="license-code" class="block text-sm font-semibold text-ink">Kode Lisensi</label>
              <input
                id="license-code"
                v-model="licenseInput"
                type="text"
                required
                placeholder="KABARY-PRO-XXXX-XXXX"
                class="mt-1.5 block w-full min-h-[48px] rounded-xl border border-hairline bg-surface px-4 font-mono text-base uppercase text-ink focus:border-primary focus:outline-none"
              />
            </div>
            <button
              type="submit"
              :disabled="redeeming"
              class="w-full min-h-[48px] rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60 transition"
            >
              {{ redeeming ? 'Memverifikasi Kode...' : 'Aktifkan Kode Sekarang' }}
            </button>
          </form>
        </div>
      </div>
    </main>

    <!-- Manual Student Dialog -->
    <dialog
      ref="addDialogRef"
      closedby="any"
      aria-labelledby="add-student-title"
      class="w-full max-w-lg rounded-2xl border border-hairline bg-surface p-6 shadow-2xl"
    >
      <div class="flex items-center justify-between mb-4">
        <h1 id="add-student-title" class="font-serif text-xl font-medium text-ink">Tambah / Ubah Data Peserta</h1>
        <button
          type="button"
          aria-label="Tutup dialog"
          class="rounded-lg p-1.5 text-ink-muted hover:bg-canvas hover:text-ink"
          @click="closeAddDialog"
        >
          &times;
        </button>
      </div>

      <form class="space-y-3.5" @submit.prevent="submitManualStudent">
        <div :class="secondaryKeyMode === 'NONE' ? '' : 'grid grid-cols-2 gap-3'">
          <div>
            <label for="m-nisn" class="block text-xs font-semibold text-ink">{{ primaryKeyLabel }}</label>
            <input
              id="m-nisn"
              v-model="manualForm.nisn"
              type="text"
              required
              autofocus
              placeholder="0134567890"
              class="mt-1 block w-full min-h-[44px] rounded-xl border border-hairline bg-surface px-3 font-mono text-sm text-ink focus:border-primary focus:outline-none"
            />
          </div>
          <div v-if="secondaryKeyMode === 'BIRTH_DATE'">
            <label for="m-bdate" class="block text-xs font-semibold text-ink">Tanggal Lahir</label>
            <input
              id="m-bdate"
              v-model="manualForm.birthDate"
              type="date"
              required
              class="mt-1 block w-full min-h-[44px] rounded-xl border border-hairline bg-surface px-3 text-sm text-ink focus:border-primary focus:outline-none"
            />
          </div>
          <div v-else-if="secondaryKeyMode === 'ACCESS_CODE'">
            <label for="m-acode" class="block text-xs font-semibold text-ink">{{ secondaryKeyLabel }}</label>
            <input
              id="m-acode"
              v-model="manualForm.accessCode"
              type="text"
              required
              placeholder="482910"
              class="mt-1 block w-full min-h-[44px] rounded-xl border border-hairline bg-surface px-3 font-mono text-sm text-ink focus:border-primary focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label for="m-name" class="block text-xs font-semibold text-ink">Nama Lengkap Peserta</label>
          <input
            id="m-name"
            v-model="manualForm.name"
            type="text"
            required
            class="mt-1 block w-full min-h-[44px] rounded-xl border border-hairline bg-surface px-3 text-sm text-ink focus:border-primary focus:outline-none"
          />
        </div>

        <div class="grid grid-cols-3 gap-3">
          <div>
            <label for="m-class" class="block text-xs font-semibold text-ink">Kelas / Kelompok</label>
            <input
              id="m-class"
              v-model="manualForm.className"
              type="text"
              placeholder="VI-A"
              class="mt-1 block w-full min-h-[44px] rounded-xl border border-hairline bg-surface px-3 text-sm text-ink focus:border-primary focus:outline-none"
            />
          </div>
          <div>
            <label for="m-status" class="block text-xs font-semibold text-ink">Status</label>
            <select
              id="m-status"
              v-model="manualForm.status"
              class="mt-1 block w-full min-h-[44px] rounded-xl border border-hairline bg-surface px-3 text-sm text-ink focus:border-primary focus:outline-none"
            >
              <option value="LULUS">LULUS</option>
              <option value="DITERIMA">DITERIMA</option>
              <option value="LOLOS">LOLOS</option>
              <option value="TERDAFTAR">TERDAFTAR</option>
              <option value="DITUNDA">DITUNDA</option>
              <option value="CADANGAN">CADANGAN</option>
              <option value="TIDAK LULUS">TIDAK LULUS</option>
              <option value="BELUM DITERIMA">BELUM DITERIMA</option>
            </select>
          </div>
          <div>
            <label for="m-avg" class="block text-xs font-semibold text-ink">Rata-rata</label>
            <input
              id="m-avg"
              v-model="manualForm.averageScore"
              type="number"
              step="0.01"
              placeholder="88.5"
              class="mt-1 block w-full min-h-[44px] rounded-xl border border-hairline bg-surface px-3 text-sm text-ink focus:border-primary focus:outline-none"
            />
          </div>
        </div>

        <div class="grid grid-cols-2 gap-3">
          <div>
            <label for="m-docnum" class="block text-xs font-semibold text-ink">Nomor Surat Khusus (Opsional)</label>
            <input
              id="m-docnum"
              v-model="manualForm.docNumber"
              type="text"
              placeholder="Override format event"
              class="mt-1 block w-full min-h-[44px] rounded-xl border border-hairline bg-surface px-3 font-mono text-sm text-ink focus:border-primary focus:outline-none"
            />
          </div>
          <div>
            <label for="m-note" class="block text-xs font-semibold text-ink">Catatan Khusus (Opsional)</label>
            <input
              id="m-note"
              v-model="manualForm.customNote"
              type="text"
              placeholder="Misal: Harap menghadap wali kelas"
              class="mt-1 block w-full min-h-[44px] rounded-xl border border-hairline bg-surface px-3 text-sm text-ink focus:border-primary focus:outline-none"
            />
          </div>
        </div>

        <div class="flex justify-end gap-2 pt-2">
          <button
            type="button"
            class="min-h-[44px] rounded-xl border border-hairline px-4 py-2 text-sm font-semibold text-ink hover:bg-canvas"
            @click="closeAddDialog"
          >
            Batal
          </button>
          <button
            type="submit"
            :disabled="savingManual"
            class="min-h-[44px] rounded-xl bg-primary px-5 py-2 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
          >
            {{ savingManual ? 'Menyimpan...' : 'Simpan Peserta' }}
          </button>
        </div>
      </form>
    </dialog>

    <!-- Confirm Delete Single Student Dialog -->
    <dialog
      ref="deleteDialogRef"
      closedby="any"
      aria-labelledby="delete-student-title"
      class="w-full max-w-sm rounded-2xl border border-hairline bg-surface p-6 shadow-2xl"
    >
      <h1 id="delete-student-title" class="font-serif text-lg font-medium text-ink">Hapus Data Peserta?</h1>
      <p class="mt-2 text-sm text-ink-muted">
        Anda akan menghapus data <strong>{{ deleteTarget?.name }}</strong> dari portal ini. Tindakan ini tidak dapat dibatalkan.
      </p>
      <div class="mt-5 flex justify-end gap-2">
        <button
          type="button"
          class="min-h-[42px] rounded-xl border border-hairline px-4 py-2 text-xs font-semibold text-ink hover:bg-canvas"
          @click="closeDeleteDialog"
        >
          Batal
        </button>
        <button
          type="button"
          :disabled="deletingSingle"
          class="min-h-[42px] rounded-xl bg-status-negative px-4 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-60"
          @click="confirmDeleteStudent"
        >
          {{ deletingSingle ? 'Menghapus...' : 'Ya, Hapus' }}
        </button>
      </div>
    </dialog>

    <!-- Purge All Students Dialog (UU PDP) -->
    <dialog
      ref="purgeDialogRef"
      closedby="any"
      aria-labelledby="purge-students-title"
      class="w-full max-w-md rounded-2xl border border-hairline bg-surface p-6 shadow-2xl"
    >
      <div class="flex items-start gap-3">
        <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-status-negative-bg text-status-negative">
          <AlertTriangle class="h-5 w-5" />
        </div>
        <div>
          <h1 id="purge-students-title" class="font-serif text-lg font-medium text-ink">
            Bersihkan Seluruh Data Peserta
          </h1>
          <p class="mt-1 text-xs text-ink-muted leading-relaxed">
            Sesuai prinsip minimalisasi data (UU PDP), seluruh data peserta pada event ini akan dihapus permanen.
            Ketik slug portal <code class="font-mono font-bold text-ink">{{ evt?.slug }}</code> untuk konfirmasi.
          </p>
        </div>
      </div>

      <div
        v-if="purgeError"
        role="alert"
        class="mt-3 rounded-xl border border-status-negative-border bg-status-negative-bg px-3.5 py-2.5 text-xs text-status-negative"
      >
        {{ purgeError }}
      </div>

      <form class="mt-4 space-y-4" @submit.prevent="confirmPurgeStudents">
        <div>
          <label for="purge-slug-confirm" class="block text-xs font-semibold text-ink">Konfirmasi Slug Portal</label>
          <input
            id="purge-slug-confirm"
            v-model="purgeConfirmSlug"
            type="text"
            required
            :placeholder="evt?.slug"
            class="mt-1 block w-full min-h-[44px] rounded-xl border border-hairline bg-surface px-3.5 font-mono text-sm text-ink focus:border-primary focus:outline-none"
            @input="purgeError = ''"
          />
        </div>
        <div class="flex justify-end gap-2">
          <button
            type="button"
            class="min-h-[42px] rounded-xl border border-hairline px-4 py-2 text-xs font-semibold text-ink hover:bg-canvas"
            @click="closePurgeDialog"
          >
            Batal
          </button>
          <button
            type="submit"
            :disabled="purging"
            class="min-h-[42px] rounded-xl bg-status-negative px-4 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-60"
          >
            {{ purging ? 'Menghapus...' : 'Hapus Permanen Semua Peserta' }}
          </button>
        </div>
      </form>
    </dialog>
  </div>
</template>
