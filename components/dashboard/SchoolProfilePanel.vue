<script setup lang="ts">
import { Save, Loader2, Info, AlertCircle } from 'lucide-vue-next'

const props = defineProps<{
  school: Record<string, any> | null
}>()

const emit = defineEmits<{
  notify: [msg: string, type?: 'success' | 'error']
  refresh: []
}>()

const JENJANG_OPTIONS = ['SD', 'SMP', 'SMA', 'SMK', 'MI', 'MTs', 'MA', 'PAUD', 'UMUM']

const form = reactive({
  name: '',
  jenjang: 'SD',
  npsn: '',
  kabupaten: '',
  provinsi: '',
  address: '',
  kop_header_1: '',
  kop_header_2: '',
  principal_name: '',
  principal_nip: ''
})

const availableJenjangOptions = computed(() => {
  const current = String(form.jenjang || '').trim().toUpperCase()
  if (current && !JENJANG_OPTIONS.includes(current)) {
    return [...JENJANG_OPTIONS, current]
  }
  return JENJANG_OPTIONS
})

const formHydrated = ref(false)
const suppressFormSync = ref(false)

watch(
  () => props.school,
  (s) => {
    if (suppressFormSync.value && formHydrated.value) {
      suppressFormSync.value = false
      return
    }
    if (!s) return
    form.name = s.name || ''
    form.jenjang = (s.jenjang || 'SD').toUpperCase()
    form.npsn = s.npsn || ''
    form.kabupaten = s.kabupaten || ''
    form.provinsi = s.provinsi || ''
    form.address = s.address || ''
    form.kop_header_1 = s.kop_header_1 || ''
    form.kop_header_2 = s.kop_header_2 || ''
    form.principal_name = s.principal_name || ''
    form.principal_nip = s.principal_nip || ''
    formHydrated.value = true
  },
  { immediate: true }
)

const nameError = ref('')
const saving = ref(false)

async function saveSchoolProfile() {
  nameError.value = ''
  if (form.name.trim().length < 3) {
    nameError.value = 'Nama sekolah minimal 3 karakter.'
    return
  }

  saving.value = true
  try {
    await $fetch('/api/dashboard/school', {
      method: 'PUT',
      body: {
        name: form.name.trim(),
        jenjang: form.jenjang,
        npsn: form.npsn,
        kabupaten: form.kabupaten,
        provinsi: form.provinsi,
        address: form.address,
        kop_header_1: form.kop_header_1,
        kop_header_2: form.kop_header_2,
        principal_name: form.principal_name,
        principal_nip: form.principal_nip
      }
    })
    emit('notify', 'Profil & kop surat sekolah berhasil disimpan.')
    emit('refresh')
  } catch (err: any) {
    emit('notify', err?.data?.statusMessage || 'Gagal menyimpan profil sekolah.', 'error')
  } finally {
    saving.value = false
  }
}

const uploadingKind = ref<'logo' | 'signature' | null>(null)
const logoLoadError = ref(false)
const signatureLoadError = ref(false)

watch(
  () => props.school?.logo_url,
  () => {
    logoLoadError.value = false
  }
)
watch(
  () => props.school?.signature_url,
  () => {
    signatureLoadError.value = false
  }
)

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result || ''))
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'))
    reader.readAsDataURL(file)
  })
}

async function compressMediaFile(
  file: File,
  kind: 'logo' | 'signature'
): Promise<{ mimeType: string; dataBase64: string }> {
  const allowedMimes = new Set(['image/png', 'image/jpeg', 'image/webp'])
  if (allowedMimes.has(file.type) && file.size <= 150 * 1024) {
    const dataBase64 = await readFileAsDataUrl(file)
    return { mimeType: file.type, dataBase64 }
  }

  const img = new Image()
  const objectUrl = URL.createObjectURL(file)
  try {
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve()
      img.onerror = () => reject(new Error('Gagal membaca gambar.'))
      img.src = objectUrl
    })

    const maxDim = kind === 'signature' ? 600 : 480
    const scale = Math.min(1, maxDim / Math.max(img.width, img.height))
    const w = Math.max(1, Math.round(img.width * scale))
    const h = Math.max(1, Math.round(img.height * scale))

    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    if (!ctx) {
      throw new Error('Browser tidak mendukung pemrosesan gambar.')
    }
    ctx.drawImage(img, 0, 0, w, h)

    const qualities = [0.88, 0.75, 0.62]
    for (const q of qualities) {
      const webpUrl = canvas.toDataURL('image/webp', q)
      if (webpUrl.startsWith('data:image/webp;base64,')) {
        const rawLen = webpUrl.length - 'data:image/webp;base64,'.length
        if (rawLen <= 680_000 || q === qualities[qualities.length - 1]) {
          return { mimeType: 'image/webp', dataBase64: webpUrl }
        }
      } else {
        break
      }
    }

    const pngUrl = canvas.toDataURL('image/png')
    return { mimeType: 'image/png', dataBase64: pngUrl }
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}

