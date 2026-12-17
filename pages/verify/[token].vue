<script setup lang="ts">
import { ShieldCheck, XCircle, ExternalLink } from 'lucide-vue-next'

const route = useRoute()
const token = computed(() => String(route.params.token || ''))

const { data, error } = await useFetch(() => `/api/public/verify/${token.value}`)

useHead({
  title: 'Verifikasi Keaslian SKL | Kabary by Awanbeo'
})
</script>

<template>
  <div class="min-h-screen bg-canvas flex flex-col items-center justify-center px-4 py-12">
    <div class="w-full max-w-md rounded-3xl border border-hairline bg-white p-7 shadow-lg">
      <div v-if="error" class="text-center">
        <div class="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-600">
          <XCircle class="h-8 w-8" />
        </div>
        <h1 class="mt-4 font-serif text-2xl font-medium text-navy-950">Dokumen Tidak Valid</h1>
        <p class="mt-2 text-sm text-navy-600">
          QR Code atau token verifikasi SKL tidak ditemukan di sistem resmi Kabary.
        </p>
      </div>

      <div v-else-if="data">
        <div class="flex items-center gap-3 rounded-2xl bg-emerald-50 p-4 text-emerald-900">
          <ShieldCheck class="h-8 w-8 text-emerald-600 shrink-0" />
          <div>
            <p class="text-xs font-bold uppercase tracking-wider text-emerald-700">Dokumen Sah &amp; Terdaftar</p>
            <h1 class="text-base font-bold">SKL Terverifikasi Resmi</h1>
          </div>
        </div>

        <div class="mt-5 flex items-center gap-3 border-b border-hairline pb-4">
          <img
            :src="data.school.logoUrl || '/images/tut-wuri.png'"
            :alt="data.school.name"
            class="h-12 w-12 object-contain"
          />
          <div>
            <p class="text-sm font-bold text-navy-950">{{ data.school.name }}</p>
            <p class="text-xs text-navy-500">
              {{ data.school.kabupaten || '' }} {{ data.school.npsn ? `· NPSN ${data.school.npsn}` : '' }}
            </p>
          </div>
        </div>

        <dl class="mt-4 space-y-2.5 text-sm">
          <div class="flex justify-between gap-4">
            <dt class="text-navy-500">Nama Siswa</dt>
            <dd class="font-bold text-navy-950 text-right">{{ data.student.name }}</dd>
          </div>
          <div class="flex justify-between gap-4">
            <dt class="text-navy-500">NISN</dt>
            <dd class="font-mono font-semibold text-navy-900">{{ data.student.nisn }}</dd>
          </div>
          <div v-if="data.student.className" class="flex justify-between gap-4">
            <dt class="text-navy-500">Kelas</dt>
            <dd class="text-navy-900">{{ data.student.className }}</dd>
          </div>
          <div class="flex justify-between gap-4">
            <dt class="text-navy-500">Status</dt>
            <dd class="font-bold text-emerald-700">{{ data.student.status }}</dd>
          </div>
          <div class="flex justify-between gap-4">
            <dt class="text-navy-500">Nomor Surat</dt>
            <dd class="font-mono text-xs text-navy-800 text-right">{{ data.document.sklNumber }}</dd>
          </div>
          <div class="flex justify-between gap-4">
            <dt class="text-navy-500">Tahun Ajaran</dt>
            <dd class="text-navy-900">{{ data.document.academicYear }}</dd>
          </div>
        </dl>

        <div class="mt-6 border-t border-hairline pt-4 text-center">
          <NuxtLink
            :to="`/s/${data.document.portalSlug}`"
            class="inline-flex items-center gap-1.5 text-xs font-semibold text-navy-700 hover:underline"
          >
            <span>Buka Portal {{ data.school.name }}</span>
            <ExternalLink class="h-3.5 w-3.5" />
          </NuxtLink>
        </div>
      </div>
    </div>
  </div>
</template>
