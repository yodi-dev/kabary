<script setup lang="ts">
import { ArrowLeft, Printer, ShieldCheck } from 'lucide-vue-next'

const { data: receipt, error } = await useFetch('/api/dashboard/receipt')
if (error.value?.statusCode === 401) {
  await navigateTo('/login')
}

function triggerPrint() {
  window.print()
}

useSeoMeta({
  title: () =>
    receipt.value
      ? `Kwitansi SPJ BOS ${receipt.value.receiptNumber} | Kabary by Awanbeo`
      : 'Kwitansi SPJ BOS | Kabary by Awanbeo',
  robots: 'noindex, nofollow'
})
</script>

<template>
  <div class="min-h-screen bg-canvas py-8 px-4 print:bg-white print:p-0 text-ink">
    <!-- Action Bar -->
    <div class="no-print mx-auto mb-6 flex max-w-[210mm] flex-wrap items-center justify-between gap-3 rounded-2xl border border-hairline bg-surface px-5 py-3.5 shadow-sm">
      <NuxtLink
        to="/dashboard"
        class="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-muted hover:text-primary"
      >
        <ArrowLeft class="h-4 w-4" />
        <span>Kembali ke Dashboard</span>
      </NuxtLink>

      <button
        v-if="receipt"
        type="button"
        class="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover transition"
        @click="triggerPrint"
      >
        <Printer class="h-4 w-4" />
        <span>Cetak / Simpan PDF Kwitansi</span>
      </button>
    </div>

    <!-- Error / Non-Pro -->
    <div v-if="error" class="mx-auto max-w-md rounded-2xl border border-hairline bg-surface p-8 text-center shadow-sm">
      <h1 class="font-serif text-xl font-bold text-ink">Kwitansi Belum Tersedia</h1>
      <p class="mt-2 text-sm text-ink-muted">
        {{ error?.data?.statusMessage || 'Kwitansi SPJ BOS hanya tersedia untuk akun Paket Pro Sekolah.' }}
      </p>
      <NuxtLink
        to="/dashboard"
        class="mt-5 inline-flex min-h-[42px] items-center justify-center rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-white hover:bg-primary-hover"
      >
        Kembali ke Dashboard
      </NuxtLink>
    </div>

    <!-- Printable Receipt -->
    <article
      v-else-if="receipt"
      class="mx-auto max-w-[210mm] rounded-sm border border-hairline bg-white p-8 sm:p-12 text-ink shadow-xl print:max-w-none print:border-0 print:shadow-none print:p-6"
    >
      <header class="flex items-center justify-between border-b-2 border-primary pb-5">
        <div class="flex items-center gap-3">
          <BrandMark :size="40" />
          <div>
            <p class="font-serif text-xl font-semibold text-ink">Kabary by Awanbeo</p>
            <p class="text-xs text-ink-muted">Platform Portal Pengumuman Resmi &amp; Dokumen Digital Sekolah</p>
          </div>
        </div>
        <div class="text-right">
          <p class="text-xs font-bold uppercase tracking-widest text-accent">KWITANSI PEMBAYARAN</p>
          <p class="mt-0.5 font-mono text-sm font-bold text-ink">{{ receipt.receiptNumber }}</p>
        </div>
      </header>

      <div class="mt-6 rounded-xl border border-hairline bg-canvas p-5">
        <dl class="space-y-3 text-sm">
          <div class="grid grid-cols-3 gap-2">
            <dt class="font-semibold text-ink-muted">Telah Terima Dari</dt>
            <dd class="col-span-2 font-bold text-ink">
              {{ receipt.school.name }}
              <span v-if="receipt.school.npsn" class="font-mono font-normal text-xs text-ink-muted">
                (NPSN: {{ receipt.school.npsn }})
              </span>
            </dd>
          </div>
          <div v-if="receipt.school.address || receipt.school.kabupaten" class="grid grid-cols-3 gap-2">
            <dt class="font-semibold text-ink-muted">Alamat Instansi</dt>
            <dd class="col-span-2 text-ink">
              {{ receipt.school.address || receipt.school.kabupaten }}
            </dd>
          </div>
          <div class="grid grid-cols-3 gap-2">
            <dt class="font-semibold text-ink-muted">Uang Sejumlah</dt>
            <dd class="col-span-2 font-serif italic font-semibold text-ink">
              # {{ receipt.amountWords }} #
            </dd>
          </div>
          <div class="grid grid-cols-3 gap-2">
            <dt class="font-semibold text-ink-muted">Untuk Pembayaran</dt>
            <dd class="col-span-2 text-ink leading-relaxed">
              {{ receipt.description }}
            </dd>
          </div>
        </dl>
      </div>

      <div class="mt-6 flex flex-wrap items-center justify-between gap-4 border-y border-hairline py-4">
        <div>
          <p class="text-xs font-semibold uppercase tracking-wider text-ink-muted">Total Pembayaran (Lunas)</p>
          <p class="mt-1 font-mono text-2xl font-extrabold text-primary tabular-nums">
            {{ receipt.amountFormatted }},-
          </p>
        </div>
        <div class="inline-flex items-center gap-2 rounded-full border border-status-positive-border bg-status-positive-bg px-4 py-1.5 text-xs font-bold text-status-positive">
          <ShieldCheck class="h-4 w-4" />
          <span>LUNAS · LISENSI PERMANEN</span>
        </div>
      </div>

      <div class="mt-8 flex items-end justify-between gap-6">
        <div class="text-xs text-ink-muted max-w-xs space-y-1">
          <p class="font-semibold text-ink">Catatan SPJ Dana BOS:</p>
          <p>
            Kwitansi ini diterbitkan secara sah oleh sistem Kabary by Awanbeo sebagai bukti pembayaran layanan digital sekolah.
          </p>
        </div>
        <div class="w-60 text-sm text-ink">
          <p>Indonesia, {{ receipt.activatedAtLocal }}</p>
          <p class="font-semibold">Penerima,</p>
          <div class="my-4 inline-flex items-center gap-1.5 rounded-lg border border-accent/40 bg-accent-soft px-3 py-1.5 text-xs font-bold text-accent">
            <ShieldCheck class="h-4 w-4" />
            <span>TERVERIFIKASI AWANBEO</span>
          </div>
          <p class="font-bold underline underline-offset-2">Tim Kabary by Awanbeo</p>
          <p class="text-xs text-ink-muted">kabary.awanbeo.my.id</p>
        </div>
      </div>
    </article>
  </div>
</template>
