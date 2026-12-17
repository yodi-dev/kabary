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
  Save
} from 'lucide-vue-next'
import { PORTAL_THEMES } from '~/utils/themes'
import { parseSpreadsheetRows, type NormalizedStudentRow } from '~/utils/studentImport'
import {
  utcIsoToLocalDateTimeInput,
  formatIndonesianAnnouncementTime,
  type IndonesiaTimezone
} from '~/utils/timezone'

const route = useRoute()
const eventId = computed(() => String(route.params.id || ''))
const config = useRuntimeConfig()
const freeLimit = Number(config.public.freeStudentLimit || 40)

const { data, error: loadError, refresh } = await useFetch(() => `/api/dashboard/events/${eventId.value}`)
if (loadError.value?.statusCode === 401) {
  await navigateTo('/login')
}

const school = computed(() => data.value?.school as any)
const evt = computed(() => data.value?.event as any)
const students = computed(() => (data.value?.students || []) as any[])

const activeTab = ref<'students' | 'portal' | 'skl' | 'pro'>('students')
const toastMsg = ref('')
const toastType = ref<'success' | 'error'>('success')

function notify(msg: string, type: 'success' | 'error' = 'success') {
  toastMsg.value = msg
  toastType.value = type
  setTimeout(() => {
    if (toastMsg.value === msg) toastMsg.value = ''
  }, 4000)
}

// ---------- TAB 1: STUDENTS & EXCEL ----------
const searchQuery = ref('')
const filterStatus = ref<'ALL' | 'CHECKED' | 'UNCHECKED' | 'LULUS' | 'TIDAK LULUS' | 'DITUNDA'>('ALL')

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
    if (filterStatus.value === 'LULUS' || filterStatus.value === 'TIDAK LULUS' || filterStatus.value === 'DITUNDA') {
      return s.status === filterStatus.value
    }
    return true
  })
})

const checkedCount = computed(() => students.value.filter((s) => Number(s.checked_count || 0) > 0).length)

// Excel Template Download
function downloadExcelTemplate() {
  const sampleRows = [
    {
      NISN: "'0134567890",
      'Nama Lengkap': 'Bima Arya Pratama',
      'Tanggal Lahir': '2014-05-12',
      'Tempat Lahir': 'Sleman',
      Kelas: 'VI-A',
      'No Peserta': '01-001-001',
      Status: 'LULUS',
      'Nilai: Pendidikan Agama': 90,
      'Nilai: Bahasa Indonesia': 89,
      'Nilai: Matematika': 87,
      'Nilai: IPAS': 91,
      Catatan: ''
    },
    {
      NISN: "'0131122334",
      'Nama Lengkap': 'Rafi Ahmad Fauzan',
      'Tanggal Lahir': '2014-02-14',
      'Tempat Lahir': 'Bantul',
      Kelas: 'VI-B',
      'No Peserta': '01-002-014',
      Status: 'DITUNDA',
      'Nilai: Pendidikan Agama': '',
      'Nilai: Bahasa Indonesia': '',
      'Nilai: Matematika': '',
      'Nilai: IPAS': '',
      Catatan: 'Harap menghadap Wali Kelas VI-B'
    }
  ]

  const ws = XLSX.utils.json_to_sheet(sampleRows)
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Data Siswa')
  XLSX.writeFile(wb, `Template-Kabary-${evt.value?.slug || 'sekolah'}.xlsx`)
}

// Export student check recap for Wali Kelas
function exportRecapExcel() {
  const rows = students.value.map((s) => ({
    NISN: s.nisn,
    'Nama Lengkap': s.name,
    Kelas: s.class_name || '',
    'Tanggal Lahir': s.birth_date,
    Status: s.status,
    'Rata-rata': s.average_score ?? '',
    'Sudah Cek': Number(s.checked_count || 0) > 0 ? 'SUDAH' : 'BELUM',
    'Jumlah Buka': s.checked_count || 0,
    'Pertama Dibuka': s.first_checked_at || '-'
  }))
  const ws = XLSX.utils.json_to_sheet(rows)
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Rekap Pembukaan')
  XLSX.writeFile(wb, `Rekap-Kabary-${evt.value?.slug || 'sekolah'}.xlsx`)
}

// Import Excel Upload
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

  const buffer = await file.arrayBuffer()
  const wb = XLSX.read(buffer, { type: 'array' })
  const firstSheet = wb.SheetNames[0]
  const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets[firstSheet], {
    defval: ''
  })
  parsedPreview.value = parseSpreadsheetRows(rawRows)
  input.value = ''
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
    notify(`Berhasil menyimpan data: ${res.inserted} siswa baru, ${res.updated} diperbarui.`)
    parsedPreview.value = null
    await refresh()
  } catch (err: any) {
    notify(err?.data?.statusMessage || 'Gagal mengimpor data siswa.', 'error')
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
  birthPlace: '',
  className: '',
  examNumber: '',
  status: 'LULUS',
  averageScore: '',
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
      birthPlace: '',
      className: '',
      examNumber: '',
      status: 'LULUS',
      averageScore: '',
      customNote: ''
    })
    notify('Data siswa berhasil disimpan.')
    await refresh()
  } catch (err: any) {
    notify(err?.data?.statusMessage || 'Gagal menyimpan siswa.', 'error')
    if (err?.statusCode === 402) {
      closeAddDialog()
      activeTab.value = 'pro'
    }
  } finally {
    savingManual.value = false
  }
}

