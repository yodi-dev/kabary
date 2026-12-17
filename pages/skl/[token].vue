<script setup lang="ts">
import { Printer, ShieldCheck, ArrowLeft } from 'lucide-vue-next'
import { formatIndonesianBirthDate } from '~/utils/timezone'

const route = useRoute()
const token = computed(() => String(route.params.token || ''))
const preview = computed(() => (typeof route.query.preview === 'string' ? route.query.preview : ''))

const { data: skl, error } = await useFetch(() => `/api/public/skl/${token.value}`, {
  query: computed(() => (preview.value ? { preview: preview.value } : {}))
})

function triggerPrint() {
  window.print()
}

useHead({
  title: computed(() =>
    skl.value ? `SKL - ${skl.value.student.name} | ${skl.value.school.name}` : 'Surat Keterangan Lulus'
  )
})
</script>

<template>
  <div class="min-h-screen bg-stone-200 py-8 px-4 print:bg-white print:p-0">
    <!-- Floating Action Bar (hidden on print) -->
    <div class="no-print mx-auto mb-6 flex max-w-[210mm] flex-wrap items-center justify-between gap-3 rounded-2xl border border-hairline bg-white px-5 py-3.5 shadow-sm">
      <div class="flex items-center gap-3">
        <NuxtLink
          v-if="skl"
          :to="`/s/${skl.event.slug}`"
          class="inline-flex items-center gap-1.5 text-xs font-semibold text-navy-700 hover:text-navy-950"
        >
          <ArrowLeft class="h-4 w-4" />
          <span>Kembali ke Portal</span>
        </NuxtLink>
        <span v-if="skl" class="text-xs text-navy-400">|</span>
        <NuxtLink
          v-if="skl"
          :to="`/verify/${token}`"
          target="_blank"
          class="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:underline"
        >
          <ShieldCheck class="h-4 w-4" />
          <span>Halaman Verifikasi QR</span>
        </NuxtLink>
      </div>

      <button
        v-if="skl"
        type="button"
        class="inline-flex items-center gap-2 rounded-xl bg-navy-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-navy-800 transition shadow-sm"
        @click="triggerPrint"
      >
        <Printer class="h-4 w-4" />
        <span>Cetak / Simpan PDF (A4)</span>
      </button>
    </div>

    <!-- Error State -->
    <div v-if="error" class="mx-auto max-w-md rounded-2xl bg-white p-8 text-center shadow">
      <h1 class="font-serif text-xl font-bold text-navy-950">SKL Tidak Dapat Diakses</h1>
      <p class="mt-2 text-sm text-navy-600">
        {{ error?.data?.statusMessage || 'Dokumen SKL tidak ditemukan atau belum dirilis.' }}
      </p>
    </div>

    <!-- Official A4 Sheet -->
    <article
      v-else-if="skl"
      class="mx-auto max-w-[210mm] bg-white p-10 sm:p-14 text-black shadow-xl print:shadow-none print:p-0"
      style="font-family: 'Times New Roman', Times, serif;"
    >
      <!-- Kop Surat -->
      <header class="flex items-center gap-4 border-b-[3px] border-double border-black pb-3">
        <img
          :src="skl.school.logoUrl || '/images/tut-wuri.png'"
          :alt="skl.school.name"
          class="h-20 w-20 object-contain shrink-0"
        />
        <div class="flex-1 text-center leading-tight">
          <p class="text-sm font-bold uppercase tracking-wide">{{ skl.school.kopHeader1 }}</p>
          <p class="text-sm font-bold uppercase tracking-wide">{{ skl.school.kopHeader2 }}</p>
          <h1 class="mt-0.5 text-xl font-extrabold uppercase tracking-wide">{{ skl.school.name }}</h1>
          <p v-if="skl.school.address" class="mt-0.5 text-xs">{{ skl.school.address }}</p>
          <p v-if="skl.school.npsn" class="text-[11px]">NPSN: {{ skl.school.npsn }}</p>
        </div>
      </header>

      <!-- Title -->
      <div class="mt-6 text-center">
        <h2 class="text-base font-bold uppercase underline underline-offset-4">
          SURAT KETERANGAN LULUS
        </h2>
        <p class="mt-1 text-xs">Nomor: {{ skl.event.sklNumberFormat }}</p>
      </div>

      <!-- Intro -->
      <p class="mt-6 text-sm leading-relaxed text-justify">
        {{ skl.event.sklIntroText }}
      </p>

      <!-- Biodata -->
      <table class="mt-4 w-full text-sm">
        <tbody>
          <tr>
            <td class="w-44 py-1">Nama Peserta Didik</td>
            <td class="w-4 py-1">:</td>
            <td class="py-1 font-bold uppercase">{{ skl.student.name }}</td>
          </tr>
          <tr>
            <td class="py-1">Tempat, Tanggal Lahir</td>
            <td class="py-1">:</td>
            <td class="py-1">
              {{ skl.student.birthPlace ? `${skl.student.birthPlace}, ` : '' }}{{ formatIndonesianBirthDate(skl.student.birthDate) }}
            </td>
          </tr>
          <tr>
            <td class="py-1">NISN</td>
            <td class="py-1">:</td>
            <td class="py-1">{{ skl.student.nisn }}</td>
          </tr>
          <tr v-if="skl.student.className">
            <td class="py-1">Kelas</td>
            <td class="py-1">:</td>
            <td class="py-1">{{ skl.student.className }}</td>
          </tr>
          <tr v-if="skl.student.examNumber">
            <td class="py-1">Nomor Peserta Ujian</td>
            <td class="py-1">:</td>
            <td class="py-1">{{ skl.student.examNumber }}</td>
          </tr>
          <tr>
            <td class="py-1">Tahun Ajaran</td>
            <td class="py-1">:</td>
            <td class="py-1">{{ skl.event.academicYear }}</td>
          </tr>
        </tbody>
      </table>

      <!-- Decision Box -->
      <div class="my-5 border-2 border-black py-2.5 text-center">
        <p class="text-xs uppercase tracking-wider">Berdasarkan hasil rapat dewan guru, peserta didik tersebut dinyatakan:</p>
        <p class="mt-1 text-2xl font-extrabold tracking-widest">LULUS</p>
      </div>

      <!-- Grades Table -->
      <div v-if="skl.student.grades && skl.student.grades.length > 0" class="mt-4">
        <p class="mb-2 text-xs font-bold uppercase">Daftar Nilai Mata Pelajaran:</p>
        <table class="w-full border-collapse border border-black text-xs">
          <thead>
            <tr class="bg-stone-100">
              <th class="border border-black px-2.5 py-1.5 w-10 text-center">No</th>
              <th class="border border-black px-3 py-1.5 text-left">Mata Pelajaran</th>
              <th class="border border-black px-3 py-1.5 w-24 text-center">Nilai</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(g, idx) in skl.student.grades" :key="g.subject">
              <td class="border border-black px-2.5 py-1 text-center">{{ idx + 1 }}</td>
              <td class="border border-black px-3 py-1">{{ g.subject }}</td>
              <td class="border border-black px-3 py-1 text-center font-semibold">{{ g.score }}</td>
            </tr>
            <tr v-if="skl.student.averageScore !== null" class="bg-stone-50 font-bold">
              <td colspan="2" class="border border-black px-3 py-1.5 text-right">Rata-rata Nilai</td>
              <td class="border border-black px-3 py-1.5 text-center">{{ skl.student.averageScore }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <p class="mt-5 text-sm leading-relaxed text-justify">
        Surat Keterangan Lulus ini berlaku sebagai pengganti sementara ijazah asli sampai diterbitkannya ijazah resmi.
      </p>

      <!-- Signature & QR Footer -->
      <div class="mt-8 flex items-end justify-between gap-6">
        <!-- QR Verification -->
        <div class="flex items-center gap-3">
          <div class="border border-stone-300 p-1 bg-white" v-html="skl.qrSvg" />
          <div class="text-[10px] leading-snug text-stone-700 max-w-[190px]">
            <p class="font-bold text-black">Dokumen Terverifikasi Digital</p>
            <p>Pindai QR Code ini untuk memvalidasi keaslian SKL melalui sistem Kabary by Awanbeo.</p>
          </div>
        </div>

        <!-- Principal Signature -->
        <div class="w-64 text-sm leading-snug">
          <p>{{ skl.event.sklIssuePlaceDate }}</p>
          <p>Kepala Sekolah,</p>
          <div class="my-2 flex h-16 items-center">
            <img
              v-if="skl.school.signatureUrl"
              :src="skl.school.signatureUrl"
              alt="Tanda Tangan Kepala Sekolah"
              class="max-h-16 object-contain"
            />
          </div>
          <p class="font-bold underline underline-offset-2">{{ skl.school.principalName }}</p>
          <p v-if="skl.school.principalNip" class="text-xs">NIP. {{ skl.school.principalNip }}</p>
        </div>
      </div>
    </article>
  </div>
</template>
