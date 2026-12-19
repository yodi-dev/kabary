<script setup lang="ts">
import {
  Download,
  Upload,
  Plus,
  Trash2,
  FileCheck2,
  AlertTriangle,
  Pencil,
  X,
  Loader2
} from 'lucide-vue-next'
import {
  getEventPreset,
  resolveDocumentNumber,
  type SecondaryKeyMode
} from '~/utils/eventPresets'
import {
  parseSpreadsheetRows,
  sanitizeExcelCell,
  type NormalizedStudentRow
} from '~/utils/studentImport'

const props = defineProps<{
  eventId: string
  evt: Record<string, any>
  students: Record<string, any>[]
  primaryKeyLabel: string
  secondaryKeyMode: SecondaryKeyMode
  secondaryKeyLabel: string
}>()

const emit = defineEmits<{
  notify: [msg: string, type?: 'success' | 'error']
  refresh: []
  openProTab: []
  openPortalTab: []
}>()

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

const searchQuery = ref('')
const filterStatus = ref<'ALL' | 'CHECKED' | 'UNCHECKED' | 'POSITIVE' | 'PENDING' | 'NEGATIVE'>('ALL')

const filteredStudents = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  return props.students.filter((s) => {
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

const checkedCount = computed(() => props.students.filter((s) => Number(s.checked_count || 0) > 0).length)

async function downloadExcelTemplate() {
  const XLSX = await import('xlsx')
  const pkLabel = props.primaryKeyLabel
  const preset = getEventPreset(props.evt?.event_type)

  const headers: string[] = [pkLabel, 'Nama Lengkap']
  if (props.secondaryKeyMode === 'BIRTH_DATE') {
    headers.push('Tanggal Lahir')
  } else if (props.secondaryKeyMode === 'ACCESS_CODE') {
    headers.push('PIN')
  }
  headers.push(
    'Tempat Lahir',
    'Kelas',
    'No Peserta',
    'Status',
    'Nomor Surat',
    'Nilai: Pendidikan Agama',
    'Nilai: Bahasa Indonesia',
    'Nilai: Matematika',
    'Catatan'
  )

  const sampleRow1: Record<string, unknown> = {
    [pkLabel]: '0134567890',
    'Nama Lengkap': 'Bima Arya Pratama'
  }
  const sampleRow2: Record<string, unknown> = {
    [pkLabel]: '0131122334',
    'Nama Lengkap': 'Rafi Ahmad Fauzan'
  }

  if (props.secondaryKeyMode === 'BIRTH_DATE') {
    sampleRow1['Tanggal Lahir'] = '2014-05-12'
    sampleRow2['Tanggal Lahir'] = '2014-02-14'
  } else if (props.secondaryKeyMode === 'ACCESS_CODE') {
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

  const ws = XLSX.utils.json_to_sheet([sampleRow1, sampleRow2], { header: headers })

  // Set explicit text type ('@') for primary key and PIN cells to preserve leading zeros without literal apostrophe
  const textColIndexes: number[] = [0]
  if (props.secondaryKeyMode === 'ACCESS_CODE') {
    const pinIdx = headers.indexOf('PIN')
    if (pinIdx >= 0) textColIndexes.push(pinIdx)
  }
  const noPesertaIdx = headers.indexOf('No Peserta')
  if (noPesertaIdx >= 0) textColIndexes.push(noPesertaIdx)

  for (const colIdx of textColIndexes) {
    for (let r = 1; r <= 2; r++) {
      const addr = XLSX.utils.encode_cell({ r, c: colIdx })
      if (ws[addr]) {
        ws[addr].t = 's'
        ws[addr].v = String(ws[addr].v ?? '')
        ws[addr].z = '@'
      }
    }
  }

  const colWidths = headers.map((h) => {
    if (h === 'Nama Lengkap') return { wch: 26 }
    if (h === 'Catatan') return { wch: 36 }
    if (h.startsWith('Nilai:')) return { wch: 22 }
    if (h === 'Nomor Surat') return { wch: 24 }
    if (h === pkLabel || h === 'Tanggal Lahir') return { wch: 18 }
    return { wch: 15 }
  })
  ws['!cols'] = colWidths

  // Sheet 2: Panduan Pengisian
  const guideRows = [
    { Kolom: pkLabel, Wajib: 'YA', Format: 'Teks (angka 0 di depan dijaga otomatis)', Contoh: '0134567890' },
    { Kolom: 'Nama Lengkap', Wajib: 'YA', Format: 'Teks lengkap peserta', Contoh: 'Bima Arya Pratama' },
    ...(props.secondaryKeyMode === 'BIRTH_DATE'
      ? [{ Kolom: 'Tanggal Lahir', Wajib: 'YA', Format: 'YYYY-MM-DD atau DD/MM/YYYY', Contoh: '2014-05-12' }]
      : props.secondaryKeyMode === 'ACCESS_CODE'
        ? [{ Kolom: 'PIN', Wajib: 'YA', Format: 'Teks / angka (case-insensitive)', Contoh: '482910' }]
        : []),
    { Kolom: 'Tempat Lahir', Wajib: 'Opsional', Format: 'Teks nama kota/kabupaten', Contoh: 'Sleman' },
    { Kolom: 'Kelas', Wajib: 'Opsional', Format: 'Teks rombel / kelas', Contoh: 'VI-A' },
    { Kolom: 'No Peserta', Wajib: 'Opsional', Format: 'Teks nomor ujian / peserta', Contoh: '01-001-001' },
    {
      Kolom: 'Status',
      Wajib: 'Disarankan',
      Format: 'LULUS | DITERIMA | LOLOS | TERDAFTAR | DITUNDA | CADANGAN | TIDAK LULUS | BELUM DITERIMA',
      Contoh: preset.defaultPositiveStatus
    },
    {
      Kolom: 'Nomor Surat',
      Wajib: 'Opsional',
      Format: 'Menggantikan format nomor surat event khusus untuk baris ini',
      Contoh: '421.2/099/KHUSUS/2026'
    },
    {
      Kolom: 'Nilai: <Nama Mapel>',
      Wajib: 'Opsional',
      Format: 'Boleh tambah kolom sebanyak yang dibutuhkan dengan awalan "Nilai: "',
      Contoh: '89'
    },
    {
      Kolom: 'Info: <Nama Atribut>',
      Wajib: 'Opsional',
      Format: 'Menampilkan atribut tambahan di portal & dokumen (mis. Info: Jalur Masuk)',
      Contoh: 'Zonasi'
    },
    { Kolom: 'Catatan', Wajib: 'Opsional', Format: 'Catatan khusus untuk peserta terkait', Contoh: 'Peringkat 1 Paralel' }
  ]
  const wsGuide = XLSX.utils.json_to_sheet(guideRows)
  wsGuide['!cols'] = [{ wch: 24 }, { wch: 12 }, { wch: 62 }, { wch: 24 }]

  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Data Peserta')
  XLSX.utils.book_append_sheet(wb, wsGuide, 'Panduan Pengisian')
  XLSX.writeFile(wb, `Template-Kabary-${props.evt?.slug || 'portal'}.xlsx`)
}

async function exportRecapExcel() {
  const XLSX = await import('xlsx')
  const pkLabel = props.primaryKeyLabel
  const rows = props.students.map((s) => ({
    [pkLabel]: sanitizeExcelCell(s.nisn),
    'Nama Lengkap': sanitizeExcelCell(s.name),
    Kelas: sanitizeExcelCell(s.class_name || ''),
    'Tanggal Lahir': sanitizeExcelCell(s.birth_date || '-'),
    Status: sanitizeExcelCell(s.status),
    'Nomor Surat': sanitizeExcelCell(
      resolveDocumentNumber({
        studentDocNumber: s.doc_number,
        eventDocFormat: props.evt?.doc_number_format,
        legacySklFormat: props.evt?.skl_number_format,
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
  XLSX.writeFile(wb, `Rekap-Kabary-${props.evt?.slug || 'portal'}.xlsx`)
}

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
    emit('notify', 'Format file tidak didukung. Gunakan file .xlsx, .xls, atau .csv.', 'error')
    input.value = ''
    return
  }
  if (file.size > 5 * 1024 * 1024) {
    emit('notify', 'Ukuran file Excel maksimal 5 MB.', 'error')
    input.value = ''
    return
  }

  try {
    const XLSX = await import('xlsx')
    const buffer = await file.arrayBuffer()
    const wb = XLSX.read(buffer, { type: 'array' })
    const firstSheet = wb.SheetNames[0]
    const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets[firstSheet], {
      defval: ''
    })
    parsedPreview.value = parseSpreadsheetRows(rawRows, {
      secondaryKeyMode: props.secondaryKeyMode
    })
  } catch {
    emit('notify', 'Gagal membaca file Excel. Pastikan file tidak rusak atau terproteksi kata sandi.', 'error')
  } finally {
    input.value = ''
  }
}

async function commitImport() {
  if (!parsedPreview.value || parsedPreview.value.validStudents.length === 0) return
  importing.value = true
  try {
    const res = await $fetch<{ inserted: number; updated: number }>(
      `/api/dashboard/events/${props.eventId}/students/import`,
      {
        method: 'POST',
        body: {
          mode: importMode.value,
          students: parsedPreview.value.validStudents
        }
      }
    )
    emit('notify', `Berhasil menyimpan data: ${res.inserted} peserta baru, ${res.updated} diperbarui.`)
    parsedPreview.value = null
    emit('refresh')
  } catch (err: any) {
    emit('notify', err?.data?.statusMessage || 'Gagal mengimpor data peserta.', 'error')
    if (err?.statusCode === 402) {
      emit('openProTab')
    }
  } finally {
    importing.value = false
  }
}

const addDialogRef = ref<HTMLDialogElement | null>(null)
const { openDialog: openAddDialog, closeDialog: closeAddDialog } = useDialogLightDismiss(addDialogRef)
const editingStudent = ref(false)
const manualError = ref('')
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

function resetManualForm() {
  Object.assign(manualForm, {
    nisn: '',
    name: '',
    birthDate: '',
    accessCode: '',
    birthPlace: '',
    className: '',
    examNumber: '',
    status: getEventPreset(props.evt?.event_type).defaultPositiveStatus,
    averageScore: '',
    docNumber: '',
    customNote: ''
  })
}

function openCreateStudentModal() {
  editingStudent.value = false
  manualError.value = ''
  resetManualForm()
  openAddDialog()
}

function openEditStudentModal(stu: Record<string, any>) {
  editingStudent.value = true
  manualError.value = ''
  Object.assign(manualForm, {
    nisn: stu.nisn || '',
    name: stu.name || '',
    birthDate: stu.birth_date || '',
    accessCode: stu.access_code || '',
    birthPlace: stu.birth_place || '',
    className: stu.class_name || '',
    examNumber: stu.exam_number || '',
    status: stu.status || getEventPreset(props.evt?.event_type).defaultPositiveStatus,
    averageScore: stu.average_score != null ? String(stu.average_score) : '',
    docNumber: stu.doc_number || '',
    customNote: stu.custom_note || ''
  })
  openAddDialog()
}

async function submitManualStudent() {
  manualError.value = ''
  if (!manualForm.nisn.trim() || !manualForm.name.trim()) {
    manualError.value = `${props.primaryKeyLabel} dan Nama Lengkap wajib diisi.`
    return
  }
  if (props.secondaryKeyMode === 'BIRTH_DATE' && !manualForm.birthDate) {
    manualError.value = 'Tanggal Lahir wajib diisi.'
    return
  }
  if (props.secondaryKeyMode === 'ACCESS_CODE' && !manualForm.accessCode.trim()) {
    manualError.value = `${props.secondaryKeyLabel} wajib diisi.`
    return
  }

  savingManual.value = true
  try {
    await $fetch(`/api/dashboard/events/${props.eventId}/students`, {
      method: 'POST',
      body: {
        ...manualForm,
        nisn: manualForm.nisn.trim(),
        name: manualForm.name.trim(),
        accessCode: manualForm.accessCode.trim(),
        averageScore: manualForm.averageScore ? Number(manualForm.averageScore) : null
      }
    })
    closeAddDialog()
    resetManualForm()
    emit('notify', editingStudent.value ? 'Perubahan data peserta berhasil disimpan.' : 'Data peserta berhasil disimpan.')
    editingStudent.value = false
    emit('refresh')
  } catch (err: any) {
    manualError.value = err?.data?.statusMessage || 'Gagal menyimpan peserta.'
    if (err?.statusCode === 402) {
      closeAddDialog()
      emit('notify', manualError.value, 'error')
      emit('openProTab')
    }
  } finally {
    savingManual.value = false
  }
}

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
    await $fetch(`/api/dashboard/events/${props.eventId}/students/${deleteTarget.value.id}`, {
      method: 'DELETE'
    })
    emit('notify', `Peserta ${deleteTarget.value.name} dihapus.`)
    closeDeleteDialog()
    deleteTarget.value = null
    emit('refresh')
  } catch (err: any) {
    emit('notify', err?.data?.statusMessage || 'Gagal menghapus peserta.', 'error')
  } finally {
    deletingSingle.value = false
  }
}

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
      `/api/dashboard/events/${props.eventId}/students/purge`,
      {
        method: 'POST',
        body: { confirmSlug: purgeConfirmSlug.value.trim() }
      }
    )
    closePurgeDialog()
    purgeConfirmSlug.value = ''
    emit('notify', `Seluruh data peserta (${res.deletedCount} data) berhasil dibersihkan secara permanen.`)
    emit('refresh')
  } catch (err: any) {
    purgeError.value = err?.data?.statusMessage || 'Gagal menghapus data peserta.'
  } finally {
    purging.value = false
  }
}
</script>

<template>
  <div class="space-y-6">
    <!-- Active Verification Key Info Banner -->
    <div class="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-hairline bg-primary-soft/60 px-4 py-3 text-xs">
      <p class="text-ink">
        <strong>Kunci Cek Aktif:</strong>
        <span class="font-mono font-semibold text-primary">
          {{ primaryKeyLabel }}<template v-if="secondaryKeyMode !== 'NONE'"> + {{ secondaryKeyLabel }}</template>
        </span>
        <span class="text-ink-muted"> — pastikan template Excel diunduh setelah kunci cek sesuai.</span>
      </p>
      <button
        type="button"
        class="shrink-0 font-semibold text-primary hover:underline"
        @click="emit('openPortalTab')"
      >
        Ubah Kunci Cek &rarr;
      </button>
    </div>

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
            @click="openCreateStudentModal"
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
              :class="
                importMode === 'replace'
                  ? 'bg-status-negative hover:opacity-90'
                  : 'bg-status-positive hover:opacity-90'
              "
              class="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white disabled:opacity-50 disabled:cursor-not-allowed"
              @click="commitImport"
            >
              <Loader2 v-if="importing" class="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              <span>{{ importing ? 'Menyimpan...' : importMode === 'replace' ? 'Ganti Semua Data' : 'Simpan ke Server' }}</span>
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
          v-if="importMode === 'replace'"
          role="alert"
          class="flex items-start gap-2 rounded-xl border border-status-pending-border bg-status-pending-bg p-3 text-xs text-ink"
        >
          <AlertTriangle class="mt-0.5 h-4 w-4 shrink-0 text-amber-800" aria-hidden="true" />
          <p>
            <strong class="text-amber-800">Perhatian:</strong> Mode <strong>Ganti Semua Data Lama</strong> akan menghapus seluruh peserta yang ada sebelumnya beserta riwayat pembukaan portal sebelum menyimpan file baru.
          </p>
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
            <template v-if="filteredStudents.length !== students.length">
              Menampilkan {{ filteredStudents.length }} dari {{ students.length }} peserta
            </template>
            <template v-else>
              Daftar Peserta ({{ students.length }})
            </template>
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

      <!-- Mobile Compact Student Cards -->
      <div v-else class="space-y-3">
        <div class="space-y-2.5 md:hidden">
          <div
            v-for="stu in filteredStudents"
            :key="`m-${stu.id}`"
            class="rounded-xl border border-hairline bg-canvas/60 p-3.5 space-y-2.5"
          >
            <div class="flex items-start justify-between gap-2">
              <div class="min-w-0">
                <p class="font-bold text-sm text-ink truncate">{{ stu.name }}</p>
                <p class="font-mono text-[11px] text-ink-muted">
                  {{ primaryKeyLabel }}: {{ stu.nisn }}<template v-if="stu.class_name"> · {{ stu.class_name }}</template>
                </p>
              </div>
              <span :class="getStatusBadgeClass(stu.status)" class="shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold">
                {{ stu.status }}
              </span>
            </div>

            <div class="flex flex-wrap items-center justify-between gap-2 border-t border-hairline pt-2 text-[11px]">
              <span v-if="stu.checked_count > 0" class="font-semibold text-status-positive tabular-nums">
                {{ stu.checked_count }}x dibuka
              </span>
              <span v-else class="text-ink-muted">Belum dibuka</span>

              <div class="flex items-center gap-1.5">
                <button
                  v-if="evt.is_demo !== 1"
                  type="button"
                  class="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-hairline bg-surface px-2.5 py-1 font-semibold text-ink hover:bg-primary-soft"
                  :aria-label="`Edit ${stu.name}`"
                  @click="openEditStudentModal(stu)"
                >
                  <Pencil class="h-3.5 w-3.5" />
                  <span>Edit</span>
                </button>
                <NuxtLink
                  :to="`/doc/${stu.verify_token}?preview=${evt.preview_token}`"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-hairline bg-surface px-2.5 py-1 font-semibold text-ink hover:bg-primary-soft"
                >
                  <FileCheck2 class="h-3.5 w-3.5" />
                  <span>Dokumen</span>
                </NuxtLink>
                <button
                  v-if="evt.is_demo !== 1"
                  type="button"
                  class="inline-flex min-h-[34px] min-w-[34px] items-center justify-center rounded-lg border border-status-negative-border bg-status-negative-bg text-status-negative"
                  :aria-label="`Hapus ${stu.name}`"
                  @click="promptDeleteStudent(stu.id, stu.name)"
                >
                  <Trash2 class="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- Desktop Table -->
        <div tabindex="0" role="region" aria-labelledby="student-table-heading" class="hidden md:block overflow-x-auto">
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
              <td class="py-3 text-right space-x-1.5 whitespace-nowrap">
                <button
                  v-if="evt.is_demo !== 1"
                  type="button"
                  class="inline-flex items-center gap-1 rounded-lg border border-hairline px-2 py-1 font-semibold text-ink hover:bg-primary-soft hover:text-primary"
                  :aria-label="`Edit ${stu.name}`"
                  @click="openEditStudentModal(stu)"
                >
                  <Pencil class="h-3.5 w-3.5" />
                  <span>Edit</span>
                </button>
                <NuxtLink
                  :to="`/doc/${stu.verify_token}?preview=${evt.preview_token}`"
                  target="_blank"
                  rel="noopener noreferrer"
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

    <!-- Manual Student Dialog -->
    <dialog
      ref="addDialogRef"
      closedby="any"
      aria-labelledby="add-student-title"
      class="w-[calc(100%-2rem)] max-w-lg rounded-2xl border border-hairline bg-surface p-5 sm:p-6 shadow-2xl"
    >
      <div class="flex items-center justify-between mb-4">
        <h2 id="add-student-title" class="font-serif text-xl font-medium text-ink">
          {{ editingStudent ? 'Ubah Data Peserta' : 'Tambah Data Peserta' }}
        </h2>
        <button
          type="button"
          aria-label="Tutup dialog"
          class="flex h-9 w-9 items-center justify-center rounded-xl text-ink-muted hover:bg-canvas hover:text-ink transition-colors"
          @click="closeAddDialog"
        >
          <X class="h-5 w-5" />
        </button>
      </div>

      <div
        v-if="manualError"
        role="alert"
        class="mb-3 rounded-xl border border-status-negative-border bg-status-negative-bg px-3.5 py-2.5 text-xs text-status-negative"
      >
        {{ manualError }}
      </div>

      <form class="space-y-3.5" novalidate @submit.prevent="submitManualStudent">
        <div :class="secondaryKeyMode === 'NONE' ? '' : 'grid grid-cols-1 gap-3 sm:grid-cols-2'">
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

        <div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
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

        <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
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
            :aria-busy="savingManual"
            class="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-primary px-5 py-2 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60 disabled:cursor-not-allowed"
          >
            <Loader2 v-if="savingManual" class="h-4 w-4 animate-spin" aria-hidden="true" />
            <span>{{ savingManual ? 'Menyimpan...' : editingStudent ? 'Simpan Perubahan' : 'Simpan Peserta' }}</span>
          </button>
        </div>
      </form>
    </dialog>

    <!-- Confirm Delete Single Student Dialog -->
    <dialog
      ref="deleteDialogRef"
      closedby="any"
      aria-labelledby="delete-student-title"
      class="w-[calc(100%-2rem)] max-w-sm rounded-2xl border border-hairline bg-surface p-5 sm:p-6 shadow-2xl"
    >
      <h2 id="delete-student-title" class="font-serif text-lg font-medium text-ink">Hapus Data Peserta?</h2>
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
      class="w-[calc(100%-2rem)] max-w-md rounded-2xl border border-hairline bg-surface p-5 sm:p-6 shadow-2xl"
    >
      <div class="flex items-start gap-3">
        <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-status-negative-bg text-status-negative">
          <AlertTriangle class="h-5 w-5" />
        </div>
        <div>
          <h2 id="purge-students-title" class="font-serif text-lg font-medium text-ink">
            Bersihkan Seluruh Data Peserta
          </h2>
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