async function deleteStudent(studentId: string, name: string) {
  if (!confirm(`Hapus data siswa "${name}"?`)) return
  try {
    await $fetch(`/api/dashboard/events/${eventId.value}/students/${studentId}`, {
      method: 'DELETE'
    })
    notify(`Siswa ${name} dihapus.`)
    await refresh()
  } catch (err: any) {
    notify(err?.data?.statusMessage || 'Gagal menghapus siswa.', 'error')
  }
}

// ---------- TAB 2: PORTAL & SCHEDULE ----------
const portalForm = reactive({
  title: '',
  slug: '',
  event_type: 'KELULUSAN',
  academic_year: '2025/2026',
  announcement_local: '',
  timezone: 'WIB' as IndonesiaTimezone,
  theme_color: 'navy',
  status: 'PUBLISHED',
  welcome_note: '',
  graduation_note: ''
})

// ---------- TAB 3: KOP SURAT & SKL ----------
const sklForm = reactive({
  schoolName: '',
  npsn: '',
  kabupaten: '',
  address: '',
  kop_header_1: '',
  kop_header_2: '',
  principal_name: '',
  principal_nip: '',
  skl_number_format: '',
  skl_issue_place_date: '',
  skl_intro_text: ''
})

watch(
  [evt, school],
  ([e, s]) => {
    if (e) {
      portalForm.title = e.title || ''
      portalForm.slug = e.slug || ''
      portalForm.event_type = e.event_type || 'KELULUSAN'
      portalForm.academic_year = e.academic_year || '2025/2026'
      portalForm.timezone = (e.timezone || 'WIB') as IndonesiaTimezone
      portalForm.announcement_local = utcIsoToLocalDateTimeInput(e.announcement_at, portalForm.timezone)
      portalForm.theme_color = e.theme_color || 'navy'
      portalForm.status = e.status || 'PUBLISHED'
      portalForm.welcome_note = e.welcome_note || ''
      portalForm.graduation_note = e.graduation_note || ''

      sklForm.skl_number_format = e.skl_number_format || ''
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

const savingPortal = ref(false)
async function savePortalSettings() {
  savingPortal.value = true
  try {
    await $fetch(`/api/dashboard/events/${eventId.value}`, {
      method: 'PUT',
      body: { ...portalForm }
    })
    notify('Pengaturan portal & jadwal berhasil disimpan.')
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
        skl_number_format: sklForm.skl_number_format,
        skl_issue_place_date: sklForm.skl_issue_place_date,
        skl_intro_text: sklForm.skl_intro_text
      }
    })
    notify('Kop surat & pengaturan SKL berhasil disimpan.')
    await refresh()
  } catch (err: any) {
    notify(err?.data?.statusMessage || 'Gagal menyimpan kop surat SKL.', 'error')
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
  return `Yth. Bapak/Ibu Orang Tua/Wali Murid ${school.value.name},\n\n${evt.value.title} Tahun Ajaran ${evt.value.academic_year} dapat diakses secara online mulai:\n📅 ${schedule}\n\nSilakan buka tautan resmi berikut:\n🔗 ${publicUrl.value}\n\nSiapkan NISN dan Tanggal Lahir siswa. Terima kasih.`
})

// ---------- TAB 4: PRO UPGRADE ----------
const licenseInput = ref('')
const redeeming = ref(false)

async function handleRedeem() {
  if (!licenseInput.value.trim()) return
  redeeming.value = true
  try {
    await $fetch(`/api/dashboard/events/${eventId.value}/redeem`, {
      method: 'POST',
      body: { code: licenseInput.value }
    })
    licenseInput.value = ''
    notify('Selamat! Paket Pro Sekolah aktif untuk pengumuman ini.')
    await refresh()
  } catch (err: any) {
    notify(err?.data?.statusMessage || 'Kode lisensi tidak valid.', 'error')
  } finally {
    redeeming.value = false
  }
}

const waOrderLink = computed(() => {
  const wa = String(config.public.adminWa || '6281234567890').replace(/\D/g, '')
  const msg = `Halo Admin Awanbeo, saya ingin mengaktifkan Paket Pro Kabary (Rp 149.000) untuk:\n- Sekolah: ${school.value?.name || ''}\n- Event: ${evt.value?.title || ''}\n- Slug: ${evt.value?.slug || ''}\n\nMohon info QRIS / pembayarannya.`
  return `https://wa.me/${wa}?text=${encodeURIComponent(msg)}`
})

const firstGraduatedStudent = computed(() => students.value.find((s) => s.status === 'LULUS'))
</script>

