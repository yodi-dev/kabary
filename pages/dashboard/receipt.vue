<script setup lang="ts">
import { ArrowLeft, Loader2, Printer, ShieldCheck } from 'lucide-vue-next'

const { data: receipt, pending, error } = await useFetch('/api/dashboard/receipt')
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

    <!-- Loading State -->
    <div v-if="pending && !receipt" class="mx-auto max-w-md rounded-2xl border border-hairline bg-surface p-10 text-center shadow-sm">
      <Loader2 class="mx-auto h-7 w-7 animate-spin text-primary" aria-hidden="true" />
      <p class="mt-3 text-sm font-medium text-ink-muted">Memuat kwitansi SPJ BOS...</p>
    </div>

    <!-- Error / Non-Pro -->
    <div v-else-if="error" class="mx-auto max-w-md rounded-2xl border border-hairline bg-surface p-8 text-center shadow-sm">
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

    <!-- Printable SPJ BOS Receipt (A4) -->
    <article
      v-else-if="receipt"
      class="mx-auto max-w-[210mm] rounded-sm border border-hairline bg-white p-7 sm:p-12 text-black shadow-xl print:max-w-none print:border-0 print:shadow-none print:p-0"
    >
      <!-- Header -->
      <header class="flex flex-col gap-4 border-b-[3px] border-double border-ink pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div class="flex items-center gap-3.5">
          <BrandMark :size="44" />
          <div>
            <p class="font-serif text-2xl font-bold leading-tight text-ink">Kabary by Awanbeo</p>
            <p class="text-xs text-ink-muted">Platform Portal Pengumuman Resmi &amp; Dokumen Digital Sekolah</p>
            <p class="mt-0.5 font-mono text-[11px] text-ink-muted">kabary.awanbeo.my.id · Awanbeo Digital</p>
          </div>
        </div>
        <div class="sm:text-right">
          <p class="text-xs font-bold uppercase tracking-widest text-accent">KWITANSI PEMBAYARAN RESMI</p>
          <p class="mt-1 font-mono text-sm font-bold text-ink">{{ receipt.receiptNumber }}</p>
          <p class="mt-0.5 text-xs text-ink-muted">Tanggal: {{ receipt.activatedAtLocal }}</p>
        </div>
      </header>

      <!-- Payer & Terbilang -->
      <section class="mt-6 space-y-4">
        <div class="grid gap-4 sm:grid-cols-2 rounded-xl border border-hairline bg-canvas p-5 text-sm print:bg-white print:border-black/40">
          <div>
            <p class="text-[11px] font-bold uppercase tracking-wider text-ink-muted">Telah Terima Dari</p>
            <p class="mt-1 text-base font-bold text-ink">{{ receipt.school.name }}</p>
            <p v-if="receipt.school.npsn" class="font-mono text-xs text-ink-muted">NPSN: {{ receipt.school.npsn }}</p>
            <p v-if="receipt.school.address || receipt.school.kabupaten" class="mt-1 text-xs text-ink-muted">
              {{ receipt.school.address || receipt.school.kabupaten }}
            </p>
          </div>
          <div class="sm:border-l sm:border-hairline sm:pl-4 print:border-black/30">
            <p class="text-[11px] font-bold uppercase tracking-wider text-ink-muted">Uang Sejumlah (Terbilang)</p>
            <div class="mt-1.5 rounded-lg border-2 border-dashed border-primary/40 bg-surface px-3.5 py-2.5 font-serif italic font-semibold text-ink print:border-black">
              # {{ receipt.amountWords }} #
            </div>
          </div>
        </div>

        <!-- Itemized Table -->
        <div class="overflow-x-auto">
          <table class="w-full border-collapse border border-ink/40 text-xs sm:text-sm print:border-black">
            <thead>
              <tr class="bg-canvas text-ink print:bg-stone-100">
                <th class="border border-ink/40 px-3 py-2 w-10 text-center print:border-black">No</th>
                <th class="border border-ink/40 px-3 py-2 text-left print:border-black">Uraian Pembayaran / Layanan</th>
                <th class="border border-ink/40 px-3 py-2 w-28 text-center print:border-black">Masa Berlaku</th>
                <th class="border border-ink/40 px-3 py-2 w-14 text-center print:border-black">Qty</th>
                <th class="border border-ink/40 px-3 py-2 w-32 text-right print:border-black">Jumlah</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td class="border border-ink/40 px-3 py-3 text-center print:border-black">1</td>
                <td class="border border-ink/40 px-3 py-3 leading-relaxed print:border-black">
                  <p class="font-bold text-ink">Aktivasi Lisensi Paket Pro Sekolah</p>
                  <p class="mt-0.5 text-xs text-ink-muted print:text-black">
                    Portal pengumuman kelulusan, SPMB/PPDB, pembagian kelas &amp; cetak dokumen resmi A4 ber-QR Code tanpa batas (Fair Use).
                  </p>
                </td>
                <td class="border border-ink/40 px-3 py-3 text-center font-semibold print:border-black">Permanen</td>
                <td class="border border-ink/40 px-3 py-3 text-center tabular-nums print:border-black">1</td>
                <td class="border border-ink/40 px-3 py-3 text-right font-mono font-semibold tabular-nums print:border-black">
                  {{ receipt.amountFormatted }},-
                </td>
              </tr>
            </tbody>
            <tfoot>
              <tr class="bg-canvas font-bold print:bg-stone-100">
                <td colspan="4" class="border border-ink/40 px-3 py-2.5 text-right uppercase tracking-wide print:border-black">
                  Total Pembayaran (Lunas)
                </td>
                <td class="border border-ink/40 px-3 py-2.5 text-right font-mono text-base text-primary tabular-nums print:border-black print:text-black">
                  {{ receipt.amountFormatted }},-
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        <!-- Status Strip -->
        <div class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-status-positive-border bg-status-positive-bg px-4 py-2.5 text-xs print:border-black print:bg-white">
          <p class="font-medium text-ink">
            <strong>Catatan SPJ Dana BOS:</strong> Kwitansi ini sah sebagai bukti pembayaran layanan digital sekolah.
          </p>
          <span class="inline-flex items-center gap-1.5 font-bold text-status-positive print:text-black">
            <ShieldCheck class="h-4 w-4" />
            <span>LUNAS · LISENSI PERMANEN</span>
          </span>
        </div>
      </section>

      <!-- Dual Signature Block (SPJ BOS Archive) -->
      <section class="mt-10 grid gap-8 sm:grid-cols-2 break-inside-avoid text-sm text-ink">
        <div class="text-center sm:text-left">
          <p class="text-xs text-ink-muted print:text-black">Mengetahui,</p>
          <p class="font-semibold">Kepala Sekolah / Bendahara BOS,</p>
          <div class="h-20" />
          <div class="mx-auto sm:mx-0 w-56 border-b border-ink/60 print:border-black" />
          <p class="mt-1.5 text-xs text-ink-muted print:text-black">
            {{ receipt.school.principalName || 'Nama & NIP (Opsional untuk arsip SPJ)' }}
          </p>
        </div>

        <div class="text-center sm:text-right">
          <p class="text-xs text-ink-muted print:text-black">Indonesia, {{ receipt.activatedAtLocal }}</p>
          <p class="font-semibold">Penerima,</p>
          <div class="my-4 inline-flex items-center gap-1.5 rounded-lg border border-amber-800/30 bg-accent-soft px-3.5 py-2 text-xs font-bold text-amber-800 print:border-black print:bg-white print:text-black">
            <ShieldCheck class="h-4 w-4" />
            <span>TERVERIFIKASI AWANBEO</span>
          </div>
          <p class="font-bold underline underline-offset-2">Tim Kabary by Awanbeo</p>
          <p class="text-xs text-ink-muted print:text-black">kabary.awanbeo.my.id</p>
        </div>
      </section>

      <footer class="mt-10 border-t border-hairline pt-3 text-center text-[10px] text-ink-muted print:border-black/40 print:text-black">
        Dicetak dari sistem resmi Kabary by Awanbeo · No. Kwitansi: <span class="font-mono">{{ receipt.receiptNumber }}</span>
      </footer>
    </article>
  </div>
</template>
