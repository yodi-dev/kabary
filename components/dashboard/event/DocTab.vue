<script setup lang="ts">
import { Eye, Save } from 'lucide-vue-next'
import {
  DOC_TEMPLATE_HEADINGS,
  resolveDocumentNumber,
  type DocTemplateKey
} from '~/utils/eventPresets'

const props = defineProps<{
  eventId: string
  evt: Record<string, any>
  school: Record<string, any> | null
  students: Record<string, any>[]
  portalForm: Record<string, any>
  sklForm: Record<string, any>
}>()

const emit = defineEmits<{
  notify: [msg: string, type?: 'success' | 'error']
  refresh: []
}>()

const docNumberPreview = computed(() =>
  resolveDocumentNumber({
    eventDocFormat: props.sklForm.doc_number_format,
    rowOrder: 1
  }) || 'Belum diatur'
)

const docNumberPreview2 = computed(() =>
  resolveDocumentNumber({
    eventDocFormat: props.sklForm.doc_number_format,
    rowOrder: 2
  }) || 'Belum diatur'
)

const previewDocHeading = computed(() => {
  const key = (props.sklForm.doc_template || 'SKL') as DocTemplateKey
  return DOC_TEMPLATE_HEADINGS[key] || DOC_TEMPLATE_HEADINGS.SKL
})

function applyDocNumberPreset(pattern: string) {
  props.sklForm.doc_number_format = pattern
}

const firstDocStudent = computed(() =>
  props.students.find((s) => ['LULUS', 'DITERIMA', 'LOLOS', 'TERDAFTAR'].includes((s.status || '').toUpperCase()))
)

const savingSkl = ref(false)
async function saveSklSettings() {
  savingSkl.value = true
  try {
    await $fetch('/api/dashboard/school', {
      method: 'PUT',
      body: {
        name: props.sklForm.schoolName,
        npsn: props.sklForm.npsn,
        kabupaten: props.sklForm.kabupaten,
        address: props.sklForm.address,
        kop_header_1: props.sklForm.kop_header_1,
        kop_header_2: props.sklForm.kop_header_2,
        principal_name: props.sklForm.principal_name,
        principal_nip: props.sklForm.principal_nip
      }
    })
    await $fetch(`/api/dashboard/events/${props.eventId}`, {
      method: 'PUT',
      body: {
        ...props.portalForm,
        doc_template: props.sklForm.doc_template,
        doc_number_format: props.sklForm.doc_number_format,
        skl_number_format: props.sklForm.doc_number_format,
        skl_issue_place_date: props.sklForm.skl_issue_place_date,
        skl_intro_text: props.sklForm.skl_intro_text
      }
    })
    emit('notify', 'Kop surat & pengaturan dokumen resmi berhasil disimpan.')
    emit('refresh')
  } catch (err: any) {
    emit('notify', err?.data?.statusMessage || 'Gagal menyimpan kop surat dokumen.', 'error')
  } finally {
    savingSkl.value = false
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
    emit('notify', `${kind === 'logo' ? 'Logo sekolah' : 'Tanda tangan Kepsek'} berhasil diunggah.`)
    emit('refresh')
  } catch (err: any) {
    emit('notify', err?.data?.statusMessage || err?.message || 'Gagal mengunggah gambar.', 'error')
  } finally {
    uploadingKind.value = null
    input.value = ''
  }
}
</script>

<template>
  <div class="grid gap-6 lg:grid-cols-3">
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
        <div class="mt-2 rounded-xl border border-hairline bg-canvas p-3 text-xs space-y-2">
          <div class="flex flex-wrap items-center gap-1.5">
            <span class="font-semibold text-ink-muted">Pilih cepat:</span>
            <button
              type="button"
              class="rounded-md border border-hairline bg-surface px-2 py-1 text-[11px] font-semibold text-ink hover:border-primary hover:bg-primary-soft hover:text-primary transition"
              @click="applyDocNumberPreset('421.2/{NO_URUT}/SKL/VI/2026')"
            >
              Otomatis per Siswa ({NO_URUT})
            </button>
            <button
              type="button"
              class="rounded-md border border-hairline bg-surface px-2 py-1 text-[11px] font-semibold text-ink hover:border-primary hover:bg-primary-soft hover:text-primary transition"
              @click="applyDocNumberPreset('421.2/108/SKL/VI/2026')"
            >
              Kolektif (Sama Semua)
            </button>
          </div>
          <p class="text-[11px] leading-relaxed text-ink-muted">
            Gunakan placeholder <code>{NO_URUT}</code> agar nomor bertambah otomatis (001, 002, dst.). Jika kolom <code>Nomor Surat</code> di Excel diisi, nilai dari Excel akan diprioritaskan.
          </p>
          <div class="flex flex-wrap gap-x-5 gap-y-1 border-t border-hairline pt-2 font-mono text-[11px] text-ink">
            <span>#1: <strong>{{ docNumberPreview }}</strong></span>
            <span>#2: <strong>{{ docNumberPreview2 }}</strong></span>
          </div>
        </div>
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
                {{ sklForm.kop_header_1 || 'PEMERINTAH KABUPATEN / YAYASAN' }}
              </p>
              <p class="text-[8px] font-bold uppercase tracking-wide">
                {{ sklForm.kop_header_2 || 'DINAS PENDIDIKAN' }}
              </p>
              <p class="mt-0.5 text-[11px] font-extrabold uppercase">
                {{ sklForm.schoolName || 'NAMA SEKOLAH / INSTANSI' }}
              </p>
              <p v-if="sklForm.address" class="mt-0.5 text-[7px] leading-snug">
                {{ sklForm.address }}
              </p>
              <p v-if="sklForm.npsn" class="text-[7px]">NPSN: {{ sklForm.npsn }}</p>
            </div>
          </div>

          <div class="mt-2.5 text-center">
            <p class="text-[9px] font-bold uppercase underline underline-offset-2">
              {{ previewDocHeading }}
            </p>
            <p class="mt-0.5 text-[7.5px]">Nomor: {{ docNumberPreview }}</p>
          </div>

          <div class="mt-4 flex justify-end">
            <div class="w-36 text-[7.5px] leading-snug">
              <p>{{ sklForm.skl_issue_place_date || 'Tempat, Tanggal Terbit' }}</p>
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
                {{ sklForm.principal_name || 'Nama Kepala Sekolah' }}
              </p>
              <p v-if="sklForm.principal_nip" class="text-[7px]">NIP. {{ sklForm.principal_nip }}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
