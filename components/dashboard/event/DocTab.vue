<script setup lang="ts">
import { Eye, Save } from 'lucide-vue-next'
import { resolveDocumentNumber } from '~/utils/eventPresets'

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
    emit('notify', `${kind === 'logo' ? 'Logo sekolah' : 'Tanda tangan Kepsek'} berhasil diunggah.`)
    emit('refresh')
  } catch (err: any) {
    emit('notify', err?.data?.statusMessage || 'Gagal mengunggah gambar.', 'error')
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
</template>