async function handleMediaUpload(e: Event, kind: 'logo' | 'signature') {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return

  if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
    emit('notify', 'Format gambar harus PNG, JPG, atau WebP.', 'error')
    input.value = ''
    return
  }
  if (file.size > 5 * 1024 * 1024) {
    emit('notify', 'Ukuran file gambar awal maksimal 5 MB.', 'error')
    input.value = ''
    return
  }

  uploadingKind.value = kind
  try {
    const { mimeType, dataBase64 } = await compressMediaFile(file, kind)

    await $fetch('/api/dashboard/media', {
      method: 'POST',
      body: { kind, mimeType, dataBase64 }
    })
    if (kind === 'logo') logoLoadError.value = false
    else signatureLoadError.value = false
    suppressFormSync.value = true
    emit('notify', `${kind === 'logo' ? 'Logo sekolah' : 'Tanda tangan Kepsek'} berhasil diunggah.`)
    emit('refresh')
  } catch (err: any) {
    suppressFormSync.value = false
    emit('notify', err?.data?.statusMessage || err?.message || 'Gagal mengunggah gambar.', 'error')
  } finally {
    uploadingKind.value = null
    input.value = ''
  }
}
</script>

<template>
  <div class="grid gap-6 lg:grid-cols-3">
    <!-- Left Column: School Identity + Kop Surat Form -->
    <form
      class="lg:col-span-2 rounded-2xl border border-hairline bg-surface p-6 shadow-sm space-y-6"
      novalidate
      @submit.prevent="saveSchoolProfile"
    >
      <div class="flex items-start gap-2.5 rounded-xl border border-primary/20 bg-primary-soft/60 px-4 py-3 text-xs leading-relaxed text-ink">
        <Info class="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
        <p>
          Data profil, kop surat, logo, dan tanda tangan di halaman ini berlaku untuk <strong>seluruh portal pengumuman dan dokumen cetak A4</strong> milik sekolah Anda. Cukup lengkapi sekali saja.
        </p>
      </div>

      <!-- Section 1: Identitas Sekolah -->
      <div class="space-y-4">
        <div>
          <h2 class="text-base font-bold text-ink">Identitas Sekolah / Instansi</h2>
          <p class="text-xs text-ink-muted">Informasi dasar yang tampil di portal publik dan kop surat resmi.</p>
        </div>

        <div class="grid gap-3 sm:grid-cols-3">
          <div class="sm:col-span-2">
            <label for="sch-name" class="block text-sm font-semibold text-ink">Nama Sekolah / Instansi</label>
            <input
              id="sch-name"
              v-model="form.name"
              type="text"
              :aria-invalid="!!nameError"
              :aria-describedby="nameError ? 'sch-name-error' : undefined"
              placeholder="SD Negeri 206 Simpang Nibung"
              :class="
                nameError
                  ? 'border-status-negative focus:border-status-negative focus:ring-status-negative/20'
                  : 'border-hairline focus:border-primary focus:ring-primary/20'
              "
              class="mt-1 block w-full min-h-[44px] rounded-xl border bg-surface px-3.5 text-sm text-ink transition focus:outline-none focus:ring-2"
              @input="nameError = ''"
            />
            <p v-if="nameError" id="sch-name-error" class="mt-1 flex items-center gap-1 text-xs font-medium text-status-negative">
              <AlertCircle class="h-3.5 w-3.5" aria-hidden="true" />
              <span>{{ nameError }}</span>
            </p>
          </div>
          <div>
            <label for="sch-jenjang" class="block text-sm font-semibold text-ink">Jenjang</label>
            <select
              id="sch-jenjang"
              v-model="form.jenjang"
              class="mt-1 block w-full min-h-[44px] rounded-xl border border-hairline bg-surface px-3 text-sm text-ink focus:border-primary focus:outline-none"
            >
              <option v-for="opt in availableJenjangOptions" :key="opt" :value="opt">
                {{ opt }}
              </option>
            </select>
          </div>
        </div>

        <div class="grid gap-3 sm:grid-cols-3">
          <div>
            <label for="sch-npsn" class="block text-sm font-semibold text-ink">NPSN</label>
            <input
              id="sch-npsn"
              v-model="form.npsn"
              type="text"
              placeholder="10601234"
              class="mt-1 block w-full min-h-[44px] rounded-xl border border-hairline bg-surface px-3.5 text-sm text-ink focus:border-primary focus:outline-none"
            />
          </div>
          <div>
            <label for="sch-kab" class="block text-sm font-semibold text-ink">Kabupaten / Kota</label>
            <input
              id="sch-kab"
              v-model="form.kabupaten"
              type="text"
              placeholder="Kab. Musi Rawas Utara"
              class="mt-1 block w-full min-h-[44px] rounded-xl border border-hairline bg-surface px-3.5 text-sm text-ink focus:border-primary focus:outline-none"
            />
          </div>
          <div>
            <label for="sch-prov" class="block text-sm font-semibold text-ink">Provinsi</label>
            <input
              id="sch-prov"
              v-model="form.provinsi"
              type="text"
              placeholder="Sumatera Selatan"
              class="mt-1 block w-full min-h-[44px] rounded-xl border border-hairline bg-surface px-3.5 text-sm text-ink focus:border-primary focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label for="sch-addr" class="block text-sm font-semibold text-ink">Alamat Lengkap Kop Surat</label>
          <input
            id="sch-addr"
            v-model="form.address"
            type="text"
            placeholder="Jl. Pendidikan No. 12, Kec. ..."
            class="mt-1 block w-full min-h-[44px] rounded-xl border border-hairline bg-surface px-3.5 text-sm text-ink focus:border-primary focus:outline-none"
          />
        </div>
      </div>

      <!-- Section 2: Kop Surat & Penandatangan -->
      <div class="space-y-4 border-t border-hairline pt-5">
        <div>
          <h2 class="text-base font-bold text-ink">Kop Surat &amp; Penandatangan</h2>
          <p class="text-xs text-ink-muted">Digunakan otomatis pada dokumen cetak A4 (SKL, Bukti SPMB, dan Surat Resmi).</p>
        </div>

        <div class="grid gap-3 sm:grid-cols-2">
          <div>
            <label for="sch-kop1" class="block text-sm font-semibold text-ink">Kop Baris 1 (Pemda / Yayasan)</label>
            <input
              id="sch-kop1"
              v-model="form.kop_header_1"
              type="text"
              placeholder="PEMERINTAH KABUPATEN SLEMAN"
              class="mt-1 block w-full min-h-[44px] rounded-xl border border-hairline bg-surface px-3.5 text-sm text-ink focus:border-primary focus:outline-none"
            />
          </div>
          <div>
            <label for="sch-kop2" class="block text-sm font-semibold text-ink">Kop Baris 2 (Dinas / Kementerian)</label>
            <input
              id="sch-kop2"
              v-model="form.kop_header_2"
              type="text"
              placeholder="DINAS PENDIDIKAN"
              class="mt-1 block w-full min-h-[44px] rounded-xl border border-hairline bg-surface px-3.5 text-sm text-ink focus:border-primary focus:outline-none"
            />
          </div>
        </div>

        <div class="grid gap-3 sm:grid-cols-2">
          <div>
            <label for="sch-kepsek" class="block text-sm font-semibold text-ink">Nama Kepala Sekolah / Pimpinan</label>
            <input
              id="sch-kepsek"
              v-model="form.principal_name"
              type="text"
              placeholder="Dra. Siti Aminah, M.Pd."
              class="mt-1 block w-full min-h-[44px] rounded-xl border border-hairline bg-surface px-3.5 text-sm text-ink focus:border-primary focus:outline-none"
            />
          </div>
          <div>
            <label for="sch-nip" class="block text-sm font-semibold text-ink">NIP / NIY</label>
            <input
              id="sch-nip"
              v-model="form.principal_nip"
              type="text"
              placeholder="197204151998032004"
              class="mt-1 block w-full min-h-[44px] rounded-xl border border-hairline bg-surface px-3.5 text-sm text-ink focus:border-primary focus:outline-none"
            />
          </div>
        </div>
      </div>

      <button
        type="submit"
        :disabled="saving"
        :aria-busy="saving"
        class="kb-btn inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60 disabled:cursor-not-allowed"
      >
        <Loader2 v-if="saving" class="h-4 w-4 animate-spin" aria-hidden="true" />
        <Save v-else class="h-4 w-4" aria-hidden="true" />
        <span>{{ saving ? 'Menyimpan...' : 'Simpan Profil & Kop Sekolah' }}</span>
      </button>
    </form>

    <!-- Right Column: Logo/Signature Upload + Live Kop Preview -->
    <div class="space-y-6 h-fit">
      <div class="rounded-2xl border border-hairline bg-surface p-6 shadow-sm space-y-6">
        <div>
          <h3 class="text-sm font-bold text-ink">Logo Instansi (Kop &amp; Portal)</h3>
          <div class="mt-3 flex items-center gap-4">
            <div class="flex h-16 w-16 items-center justify-center rounded-xl border border-hairline bg-canvas p-1">
              <img
                v-if="!logoLoadError"
                :src="school?.logo_url || '/images/tut-wuri.png'"
                alt="Logo Instansi"
                class="max-h-14 max-w-14 object-contain"
                @error="logoLoadError = true"
              />
              <span v-else class="text-center text-[10px] leading-tight text-status-negative">Gagal muat</span>
            </div>
            <label class="cursor-pointer rounded-xl border border-hairline bg-surface px-3.5 py-2 text-xs font-semibold text-ink hover:bg-canvas">
              {{ uploadingKind === 'logo' ? 'Mengunggah...' : 'Ganti Logo' }}
              <input type="file" accept="image/png,image/jpeg,image/webp" class="sr-only" @change="(e) => handleMediaUpload(e, 'logo')" />
            </label>
          </div>
        </div>

        <div class="border-t border-hairline pt-5">
          <h3 class="text-sm font-bold text-ink">Tanda Tangan / Stempel</h3>
          <p class="mt-1 text-xs text-ink-muted">Gunakan PNG/WebP transparan agar rapi di dokumen cetak A4.</p>
          <div class="mt-3 flex items-center gap-4">
            <div class="flex h-16 w-24 items-center justify-center rounded-xl border border-hairline bg-canvas p-1">
              <img
                v-if="school?.signature_url && !signatureLoadError"
                :src="school.signature_url"
                alt="Tanda Tangan"
                class="max-h-14 object-contain"
                @error="signatureLoadError = true"
              />
              <span v-else-if="signatureLoadError" class="text-center text-[10px] leading-tight text-status-negative">Gagal muat</span>
              <span v-else class="text-[11px] text-ink-muted">Kosong</span>
            </div>
            <label class="cursor-pointer rounded-xl border border-hairline bg-surface px-3.5 py-2 text-xs font-semibold text-ink hover:bg-canvas">
              {{ uploadingKind === 'signature' ? 'Mengunggah...' : 'Upload TTD' }}
              <input type="file" accept="image/png,image/jpeg,image/webp" class="sr-only" @change="(e) => handleMediaUpload(e, 'signature')" />
            </label>
          </div>
        </div>
      </div>

      <!-- Live Kop Surat & Signature Preview -->
      <div class="rounded-2xl border border-hairline bg-surface p-5 shadow-sm">
        <p class="text-[11px] font-bold uppercase tracking-wider text-ink-muted mb-3">
          Pratinjau Langsung Kop &amp; TTD
        </p>
        <div
          class="rounded-sm border border-hairline bg-white p-4 text-black shadow-sm"
          style="font-family: 'Times New Roman', Times, serif;"
        >
          <div class="flex items-center gap-2.5 border-b-[3px] border-double border-black pb-2">
            <img
              v-if="!logoLoadError"
              :src="school?.logo_url || '/images/tut-wuri.png'"
              alt="Preview Logo"
              class="h-11 w-11 shrink-0 object-contain"
            />
            <div class="flex-1 text-center leading-tight">
              <p class="text-[8px] font-bold uppercase tracking-wide">
                {{ form.kop_header_1 || 'PEMERINTAH KABUPATEN / YAYASAN' }}
              </p>
              <p class="text-[8px] font-bold uppercase tracking-wide">
                {{ form.kop_header_2 || 'DINAS PENDIDIKAN' }}
              </p>
              <p class="mt-0.5 text-[11px] font-extrabold uppercase">
                {{ form.name || 'NAMA SEKOLAH / INSTANSI' }}
              </p>
              <p v-if="form.address" class="mt-0.5 text-[7px] leading-snug">
                {{ form.address }}
              </p>
              <p v-if="form.npsn" class="text-[7px]">NPSN: {{ form.npsn }}</p>
            </div>
          </div>

          <div class="mt-4 flex justify-end">
            <div class="w-36 text-[7.5px] leading-snug">
              <p>Kepala Sekolah / Pimpinan,</p>
              <div class="my-1 flex h-9 items-center">
                <img
                  v-if="school?.signature_url && !signatureLoadError"
                  :src="school.signature_url"
                  alt="Preview Tanda Tangan"
                  class="max-h-9 object-contain"
                />
                <span v-else class="text-[7px] italic text-stone-400">(Belum ada TTD)</span>
              </div>
              <p class="font-bold underline underline-offset-2">
                {{ form.principal_name || 'Nama Kepala Sekolah' }}
              </p>
              <p v-if="form.principal_nip" class="text-[7px]">NIP. {{ form.principal_nip }}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