<template>
  <div class="min-h-screen bg-canvas text-navy-900">
    <!-- Header -->
    <header class="border-b border-hairline bg-white">
      <div class="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
        <div class="flex items-center gap-3">
          <NuxtLink
            to="/dashboard"
            class="inline-flex items-center gap-1.5 rounded-xl border border-hairline px-3 py-2 text-xs font-semibold text-navy-700 hover:bg-navy-50"
          >
            <ArrowLeft class="h-3.5 w-3.5" />
            <span>Dashboard</span>
          </NuxtLink>
          <div>
            <div class="flex items-center gap-2">
              <h1 class="text-sm font-bold text-navy-950 sm:text-base">{{ evt?.title || 'Memuat...' }}</h1>
              <span
                v-if="evt"
                :class="evt.plan === 'PRO' ? 'bg-navy-900 text-white' : 'bg-navy-100 text-navy-800'"
                class="rounded-full px-2 py-0.5 text-[10px] font-bold"
              >
                {{ evt.plan === 'PRO' ? 'PRO' : 'STARTER' }}
              </span>
            </div>
            <p class="text-xs text-navy-500">{{ school?.name }} · /s/{{ evt?.slug }}</p>
          </div>
        </div>

        <div v-if="evt" class="flex items-center gap-2">
          <NuxtLink
            :to="`/s/${evt.slug}?preview=${evt.preview_token}`"
            target="_blank"
            class="inline-flex items-center gap-1.5 rounded-xl border border-navy-200 bg-navy-50 px-3.5 py-2 text-xs font-semibold text-navy-900 hover:bg-navy-100"
          >
            <Eye class="h-3.5 w-3.5" />
            <span>Pratinjau Portal</span>
          </NuxtLink>
          <NuxtLink
            :to="`/s/${evt.slug}`"
            target="_blank"
            class="inline-flex items-center gap-1.5 rounded-xl bg-navy-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-navy-800"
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
          :class="activeTab === 'students' ? 'border-navy-900 text-navy-950 font-bold' : 'border-transparent text-navy-500 hover:text-navy-800'"
          class="border-b-2 px-4 py-3 text-sm whitespace-nowrap transition"
          @click="activeTab = 'students'"
        >
          1. Data Siswa ({{ students.length }}{{ evt?.plan !== 'PRO' ? `/${freeLimit}` : '' }})
        </button>
        <button
          type="button"
          :class="activeTab === 'portal' ? 'border-navy-900 text-navy-950 font-bold' : 'border-transparent text-navy-500 hover:text-navy-800'"
          class="border-b-2 px-4 py-3 text-sm whitespace-nowrap transition"
          @click="activeTab = 'portal'"
        >
          2. Jadwal &amp; Tampilan
        </button>
        <button
          type="button"
          :class="activeTab === 'skl' ? 'border-navy-900 text-navy-950 font-bold' : 'border-transparent text-navy-500 hover:text-navy-800'"
          class="border-b-2 px-4 py-3 text-sm whitespace-nowrap transition"
          @click="activeTab = 'skl'"
        >
          3. Kop Surat &amp; SKL
        </button>
        <button
          type="button"
          :class="activeTab === 'pro' ? 'border-navy-900 text-navy-950 font-bold' : 'border-transparent text-navy-500 hover:text-navy-800'"
          class="border-b-2 px-4 py-3 text-sm whitespace-nowrap transition flex items-center gap-1.5"
          @click="activeTab = 'pro'"
        >
          <Sparkles class="h-3.5 w-3.5" />
          <span>4. Paket &amp; Aktivasi Pro</span>
        </button>
      </div>
    </header>

    <!-- Toast -->
    <div v-if="toastMsg" class="mx-auto mt-4 max-w-6xl px-4 sm:px-6">
      <div
        role="status"
        :class="toastType === 'error' ? 'border-red-200 bg-red-50 text-red-800' : 'border-emerald-200 bg-emerald-50 text-emerald-900'"
        class="rounded-xl border px-4 py-3 text-sm font-medium"
      >
        {{ toastMsg }}
      </div>
    </div>

    <main v-if="evt" class="mx-auto max-w-6xl px-4 py-7 sm:px-6">
      <!-- ==================== TAB 1: STUDENTS ==================== -->
      <div v-show="activeTab === 'students'" class="space-y-6">
        <!-- Import Action Box -->
        <div class="rounded-2xl border border-hairline bg-white p-6 shadow-sm">
          <div class="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 class="text-lg font-bold text-navy-950">Import Data Siswa dari Excel</h2>
              <p class="mt-1 text-xs text-navy-600">
                Gunakan template Excel Kabary agar NISN (termasuk awalan 0), Tanggal Lahir, dan nilai mata pelajaran terbaca rapi.
              </p>
            </div>
            <div class="flex flex-wrap gap-2.5">
              <button
                type="button"
                class="inline-flex items-center gap-1.5 rounded-xl border border-hairline bg-canvas px-4 py-2.5 text-xs font-semibold text-navy-800 hover:bg-navy-50"
                @click="downloadExcelTemplate"
              >
                <Download class="h-4 w-4" />
                <span>Unduh Template Excel</span>
              </button>

              <label class="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-navy-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-navy-800">
                <Upload class="h-4 w-4" />
                <span>Upload File Excel (.xlsx / .csv)</span>
                <input type="file" accept=".xlsx,.xls,.csv" class="sr-only" @change="handleFileSelect" />
              </label>

              <button
                type="button"
                class="inline-flex items-center gap-1.5 rounded-xl border border-navy-200 bg-white px-4 py-2.5 text-xs font-semibold text-navy-900 hover:bg-navy-50"
                @click="openAddDialog"
              >
                <Plus class="h-4 w-4" />
                <span>Tambah Manual</span>
              </button>
            </div>
          </div>

          <!-- Excel Parse Preview -->
          <div v-if="parsedPreview" class="mt-5 rounded-2xl border border-navy-200 bg-navy-50/50 p-4 space-y-3">
            <div class="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p class="text-sm font-bold text-navy-950">
                  Pratinjau Import: {{ parsedPreview.validStudents.length }} siswa siap disimpan
                </p>
                <p v-if="parsedPreview.detectedSubjects.length" class="text-xs text-navy-600">
                  Kolom nilai terdeteksi: {{ parsedPreview.detectedSubjects.join(', ') }}
                </p>
              </div>
              <div class="flex items-center gap-3">
                <select
                  v-model="importMode"
                  aria-label="Mode import"
                  class="rounded-xl border border-navy-200 bg-white px-3 py-2 text-xs font-semibold"
                >
                  <option value="upsert">Tambah &amp; Perbarui (Aman)</option>
                  <option value="replace">Ganti Semua Data Lama</option>
                </select>
                <button
                  type="button"
                  :disabled="importing || parsedPreview.validStudents.length === 0"
                  class="rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                  @click="commitImport"
                >
                  {{ importing ? 'Menyimpan...' : 'Simpan ke Server' }}
                </button>
                <button
                  type="button"
                  class="text-xs font-semibold text-navy-600 hover:text-navy-900"
                  @click="parsedPreview = null"
                >
                  Batal
                </button>
              </div>
            </div>

            <div v-if="parsedPreview.errors.length" class="rounded-xl bg-red-50 p-3 text-xs text-red-700 space-y-1">
              <p class="font-bold">{{ parsedPreview.errors.length }} baris bermasalah (dilewati):</p>
              <p v-for="err in parsedPreview.errors.slice(0, 5)" :key="err.row">
                • Baris {{ err.row }}: {{ err.message }}
              </p>
            </div>
          </div>
        </div>

        <!-- Student Table & Filters -->
        <div class="rounded-2xl border border-hairline bg-white p-6 shadow-sm">
          <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-4">
            <div class="flex flex-wrap items-center gap-3">
              <h2 id="student-table-heading" class="text-base font-bold text-navy-950">
                Daftar Siswa ({{ students.length }})
              </h2>
              <span class="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                Sudah Cek: {{ checkedCount }} / {{ students.length }}
              </span>
            </div>

            <button
              v-if="students.length > 0"
              type="button"
              class="inline-flex items-center gap-1.5 rounded-xl border border-hairline px-3.5 py-2 text-xs font-semibold text-navy-700 hover:bg-navy-50"
              @click="exportRecapExcel"
            >
              <Download class="h-3.5 w-3.5" />
              <span>Ekspor Rekap Wali Kelas (.xlsx)</span>
            </button>
          </div>

          <search class="mb-4 flex flex-col gap-2.5 sm:flex-row">
            <input
              v-model="searchQuery"
              type="search"
              aria-label="Cari nama, NISN, atau kelas"
              placeholder="Cari nama, NISN, atau kelas..."
              class="flex-1 min-h-[44px] rounded-xl border border-navy-200 px-3.5 text-sm"
            />
            <select
              v-model="filterStatus"
              aria-label="Filter status siswa"
              class="min-h-[44px] rounded-xl border border-navy-200 bg-white px-3.5 text-sm"
            >
              <option value="ALL">Semua Siswa</option>
              <option value="CHECKED">Sudah Membuka</option>
              <option value="UNCHECKED">Belum Membuka</option>
              <option value="LULUS">Status: LULUS</option>
              <option value="TIDAK LULUS">Status: TIDAK LULUS</option>
              <option value="DITUNDA">Status: DITUNDA</option>
            </select>
          </search>

          <div v-if="filteredStudents.length === 0" class="rounded-xl border border-dashed border-hairline py-10 text-center text-sm text-navy-500">
            Belum ada data siswa yang sesuai. Silakan unduh template Excel atau tambah siswa secara manual.
          </div>

          <div v-else tabindex="0" role="region" aria-labelledby="student-table-heading" class="overflow-x-auto">
            <table class="w-full text-left text-xs">
              <thead class="border-b border-hairline text-navy-500">
                <tr>
                  <th class="py-2.5 pr-3">NISN</th>
                  <th class="py-2.5 pr-3">Nama Siswa</th>
                  <th class="py-2.5 pr-3">Kelas</th>
                  <th class="py-2.5 pr-3">Tgl Lahir</th>
                  <th class="py-2.5 pr-3">Status</th>
                  <th class="py-2.5 pr-3">Cek Portal</th>
                  <th class="py-2.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-hairline">
                <tr v-for="stu in filteredStudents" :key="stu.id" class="hover:bg-canvas/50">
                  <td class="py-3 pr-3 font-mono font-semibold text-navy-900">{{ stu.nisn }}</td>
                  <td class="py-3 pr-3 font-bold text-navy-950">{{ stu.name }}</td>
                  <td class="py-3 pr-3 text-navy-700">{{ stu.class_name || '-' }}</td>
                  <td class="py-3 pr-3 font-mono text-navy-600">{{ stu.birth_date }}</td>
                  <td class="py-3 pr-3">
                    <span
                      :class="
                        stu.status === 'LULUS'
                          ? 'bg-emerald-50 text-emerald-700'
                          : stu.status === 'DITUNDA'
                            ? 'bg-amber-50 text-amber-800'
                            : 'bg-red-50 text-red-700'
                      "
                      class="rounded-full px-2.5 py-0.5 font-bold"
                    >
                      {{ stu.status }}
                    </span>
                  </td>
                  <td class="py-3 pr-3">
                    <span v-if="stu.checked_count > 0" class="font-semibold text-emerald-700">
                      {{ stu.checked_count }}x dibuka
                    </span>
                    <span v-else class="text-navy-400">Belum</span>
                  </td>
                  <td class="py-3 text-right space-x-2 whitespace-nowrap">
                    <NuxtLink
                      v-if="evt.plan === 'PRO' && stu.status === 'LULUS'"
                      :to="`/skl/${stu.verify_token}?preview=${evt.preview_token}`"
                      target="_blank"
                      class="inline-flex items-center gap-1 rounded-lg border border-navy-200 px-2 py-1 font-semibold text-navy-800 hover:bg-navy-50"
                    >
                      <FileCheck2 class="h-3.5 w-3.5" />
                      SKL
                    </NuxtLink>
                    <button
                      type="button"
                      class="inline-flex items-center rounded-lg p-1.5 text-red-600 hover:bg-red-50"
                      :aria-label="`Hapus ${stu.name}`"
                      @click="deleteStudent(stu.id, stu.name)"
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

      <!-- ==================== TAB 2: PORTAL & SCHEDULE ==================== -->
      <div v-show="activeTab === 'portal'" class="grid gap-6 lg:grid-cols-3">
        <form class="lg:col-span-2 rounded-2xl border border-hairline bg-white p-6 shadow-sm space-y-4" @submit.prevent="savePortalSettings">
          <h2 class="text-lg font-bold text-navy-950">Pengaturan Portal &amp; Countdown Server</h2>

          <div>
            <label for="p-title" class="block text-sm font-semibold text-navy-800">Judul Pengumuman</label>
            <input
              id="p-title"
              v-model="portalForm.title"
              type="text"
              required
              class="mt-1 block w-full min-h-[46px] rounded-xl border border-navy-200 px-3.5 text-sm"
            />
          </div>

          <div class="grid gap-3 sm:grid-cols-2">
            <div>
              <label for="p-slug" class="block text-sm font-semibold text-navy-800">Slug URL Sekolah</label>
              <input
                id="p-slug"
                v-model="portalForm.slug"
                type="text"
                required
                class="mt-1 block w-full min-h-[46px] rounded-xl border border-navy-200 px-3.5 font-mono text-sm"
              />
            </div>
            <div>
              <label for="p-year" class="block text-sm font-semibold text-navy-800">Tahun Ajaran</label>
              <input
                id="p-year"
                v-model="portalForm.academic_year"
                type="text"
                required
                class="mt-1 block w-full min-h-[46px] rounded-xl border border-navy-200 px-3.5 text-sm"
              />
            </div>
          </div>

          <div class="grid gap-3 sm:grid-cols-3">
            <div class="sm:col-span-2">
              <label for="p-date" class="block text-sm font-semibold text-navy-800">Waktu Rilis Pengumuman</label>
              <input
                id="p-date"
                v-model="portalForm.announcement_local"
                type="datetime-local"
                required
                class="mt-1 block w-full min-h-[46px] rounded-xl border border-navy-200 px-3.5 text-sm"
              />
            </div>
            <div>
              <label for="p-tz" class="block text-sm font-semibold text-navy-800">Zona Waktu</label>
              <select
                id="p-tz"
                v-model="portalForm.timezone"
                class="mt-1 block w-full min-h-[46px] rounded-xl border border-navy-200 bg-white px-3 text-sm"
              >
                <option value="WIB">WIB (+07:00)</option>
                <option value="WITA">WITA (+08:00)</option>
                <option value="WIT">WIT (+09:00)</option>
              </select>
            </div>
          </div>

          <div class="grid gap-3 sm:grid-cols-2">
            <div>
              <label for="p-status" class="block text-sm font-semibold text-navy-800">Status Publikasi</label>
              <select
                id="p-status"
                v-model="portalForm.status"
                class="mt-1 block w-full min-h-[46px] rounded-xl border border-navy-200 bg-white px-3 text-sm"
              >
                <option value="PUBLISHED">Publik (Aktif)</option>
                <option value="DRAFT">Draft (Disembunyikan)</option>
              </select>
            </div>
            <div>
              <span class="block text-sm font-semibold text-navy-800">Tema Warna Portal</span>
              <div class="mt-2 flex flex-wrap gap-2">
                <button
                  v-for="t in Object.values(PORTAL_THEMES)"
                  :key="t.key"
                  type="button"
                  :aria-label="t.label"
                  :class="portalForm.theme_color === t.key ? 'ring-2 ring-offset-2 ring-navy-900' : ''"
                  class="h-8 w-8 rounded-full border border-white shadow-sm"
                  :style="{ backgroundColor: t.swatch }"
                  @click="portalForm.theme_color = t.key"
                />
              </div>
            </div>
          </div>

          <div>
            <label for="p-welcome" class="block text-sm font-semibold text-navy-800">Sambutan / Petunjuk di Halaman Awal</label>
            <textarea
              id="p-welcome"
              v-model="portalForm.welcome_note"
              rows="2"
              class="mt-1 block w-full rounded-xl border border-navy-200 p-3 text-sm"
            />
          </div>

          <div>
            <label for="p-gradnote" class="block text-sm font-semibold text-navy-800">Pesan / Himbauan Setelah Hasil Muncul</label>
            <textarea
              id="p-gradnote"
              v-model="portalForm.graduation_note"
              rows="2"
              class="mt-1 block w-full rounded-xl border border-navy-200 p-3 text-sm"
            />
          </div>

          <button
            type="submit"
            :disabled="savingPortal"
            class="inline-flex items-center gap-2 rounded-xl bg-navy-900 px-5 py-3 text-sm font-semibold text-white hover:bg-navy-800 disabled:opacity-60"
          >
            <Save class="h-4 w-4" />
            <span>{{ savingPortal ? 'Menyimpan...' : 'Simpan Pengaturan Portal' }}</span>
          </button>
        </form>

        <!-- Share & WA Broadcast Helper -->
        <div class="rounded-2xl border border-hairline bg-white p-6 shadow-sm space-y-5 h-fit">
          <div>
            <h3 class="text-base font-bold text-navy-950">Bagikan ke Wali Murid</h3>
            <p class="mt-1 text-xs text-navy-600">Salin tautan atau format pesan WhatsApp siap kirim ke grup kelas.</p>
          </div>

          <div class="rounded-xl bg-canvas p-3">
            <p class="text-[11px] font-semibold text-navy-500">URL Portal Resmi:</p>
            <p class="mt-1 font-mono text-xs text-navy-900 break-all">{{ publicUrl }}</p>
            <button
              type="button"
              class="mt-2.5 inline-flex items-center gap-1.5 rounded-lg bg-white border border-hairline px-3 py-1.5 text-xs font-semibold text-navy-800"
              @click="copyText(publicUrl, 'url')"
            >
              <Check v-if="copiedType === 'url'" class="h-3.5 w-3.5 text-emerald-600" />
              <Copy v-else class="h-3.5 w-3.5" />
              <span>{{ copiedType === 'url' ? 'Tersalin!' : 'Salin Link' }}</span>
            </button>
          </div>

          <div class="rounded-xl bg-canvas p-3">
            <p class="text-[11px] font-semibold text-navy-500">Template Broadcast WhatsApp:</p>
            <pre class="mt-1.5 whitespace-pre-wrap font-sans text-xs text-navy-800">{{ waBroadcastText }}</pre>
            <button
              type="button"
              class="mt-2.5 inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
              @click="copyText(waBroadcastText, 'wa')"
            >
              <Check v-if="copiedType === 'wa'" class="h-3.5 w-3.5" />
              <Copy v-else class="h-3.5 w-3.5" />
              <span>{{ copiedType === 'wa' ? 'Tersalin!' : 'Salin Pesan WA' }}</span>
            </button>
          </div>
        </div>
      </div>

      <!-- ==================== TAB 3: KOP SURAT & SKL ==================== -->
      <div v-show="activeTab === 'skl'" class="grid gap-6 lg:grid-cols-3">
        <form class="lg:col-span-2 rounded-2xl border border-hairline bg-white p-6 shadow-sm space-y-4" @submit.prevent="saveSklSettings">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h2 class="text-lg font-bold text-navy-950">Kop Surat &amp; Format SKL Digital</h2>
            <NuxtLink
              v-if="evt.plan === 'PRO' && firstGraduatedStudent"
              :to="`/skl/${firstGraduatedStudent.verify_token}?preview=${evt.preview_token}`"
              target="_blank"
              class="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
            >
              <Eye class="h-3.5 w-3.5" />
              <span>Pratinjau Cetak SKL</span>
            </NuxtLink>
          </div>

          <div class="grid gap-3 sm:grid-cols-2">
            <div>
              <label for="skl-kop1" class="block text-sm font-semibold text-navy-800">Kop Baris 1 (Pemda / Yayasan)</label>
              <input
                id="skl-kop1"
                v-model="sklForm.kop_header_1"
                type="text"
                placeholder="PEMERINTAH KABUPATEN SLEMAN"
                class="mt-1 block w-full min-h-[44px] rounded-xl border border-navy-200 px-3.5 text-sm"
              />
            </div>
            <div>
              <label for="skl-kop2" class="block text-sm font-semibold text-navy-800">Kop Baris 2 (Dinas)</label>
              <input
                id="skl-kop2"
                v-model="sklForm.kop_header_2"
                type="text"
                placeholder="DINAS PENDIDIKAN"
                class="mt-1 block w-full min-h-[44px] rounded-xl border border-navy-200 px-3.5 text-sm"
              />
            </div>
          </div>

          <div class="grid gap-3 sm:grid-cols-2">
            <div>
              <label for="skl-schname" class="block text-sm font-semibold text-navy-800">Nama Sekolah</label>
              <input
                id="skl-schname"
                v-model="sklForm.schoolName"
                type="text"
                required
                class="mt-1 block w-full min-h-[44px] rounded-xl border border-navy-200 px-3.5 text-sm"
              />
            </div>
            <div>
              <label for="skl-npsn" class="block text-sm font-semibold text-navy-800">NPSN</label>
              <input
                id="skl-npsn"
                v-model="sklForm.npsn"
                type="text"
                class="mt-1 block w-full min-h-[44px] rounded-xl border border-navy-200 px-3.5 text-sm"
              />
            </div>
          </div>

          <div>
            <label for="skl-addr" class="block text-sm font-semibold text-navy-800">Alamat Lengkap Kop Surat</label>
            <input
              id="skl-addr"
              v-model="sklForm.address"
              type="text"
              placeholder="Jl. Pendidikan No. 12, Kec. ..."
              class="mt-1 block w-full min-h-[44px] rounded-xl border border-navy-200 px-3.5 text-sm"
            />
          </div>

          <div class="grid gap-3 sm:grid-cols-2">
            <div>
              <label for="skl-kepsek" class="block text-sm font-semibold text-navy-800">Nama Kepala Sekolah</label>
              <input
                id="skl-kepsek"
                v-model="sklForm.principal_name"
                type="text"
                placeholder="Dra. Siti Aminah, M.Pd."
                class="mt-1 block w-full min-h-[44px] rounded-xl border border-navy-200 px-3.5 text-sm"
              />
            </div>
            <div>
              <label for="skl-nip" class="block text-sm font-semibold text-navy-800">NIP Kepala Sekolah</label>
              <input
                id="skl-nip"
                v-model="sklForm.principal_nip"
                type="text"
                placeholder="197204151998032004"
                class="mt-1 block w-full min-h-[44px] rounded-xl border border-navy-200 px-3.5 text-sm"
              />
            </div>
          </div>

          <div class="grid gap-3 sm:grid-cols-2">
            <div>
              <label for="skl-num" class="block text-sm font-semibold text-navy-800">Nomor Surat SKL</label>
              <input
                id="skl-num"
                v-model="sklForm.skl_number_format"
                type="text"
                placeholder="421.2/108/SDN-206/VI/2026"
                class="mt-1 block w-full min-h-[44px] rounded-xl border border-navy-200 px-3.5 text-sm"
              />
            </div>
            <div>
              <label for="skl-placedate" class="block text-sm font-semibold text-navy-800">Tempat &amp; Tanggal Terbit</label>
              <input
                id="skl-placedate"
                v-model="sklForm.skl_issue_place_date"
                type="text"
                placeholder="Simpang Nibung, 2 Juni 2026"
                class="mt-1 block w-full min-h-[44px] rounded-xl border border-navy-200 px-3.5 text-sm"
              />
            </div>
          </div>

          <div>
            <label for="skl-intro" class="block text-sm font-semibold text-navy-800">Paragraf Pembuka SKL</label>
            <textarea
              id="skl-intro"
              v-model="sklForm.skl_intro_text"
              rows="2"
              placeholder="Yang bertanda tangan di bawah ini Kepala Sekolah menerangkan bahwa..."
              class="mt-1 block w-full rounded-xl border border-navy-200 p-3 text-sm"
            />
          </div>

          <button
            type="submit"
            :disabled="savingSkl"
            class="inline-flex items-center gap-2 rounded-xl bg-navy-900 px-5 py-3 text-sm font-semibold text-white hover:bg-navy-800 disabled:opacity-60"
          >
            <Save class="h-4 w-4" />
            <span>{{ savingSkl ? 'Menyimpan...' : 'Simpan Kop & Format SKL' }}</span>
          </button>
        </form>

        <!-- Logo & Signature Upload -->
        <div class="rounded-2xl border border-hairline bg-white p-6 shadow-sm space-y-6 h-fit">
          <div>
            <h3 class="text-sm font-bold text-navy-950">Logo Sekolah (Kop &amp; Portal)</h3>
            <div class="mt-3 flex items-center gap-4">
              <img
                :src="school?.logo_url || '/images/tut-wuri.png'"
                alt="Logo Sekolah"
                class="h-16 w-16 rounded-xl border border-hairline object-contain p-1 bg-canvas"
              />
              <label class="cursor-pointer rounded-xl border border-navy-200 bg-white px-3.5 py-2 text-xs font-semibold text-navy-800 hover:bg-navy-50">
                {{ uploadingKind === 'logo' ? 'Mengunggah...' : 'Ganti Logo' }}
                <input type="file" accept="image/png,image/jpeg,image/webp" class="sr-only" @change="(e) => handleMediaUpload(e, 'logo')" />
              </label>
            </div>
          </div>

          <div class="border-t border-hairline pt-5">
            <h3 class="text-sm font-bold text-navy-950">Tanda Tangan / Stempel Kepsek</h3>
            <p class="mt-1 text-xs text-navy-500">Gunakan PNG transparan agar rapi di dokumen SKL.</p>
            <div class="mt-3 flex items-center gap-4">
              <div class="flex h-16 w-24 items-center justify-center rounded-xl border border-hairline bg-canvas p-1">
                <img
                  v-if="school?.signature_url"
                  :src="school.signature_url"
                  alt="Tanda Tangan"
                  class="max-h-14 object-contain"
                />
                <span v-else class="text-[11px] text-navy-400">Kosong</span>
              </div>
              <label class="cursor-pointer rounded-xl border border-navy-200 bg-white px-3.5 py-2 text-xs font-semibold text-navy-800 hover:bg-navy-50">
                {{ uploadingKind === 'signature' ? 'Mengunggah...' : 'Upload TTD' }}
                <input type="file" accept="image/png,image/jpeg,image/webp" class="sr-only" @change="(e) => handleMediaUpload(e, 'signature')" />
              </label>
            </div>
          </div>
        </div>
      </div>

      <!-- ==================== TAB 4: PRO ACTIVATION ==================== -->
      <div v-show="activeTab === 'pro'" class="grid gap-6 md:grid-cols-2">
        <div class="rounded-2xl border border-hairline bg-white p-6 shadow-sm">
          <span
            :class="evt.plan === 'PRO' ? 'bg-emerald-600 text-white' : 'bg-navy-100 text-navy-800'"
            class="inline-block rounded-full px-3 py-1 text-xs font-bold"
          >
            {{ evt.plan === 'PRO' ? 'PAKET PRO AKTIF' : 'PAKET STARTER (GRATIS)' }}
          </span>
          <h2 class="mt-3 font-serif text-2xl font-medium text-navy-950">
            {{ evt.plan === 'PRO' ? 'Semua Fitur Pro Terbuka' : 'Upgrade ke Pro Sekolah — Rp 149.000' }}
          </h2>
          <p class="mt-2 text-sm text-navy-600">
            {{
              evt.plan === 'PRO'
                ? 'Event ini sudah mendukung siswa tanpa batas serta cetak PDF SKL resmi dengan QR Code verifikasi.'
                : `Paket Starter dibatasi maksimal ${freeLimit} siswa dan tanpa cetak PDF SKL resmi. Upgrade sekali bayar per event untuk membuka seluruh fitur.`
            }}
          </p>

          <div v-if="evt.plan !== 'PRO'" class="mt-6 space-y-4">
            <div class="rounded-xl bg-canvas p-4 text-xs text-navy-800 space-y-1.5">
              <p class="font-bold text-navy-950">Cara Aktivasi Cepat:</p>
              <p>1. Klik tombol WhatsApp di bawah untuk mendapatkan QRIS / Rekening Awanbeo ({{ config.public.qrisInfo }}).</p>
              <p>2. Setelah transfer, Admin Awanbeo akan mengirimkan <strong>Kode Lisensi Pro</strong>.</p>
              <p>3. Masukkan kode di kolom sebelah untuk mengaktifkan Paket Pro seketika.</p>
            </div>

            <a
              :href="waOrderLink"
              target="_blank"
              class="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-800 transition"
            >
              <MessageCircle class="h-4 w-4" />
              <span>Pesan Kode Lisensi Pro via WhatsApp</span>
            </a>
          </div>
        </div>

        <div v-if="evt.plan !== 'PRO'" class="rounded-2xl border border-hairline bg-white p-6 shadow-sm">
          <h3 class="flex items-center gap-2 text-base font-bold text-navy-950">
            <KeyRound class="h-5 w-5 text-navy-700" />
            <span>Aktivasi Kode Lisensi</span>
          </h3>
          <p class="mt-1.5 text-sm text-navy-600">
            Sudah menerima kode dari Awanbeo? Masukkan di bawah ini untuk langsung membuka kuota tanpa batas &amp; cetak SKL.
          </p>

          <form class="mt-5 space-y-4" @submit.prevent="handleRedeem">
            <div>
              <label for="license-code" class="block text-sm font-semibold text-navy-800">Kode Lisensi</label>
              <input
                id="license-code"
                v-model="licenseInput"
                type="text"
                required
                placeholder="KABARY-PRO-XXXX-XXXX"
                class="mt-1.5 block w-full min-h-[48px] rounded-xl border border-navy-200 px-4 font-mono text-base uppercase text-navy-950"
              />
            </div>
            <button
              type="submit"
              :disabled="redeeming"
              class="w-full min-h-[48px] rounded-xl bg-navy-900 px-5 py-3 text-sm font-semibold text-white hover:bg-navy-800 disabled:opacity-60"
            >
              {{ redeeming ? 'Memverifikasi Kode...' : 'Aktifkan Paket Pro Sekarang' }}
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
      class="w-full max-w-lg rounded-2xl border border-hairline bg-white p-6 shadow-2xl"
    >
      <div class="flex items-center justify-between mb-4">
        <h1 id="add-student-title" class="font-serif text-xl font-medium text-navy-950">Tambah / Ubah Data Siswa</h1>
        <button
          type="button"
          aria-label="Tutup dialog"
          class="rounded-lg p-1.5 text-navy-400 hover:bg-navy-50 hover:text-navy-900"
          @click="closeAddDialog"
        >
          &times;
        </button>
      </div>

      <form class="space-y-3.5" @submit.prevent="submitManualStudent">
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label for="m-nisn" class="block text-xs font-semibold text-navy-800">NISN</label>
            <input
              id="m-nisn"
              v-model="manualForm.nisn"
              type="text"
              inputmode="numeric"
              required
              autofocus
              placeholder="0134567890"
              class="mt-1 block w-full min-h-[44px] rounded-xl border border-navy-200 px-3 font-mono text-sm"
            />
          </div>
          <div>
            <label for="m-bdate" class="block text-xs font-semibold text-navy-800">Tanggal Lahir</label>
            <input
              id="m-bdate"
              v-model="manualForm.birthDate"
              type="date"
              required
              class="mt-1 block w-full min-h-[44px] rounded-xl border border-navy-200 px-3 text-sm"
            />
          </div>
        </div>

        <div>
          <label for="m-name" class="block text-xs font-semibold text-navy-800">Nama Lengkap Siswa</label>
          <input
            id="m-name"
            v-model="manualForm.name"
            type="text"
            required
            class="mt-1 block w-full min-h-[44px] rounded-xl border border-navy-200 px-3 text-sm"
          />
        </div>

        <div class="grid grid-cols-3 gap-3">
          <div>
            <label for="m-class" class="block text-xs font-semibold text-navy-800">Kelas</label>
            <input
              id="m-class"
              v-model="manualForm.className"
              type="text"
              placeholder="VI-A"
              class="mt-1 block w-full min-h-[44px] rounded-xl border border-navy-200 px-3 text-sm"
            />
          </div>
          <div>
            <label for="m-status" class="block text-xs font-semibold text-navy-800">Status</label>
            <select
              id="m-status"
              v-model="manualForm.status"
              class="mt-1 block w-full min-h-[44px] rounded-xl border border-navy-200 bg-white px-3 text-sm"
            >
              <option value="LULUS">LULUS</option>
              <option value="TIDAK LULUS">TIDAK LULUS</option>
              <option value="DITUNDA">DITUNDA</option>
            </select>
          </div>
          <div>
            <label for="m-avg" class="block text-xs font-semibold text-navy-800">Rata-rata</label>
            <input
              id="m-avg"
              v-model="manualForm.averageScore"
              type="number"
              step="0.01"
              placeholder="88.5"
              class="mt-1 block w-full min-h-[44px] rounded-xl border border-navy-200 px-3 text-sm"
            />
          </div>
        </div>

        <div>
          <label for="m-note" class="block text-xs font-semibold text-navy-800">Catatan Khusus (Opsional)</label>
          <input
            id="m-note"
            v-model="manualForm.customNote"
            type="text"
            placeholder="Misal: Harap menghadap wali kelas"
            class="mt-1 block w-full min-h-[44px] rounded-xl border border-navy-200 px-3 text-sm"
          />
        </div>

        <div class="flex justify-end gap-2 pt-2">
          <button
            type="button"
            class="rounded-xl border border-hairline px-4 py-2 text-sm font-semibold text-navy-700"
            @click="closeAddDialog"
          >
            Batal
          </button>
          <button
            type="submit"
            :disabled="savingManual"
            class="rounded-xl bg-navy-900 px-5 py-2 text-sm font-semibold text-white hover:bg-navy-800 disabled:opacity-60"
          >
            {{ savingManual ? 'Menyimpan...' : 'Simpan Siswa' }}
          </button>
        </div>
      </form>
    </dialog>
  </div>
</template>
