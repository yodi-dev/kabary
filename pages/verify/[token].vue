<script setup lang="ts">
import { ShieldCheck, XCircle, ExternalLink, Loader2, ArrowLeft } from 'lucide-vue-next'

const route = useRoute()
const token = computed(() => String(route.params.token || ''))

const { data, pending, error } = await useFetch(() => `/api/public/verify/${token.value}`)

const logoFailed = ref(false)
watch(() => data.value?.school?.logoUrl, () => {
  logoFailed.value = false
})

function statusColorClass(status: string) {
  const upper = (status || '').toUpperCase()
  if (['LULUS', 'DITERIMA', 'LOLOS', 'TERDAFTAR'].includes(upper)) return 'text-status-positive'
  if (['DITUNDA', 'CADANGAN', 'VERIFIKASI'].includes(upper)) return 'text-amber-800'
  return 'text-status-negative'
}

useSeoMeta({
  title: 'Verifikasi Keaslian Dokumen | Kabary by Awanbeo',
  robots: 'noindex, nofollow'
})
</script>

<template>
  <div class="min-h-screen bg-canvas flex flex-col items-center justify-center px-4 py-12 text-ink">
    <div class="w-full max-w-md rounded-3xl border border-hairline border-t-4 border-t-accent bg-surface p-6 sm:p-7 shadow-[0_8px_24px_-8px_rgba(15,37,43,0.08)]">
      <div class="mb-5 flex items-center justify-between gap-3 border-b border-hairline pb-4">
        <NuxtLink to="/" class="flex items-center gap-2.5 group">
          <BrandMark :size="30" class="transition-transform duration-200 group-hover:scale-105" />
          <div>
            <p class="text-[11px] font-semibold uppercase tracking-wider text-secondary">Verifikasi Digital</p>
            <p class="text-sm font-bold text-ink group-hover:text-primary transition-colors">Kabary by Awanbeo</p>
          </div>
        </NuxtLink>

        <NuxtLink
          to="/"
          class="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-xl border border-hairline bg-canvas px-3 py-1.5 text-xs font-semibold text-ink hover:border-primary/40 hover:bg-primary-soft hover:text-primary transition"
        >
          <ArrowLeft class="h-3.5 w-3.5" aria-hidden="true" />
          <span>Beranda</span>
        </NuxtLink>
      </div>

      <div v-if="pending && !data" class="text-center py-8">
        <Loader2 class="mx-auto h-7 w-7 animate-spin text-primary" aria-hidden="true" />
        <p class="mt-3 text-sm font-medium text-ink-muted">Memverifikasi keaslian dokumen...</p>
      </div>

      <div v-else-if="error" class="text-center py-4">
        <div class="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-status-negative-bg text-status-negative">
          <XCircle class="h-8 w-8" />
        </div>
        <h1 class="mt-4 font-serif text-2xl font-medium text-ink">Dokumen Tidak Valid</h1>
        <p class="mt-2 text-sm text-ink-muted leading-relaxed">
          QR Code atau token verifikasi dokumen tidak ditemukan di sistem resmi Kabary.
        </p>
        <NuxtLink
          to="/"
          class="mt-6 inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-white hover:bg-primary-hover transition"
        >
          <ArrowLeft class="h-3.5 w-3.5" />
          <span>Kembali ke Beranda</span>
        </NuxtLink>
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
            :src="logoFailed ? '/images/tut-wuri.png' : (data.school.logoUrl || '/images/tut-wuri.png')"
            :alt="data.school.name"
            class="h-12 w-12 object-contain shrink-0"
            @error="logoFailed = true"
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
            <dd :class="statusColorClass(data.student.status)" class="font-bold">{{ data.student.status }}</dd>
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

        <div class="mt-6 flex flex-col gap-2.5 border-t border-hairline pt-4 sm:flex-row sm:items-center sm:justify-between">
          <NuxtLink
            to="/"
            class="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-hairline bg-canvas px-3.5 py-2 text-xs font-semibold text-ink hover:border-primary/40 hover:bg-primary-soft hover:text-primary transition"
          >
            <ArrowLeft class="h-3.5 w-3.5" aria-hidden="true" />
            <span>Kembali ke Beranda</span>
          </NuxtLink>
          <NuxtLink
            :to="`/s/${data.document.portalSlug}`"
            class="inline-flex min-h-[40px] items-center justify-center gap-1.5 text-xs font-semibold text-primary hover:underline"
          >
            <span>Buka Portal {{ data.school.name }}</span>
            <ExternalLink class="h-3.5 w-3.5" />
          </NuxtLink>
        </div>
      </div>
    </div>
  </div>
</template>
