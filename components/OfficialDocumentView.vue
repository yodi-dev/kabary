<script setup lang="ts">
import { Printer, ShieldCheck, ArrowLeft, Loader2 } from 'lucide-vue-next'
import { formatIndonesianBirthDate } from '~/utils/timezone'

const route = useRoute()
const token = computed(() => String(route.params.token || ''))
const preview = computed(() => (typeof route.query.preview === 'string' ? route.query.preview : ''))

const { data: doc, pending, error } = await useFetch(() => `/api/public/doc/${token.value}`, {
  query: computed(() => (preview.value ? { preview: preview.value } : {}))
})

const logoFailed = ref(false)
watch(() => doc.value?.school?.logoUrl, () => {
  logoFailed.value = false
})

const qrDataUri = computed(() => {
  const svg = doc.value?.qrSvg
  if (!svg) return ''
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(String(svg))}`
})

const backToPortalUrl = computed(() => {
  if (!doc.value?.event?.slug) return '/'
  const base = `/s/${doc.value.event.slug}`
  return preview.value ? `${base}?preview=${encodeURIComponent(preview.value)}` : base
})

function triggerPrint() {
  window.print()
}

useSeoMeta({
  title: () =>
    doc.value
      ? `${doc.value.event.docHeading} - ${doc.value.student.name} | ${doc.value.school.name}`
      : 'Dokumen Resmi | Kabary by Awanbeo',
  robots: 'noindex, nofollow'
})
</script>

<template>
  <div class="min-h-screen bg-canvas py-8 px-4 print:bg-white print:p-0">
    <!-- Floating Action Bar (hidden on print) -->
    <div class="no-print mx-auto mb-6 flex max-w-[210mm] flex-wrap items-center justify-between gap-3 rounded-2xl border border-hairline bg-surface px-5 py-3.5 shadow-sm">
      <div class="flex items-center gap-3">
        <NuxtLink
          v-if="doc"
          :to="backToPortalUrl"
          class="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-muted hover:text-primary"
        >
          <ArrowLeft class="h-4 w-4" />
          <span>Kembali ke Portal</span>
        </NuxtLink>
        <span v-if="doc" class="text-xs text-hairline">|</span>
        <NuxtLink
          v-if="doc"
          :to="`/verify/${token}`"
          target="_blank"
          rel="noopener noreferrer"
          class="inline-flex items-center gap-1.5 text-xs font-semibold text-secondary hover:underline"
        >
          <ShieldCheck class="h-4 w-4" />
          <span>Halaman Verifikasi QR</span>
        </NuxtLink>
      </div>

      <button
        v-if="doc"
        type="button"
        class="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover transition shadow-sm"
        @click="triggerPrint"
      >
        <Printer class="h-4 w-4" />
        <span>Cetak / Simpan PDF (A4)</span>
      </button>
    </div>

    <!-- Loading State -->
    <div v-if="pending && !doc" class="mx-auto max-w-md rounded-2xl border border-hairline bg-surface p-10 text-center shadow-sm">
      <Loader2 class="mx-auto h-7 w-7 animate-spin text-primary" aria-hidden="true" />
      <p class="mt-3 text-sm font-medium text-ink-muted">Memuat dokumen resmi...</p>
    </div>

    <!-- Error State -->
    <div v-else-if="error" class="mx-auto max-w-md rounded-2xl border border-hairline bg-surface p-8 text-center shadow-sm">
      <h1 class="font-serif text-xl font-bold text-ink">Dokumen Tidak Dapat Diakses</h1>
      <p class="mt-2 text-sm text-ink-muted">
        {{ error?.data?.statusMessage || 'Dokumen resmi tidak ditemukan atau belum dirilis.' }}
      </p>
      <NuxtLink
        to="/"
        class="mt-5 inline-flex min-h-[42px] items-center justify-center rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-white hover:bg-primary-hover"
      >
        Kembali ke Beranda
      </NuxtLink>
    </div>

    <!-- Official A4 Sheet -->
    <article
      v-else-if="doc"
      class="mx-auto max-w-[210mm] rounded-sm border border-hairline bg-white p-5 sm:p-12 text-black shadow-xl print:max-w-none print:border-0 print:shadow-none print:p-0"
      style="font-family: 'Times New Roman', Times, serif;"
    >
      <!-- Kop Surat -->
      <header class="flex items-center gap-3 sm:gap-4 border-b-[3px] border-double border-black pb-3">
        <img
          :src="logoFailed ? '/images/tut-wuri.png' : (doc.school.logoUrl || '/images/tut-wuri.png')"
          :alt="doc.school.name"
          class="h-14 w-14 sm:h-20 sm:w-20 object-contain shrink-0"
          @error="logoFailed = true"
        />
        <div class="flex-1 text-center leading-tight">
          <p class="text-[11px] sm:text-sm font-bold uppercase tracking-wide">{{ doc.school.kopHeader1 }}</p>
          <p class="text-[11px] sm:text-sm font-bold uppercase tracking-wide">{{ doc.school.kopHeader2 }}</p>
          <h1 class="mt-0.5 text-sm sm:text-xl font-extrabold uppercase tracking-wide">{{ doc.school.name }}</h1>
          <p v-if="doc.school.address" class="mt-0.5 text-xs">{{ doc.school.address }}</p>
          <p v-if="doc.school.npsn" class="text-[11px]">NPSN: {{ doc.school.npsn }}</p>
        </div>
      </header>

      <!-- Title -->
      <div class="mt-5 print:mt-3 text-center">
        <h2 class="text-base font-bold uppercase underline underline-offset-4">
          {{ doc.event.docHeading }}
        </h2>
        <p class="mt-1 text-xs">Nomor: {{ doc.event.docNumber }}</p>
      </div>

      <!-- Intro -->
      <p class="mt-5 print:mt-3 text-sm leading-relaxed text-justify">
        {{ doc.event.sklIntroText }}
      </p>

      <!-- Biodata -->
      <table class="mt-3.5 w-full text-xs sm:text-sm print:text-sm">
        <tbody>
          <tr>
            <td class="w-32 sm:w-44 py-0.5 print:w-44">Nama Lengkap</td>
            <td class="w-4 py-0.5">:</td>
            <td class="py-0.5 font-bold uppercase">{{ doc.student.name }}</td>
          </tr>
          <tr v-if="doc.student.birthDate">
            <td class="py-0.5">Tempat, Tanggal Lahir</td>
            <td class="py-0.5">:</td>
            <td class="py-0.5">
              {{ doc.student.birthPlace ? `${doc.student.birthPlace}, ` : '' }}{{ formatIndonesianBirthDate(doc.student.birthDate) }}
            </td>
          </tr>
          <tr>
            <td class="py-0.5">{{ doc.event.primaryKeyLabel }}</td>
            <td class="py-0.5">:</td>
            <td class="py-0.5 font-mono">{{ doc.student.nisn }}</td>
          </tr>
          <tr v-if="doc.student.className">
            <td class="py-0.5">Kelas / Kelompok</td>
            <td class="py-0.5">:</td>
            <td class="py-0.5">{{ doc.student.className }}</td>
          </tr>
          <tr v-if="doc.student.examNumber">
            <td class="py-0.5">Nomor Peserta</td>
            <td class="py-0.5">:</td>
            <td class="py-0.5">{{ doc.student.examNumber }}</td>
          </tr>
          <tr>
            <td class="py-0.5">Tahun Ajaran</td>
            <td class="py-0.5">:</td>
            <td class="py-0.5">{{ doc.event.academicYear }}</td>
          </tr>
          <tr v-for="(val, key) in doc.student.extraFields || {}" :key="key">
            <td class="py-0.5">{{ key }}</td>
            <td class="py-0.5">:</td>
            <td class="py-0.5">{{ val }}</td>
          </tr>
        </tbody>
      </table>

      <!-- Decision Box -->
      <div class="my-4 print:my-2.5 border-2 border-black py-2 print:py-1.5 text-center">
        <p class="text-xs">{{ doc.event.docDecisionLead }}</p>
        <p class="mt-0.5 text-2xl font-extrabold tracking-widest uppercase">{{ doc.student.status }}</p>
      </div>

      <!-- Grades Table -->
      <div v-if="doc.student.grades && doc.student.grades.length > 0" class="mt-3.5">
        <p class="mb-1.5 text-xs font-bold uppercase">Daftar Nilai / Evaluasi:</p>
        <table class="w-full border-collapse border border-black text-xs">
          <thead>
            <tr class="bg-stone-100">
              <th class="border border-black px-2 py-1 w-10 text-center">No</th>
              <th class="border border-black px-2.5 py-1 text-left">Mata Pelajaran / Komponen</th>
              <th class="border border-black px-2.5 py-1 w-24 text-center">Nilai</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(g, idx) in doc.student.grades" :key="g.subject">
              <td class="border border-black px-2 py-0.5 text-center">{{ idx + 1 }}</td>
              <td class="border border-black px-2.5 py-0.5">{{ g.subject }}</td>
              <td class="border border-black px-2.5 py-0.5 text-center font-semibold">{{ g.score }}</td>
            </tr>
            <tr v-if="doc.student.averageScore !== null" class="bg-stone-50 font-bold">
              <td colspan="2" class="border border-black px-2.5 py-1 text-right">Rata-rata Nilai</td>
              <td class="border border-black px-2.5 py-1 text-center">{{ doc.student.averageScore }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <p class="mt-4 print:mt-3 text-sm leading-relaxed text-justify">
        {{ doc.event.docClosingText }}
      </p>

      <!-- Dual Validation Footer (QR + Principal Signature) -->
      <div class="mt-6 print:mt-4 flex flex-col items-start gap-6 sm:flex-row sm:items-end sm:justify-between print:flex-row print:items-end print:justify-between break-inside-avoid">
        <!-- QR Verification -->
        <div class="flex items-center gap-3">
          <div class="shrink-0 border border-stone-300 p-1 bg-white">
            <img
              v-if="qrDataUri"
              :src="qrDataUri"
              alt="QR Code Verifikasi Dokumen"
              class="h-24 w-24 print:h-20 print:w-20"
            />
          </div>
          <div class="text-[10px] leading-snug text-stone-700 max-w-[190px]">
            <p class="font-bold text-black">Dokumen Terverifikasi Digital</p>
            <p v-if="doc.isWhiteLabel">
              Pindai QR Code untuk memeriksa keaslian dokumen secara digital.
            </p>
            <p v-else>
              Pindai QR Code untuk memeriksa keaslian dokumen di sistem Kabary by Awanbeo.
            </p>
          </div>
        </div>

        <!-- Principal Signature -->
        <div class="w-full sm:w-60 print:w-60 text-sm leading-snug shrink-0">
          <p>{{ doc.event.sklIssuePlaceDate }}</p>
          <p>Kepala Sekolah / Pimpinan,</p>
          <div class="my-1.5 flex h-14 items-center">
            <img
              v-if="doc.school.signatureUrl"
              :src="doc.school.signatureUrl"
              alt="Tanda Tangan"
              class="max-h-14 object-contain"
            />
          </div>
          <p class="font-bold underline underline-offset-2">{{ doc.school.principalName }}</p>
          <p v-if="doc.school.principalNip" class="text-xs">NIP. {{ doc.school.principalNip }}</p>
        </div>
      </div>

      <!-- Starter Document Footer (omitted for Pro & White-Label) -->
      <footer
        v-if="!doc.isPro && !doc.isWhiteLabel"
        class="mt-6 border-t border-stone-300 pt-2 text-center text-[10px] text-stone-600"
      >
        Dokumen diterbitkan secara digital · Powered by <strong>Kabary by Awanbeo</strong>
      </footer>
    </article>
  </div>
</template>
