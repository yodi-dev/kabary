<script setup lang="ts">
import { ShieldCheck, XCircle, ExternalLink } from 'lucide-vue-next'

const route = useRoute()
const token = computed(() => String(route.params.token || ''))

const { data, error } = await useFetch(() => `/api/public/verify/${token.value}`)

useSeoMeta({
  title: 'Verifikasi Keaslian Dokumen | Kabary by Awanbeo',
  robots: 'noindex, nofollow'
})
</script>

<template>
  <div class="min-h-screen bg-canvas flex flex-col items-center justify-center px-4 py-12 text-ink">
    <div class="w-full max-w-md rounded-3xl border border-hairline border-t-4 border-t-accent bg-surface p-6 sm:p-7 shadow-[0_8px_24px_-8px_rgba(15,37,43,0.08)]">
      <div class="mb-5 flex items-center justify-between border-b border-hairline pb-4">
        <div class="flex items-center gap-2.5">
          <BrandMark :size="30" />
          <div>
            <p class="text-[11px] font-semibold uppercase tracking-wider text-secondary">Verifikasi Digital</p>
            <p class="text-sm font-bold text-ink">Kabary by Awanbeo</p>
          </div>
        </div>
      </div>

      <div v-if="error" class="text-center py-4">
        <div class="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-status-negative-bg text-status-negative">
          <XCircle class="h-8 w-8" />
        </div>
        <h1 class="mt-4 font-serif text-2xl font-medium text-ink">Dokumen Tidak Valid</h1>
        <p class="mt-2 text-sm text-ink-muted leading-relaxed">
          QR Code atau token verifikasi dokumen tidak ditemukan di sistem resmi Kabary.
        </p>
      </div>

      <div v-else-if="data">
        <div class="flex items-center gap-3 rounded-2xl border border-status-positive-border bg-status-positive-bg p-4 text-status-positive">
          <ShieldCheck class="h-8 w-8 shrink-0" />
          <div>
            <p class="text-[11px] font-bold uppercase tracking-wider">Dokumen Sah &amp; Terdaftar</p>
            <h1 class="text-base font-bold text-ink">{{ data.document.docHeading }}</h1>
          </div>
        </div>

        <div class="mt-5 flex items-center gap-3 border-b border-hairline pb-4">
          <img
            :src="data.school.logoUrl || '/images/tut-wuri.png'"
            :alt="data.school.name"
            class="h-12 w-12 object-contain shrink-0"
          />
          <div>
            <p class="text-sm font-bold text-ink">{{ data.school.name }}</p>
            <p class="text-xs text-ink-muted">
              {{ data.school.kabupaten || '' }} {{ data.school.npsn ? `· NPSN ${data.school.npsn}` : '' }}
            </p>
          </div>
        </div>

        <dl class="mt-4 space-y-2.5 text-sm">
          <div class="flex justify-between gap-4">
            <dt class="text-ink-muted">Nama Peserta</dt>
            <dd class="font-bold text-ink text-right">{{ data.student.name }}</dd>
          </div>
          <div class="flex justify-between gap-4">
            <dt class="text-ink-muted">{{ data.document.primaryKeyLabel || 'NISN' }}</dt>
            <dd class="font-mono font-semibold text-ink">{{ data.student.nisn }}</dd>
          </div>
          <div v-if="data.student.className" class="flex justify-between gap-4">
            <dt class="text-ink-muted">Kelas / Kelompok</dt>
            <dd class="text-ink">{{ data.student.className }}</dd>
          </div>
          <div class="flex justify-between gap-4">
            <dt class="text-ink-muted">Status</dt>
            <dd class="font-bold text-status-positive">{{ data.student.status }}</dd>
          </div>
          <div class="flex justify-between gap-4">
            <dt class="text-ink-muted">Nomor Surat</dt>
            <dd class="font-mono text-xs text-ink text-right">{{ data.document.docNumber }}</dd>
          </div>
          <div class="flex justify-between gap-4">
            <dt class="text-ink-muted">Tahun Ajaran</dt>
            <dd class="text-ink">{{ data.document.academicYear }}</dd>
          </div>
          <div class="flex justify-between gap-4">
            <dt class="text-ink-muted">Diperiksa pada</dt>
            <dd class="text-xs text-ink-muted text-right">{{ data.verifiedAtLocal }}</dd>
          </div>
        </dl>

        <div class="mt-6 border-t border-hairline pt-4 text-center">
          <NuxtLink
            :to="`/s/${data.document.portalSlug}`"
            class="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
          >
            <span>Buka Portal {{ data.school.name }}</span>
            <ExternalLink class="h-3.5 w-3.5" />
          </NuxtLink>
        </div>
      </div>
    </div>
  </div>
</template>
