<script setup lang="ts">
import { Eye, Save, Loader2, CheckCircle2, AlertCircle, ExternalLink } from 'lucide-vue-next'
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

const isSchoolKopReady = computed(() =>
  Boolean(props.school?.kop_header_1 && props.school?.principal_name && props.school?.signature_url)
)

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

const savingSkl = ref(false)
async function saveSklSettings() {
  savingSkl.value = true
  try {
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
    emit('notify', 'Pengaturan format dokumen event berhasil disimpan.')
    emit('refresh')
  } catch (err: any) {
    emit('notify', err?.data?.statusMessage || 'Gagal menyimpan pengaturan dokumen.', 'error')
  } finally {
    savingSkl.value = false
  }
}
</script>

<template>
  <div class="grid gap-6 lg:grid-cols-3">
    <!-- Left Column: Event-Specific Document Settings -->
    <form class="lg:col-span-2 rounded-2xl border border-hairline bg-surface p-6 shadow-sm space-y-5" novalidate @submit.prevent="saveSklSettings">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 class="text-lg font-bold text-ink">Format Dokumen &amp; Cetak A4</h2>
          <p class="text-xs text-ink-muted">Pengaturan khusus dokumen resmi untuk event pengumuman ini.</p>
        </div>
        <NuxtLink
          v-if="firstDocStudent"
          :to="`/doc/${firstDocStudent.verify_token}?preview=${evt.preview_token}`"
          target="_blank"
          rel="noopener noreferrer"
          class="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-status-positive px-3.5 py-2 text-xs font-semibold text-white hover:opacity-90"
        >
          <Eye class="h-3.5 w-3.5" />
          <span>Pratinjau Cetak A4</span>
        </NuxtLink>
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
          rows="3"
          placeholder="Yang bertanda tangan di bawah ini Kepala Sekolah menerangkan bahwa..."
          class="mt-1 block w-full rounded-xl border border-hairline bg-surface p-3 text-sm text-ink focus:border-primary focus:outline-none"
        />
      </div>

      <button
        type="submit"
        :disabled="savingSkl"
        :aria-busy="savingSkl"
        class="kb-btn inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60 disabled:cursor-not-allowed"
      >
        <Loader2 v-if="savingSkl" class="h-4 w-4 animate-spin" aria-hidden="true" />
        <Save v-else class="h-4 w-4" aria-hidden="true" />
        <span>{{ savingSkl ? 'Menyimpan...' : 'Simpan Format Dokumen' }}</span>
      </button>
    </form>

    <!-- Right Column: School Profile Status Card + Live Kop & Document Preview -->
    <div class="space-y-6 h-fit">
      <!-- School Profile Status Card -->
      <div class="rounded-2xl border border-hairline bg-surface p-5 shadow-sm space-y-3">
        <div class="flex items-center justify-between gap-2">
          <h3 class="text-xs font-bold uppercase tracking-wider text-ink-muted">
            Profil &amp; Kop Sekolah
          </h3>
          <span
            :class="
              isSchoolKopReady
                ? 'bg-status-positive-bg text-status-positive'
                : 'bg-status-pending-bg text-status-pending'
            "
            class="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold"
          >
            <CheckCircle2 v-if="isSchoolKopReady" class="h-3 w-3" aria-hidden="true" />
            <AlertCircle v-else class="h-3 w-3" aria-hidden="true" />
            <span>{{ isSchoolKopReady ? 'Lengkap' : 'Belum Lengkap' }}</span>
          </span>
        </div>

        <div class="flex items-center gap-3 rounded-xl border border-hairline bg-canvas p-3">
          <div class="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-hairline bg-surface p-1">
            <img
              v-if="!logoLoadError"
              :src="school?.logo_url || '/images/tut-wuri.png'"
              alt="Logo Sekolah"
              class="max-h-9 max-w-9 object-contain"
              @error="logoLoadError = true"
            />
            <span v-else class="text-[9px] text-ink-muted">Logo</span>
          </div>
          <div class="min-w-0">
            <p class="truncate text-xs font-bold text-ink">{{ school?.name || 'Nama Sekolah' }}</p>
            <p class="truncate text-[11px] text-ink-muted">
              {{ school?.principal_name || 'Kepala Sekolah belum diisi' }}
            </p>
          </div>
        </div>

        <p class="text-[11px] leading-relaxed text-ink-muted">
          Menggunakan kop surat, logo, dan tanda tangan dari Profil Sekolah (berlaku untuk semua event).
        </p>

        <NuxtLink
          to="/dashboard?tab=school"
          class="inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-xl border border-hairline bg-canvas px-3 py-2 text-xs font-semibold text-ink hover:bg-primary-soft hover:text-primary transition"
        >
          <span>Ubah Profil &amp; Kop Sekolah</span>
          <ExternalLink class="h-3.5 w-3.5" aria-hidden="true" />
        </NuxtLink>
      </div>

      <!-- Live Kop Surat & Document Preview -->
      <div class="rounded-2xl border border-hairline bg-surface p-5 shadow-sm">
        <p class="text-[11px] font-bold uppercase tracking-wider text-ink-muted mb-3">
          Pratinjau Langsung Kop &amp; Dokumen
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
                {{ school?.kop_header_1 || 'PEMERINTAH KABUPATEN / YAYASAN' }}
              </p>
              <p class="text-[8px] font-bold uppercase tracking-wide">
                {{ school?.kop_header_2 || 'DINAS PENDIDIKAN' }}
              </p>
              <p class="mt-0.5 text-[11px] font-extrabold uppercase">
                {{ school?.name || 'NAMA SEKOLAH / INSTANSI' }}
              </p>
              <p v-if="school?.address" class="mt-0.5 text-[7px] leading-snug">
                {{ school.address }}
              </p>
              <p v-if="school?.npsn" class="text-[7px]">NPSN: {{ school.npsn }}</p>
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
                {{ school?.principal_name || 'Nama Kepala Sekolah' }}
              </p>
              <p v-if="school?.principal_nip" class="text-[7px]">NIP. {{ school.principal_nip }}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
