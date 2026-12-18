<script setup lang="ts">
import { ArrowLeft, FileText } from 'lucide-vue-next'

const config = useRuntimeConfig()
const appUrl = String(config.public.appUrl || 'https://kabary.awanbeo.my.id').replace(/\/+$/, '')

useSeoMeta({
  title: 'Syarat & Ketentuan Layanan | Kabary by Awanbeo',
  description:
    'Syarat dan ketentuan penggunaan platform portal pengumuman resmi dan dokumen digital Kabary by Awanbeo.',
  robots: 'index, follow',
  ogTitle: 'Syarat & Ketentuan Layanan | Kabary by Awanbeo',
  ogDescription:
    'Ketentuan penggunaan paket Starter gratis dan lisensi permanen Pro Sekolah Kabary by Awanbeo.',
  ogType: 'website',
  ogUrl: `${appUrl}/terms`,
  ogImage: `${appUrl}/images/og-kabary.png`
})

useHead({
  link: [{ rel: 'canonical', href: `${appUrl}/terms` }]
})
</script>

<template>
  <div class="min-h-screen bg-canvas text-ink">
    <header class="border-b border-hairline bg-surface">
      <div class="mx-auto flex max-w-4xl items-center justify-between px-4 py-4 sm:px-6">
        <NuxtLink to="/" class="flex items-center gap-2.5">
          <BrandMark :size="32" />
          <span class="font-bold text-ink">Kabary <span class="font-normal text-ink-muted">by Awanbeo</span></span>
        </NuxtLink>
        <NuxtLink to="/" class="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline">
          <ArrowLeft class="h-4 w-4" />
          <span>Kembali ke Beranda</span>
        </NuxtLink>
      </div>
    </header>

    <main class="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <div class="rounded-3xl border border-hairline bg-surface p-7 sm:p-10 shadow-sm space-y-6">
        <div class="inline-flex items-center gap-2 rounded-full bg-accent-soft px-3.5 py-1 text-xs font-semibold text-accent">
          <FileText class="h-4 w-4" />
          <span>Ketentuan Penggunaan Platform</span>
        </div>

        <h1 class="font-serif text-3xl font-medium text-ink">Syarat &amp; Ketentuan Layanan Kabary</h1>
        <p class="text-sm text-ink-muted">Terakhir diperbarui: 18 Desember 2026</p>

        <section class="space-y-2 text-sm leading-relaxed text-ink">
          <h2 class="text-base font-bold">1. Ruang Lingkup Layanan</h2>
          <p class="text-ink-muted">
            Kabary by Awanbeo adalah platform self-service bagi sekolah, madrasah, lembaga, dan panitia untuk mempublikasikan pengumuman kelulusan, SPMB/PPDB, pembagian kelas, serta menerbitkan dokumen resmi A4 ber-QR Code.
          </p>
        </section>

        <section class="space-y-2 text-sm leading-relaxed text-ink">
          <h2 class="text-base font-bold">2. Paket Starter &amp; Pro Sekolah</h2>
          <p class="text-ink-muted">
            <strong>Paket Starter</strong> gratis selamanya untuk maksimal 1 event aktif dan 50 peserta per event, sudah termasuk cetak PDF A4 + QR Code dengan footer <em>Powered by Kabary · Awanbeo</em>. <strong>Paket Pro Sekolah</strong> (Rp 299.000 sekali bayar permanen per akun instansi) membuka batas event dan peserta sesuai ketentuan penggunaan wajar (Fair Use) serta menyertakan kwitansi resmi SPJ BOS.
          </p>
        </section>

        <section class="space-y-2 text-sm leading-relaxed text-ink">
          <h2 class="text-base font-bold">3. Keabsahan Data &amp; Dokumen</h2>
          <p class="text-ink-muted">
            Instansi pengguna bertanggung jawab penuh atas kebenaran data peserta, jadwal rilis pengumuman, nomor surat, serta keabsahan pejabat penandatangan yang diunggah ke dalam sistem.
          </p>
        </section>
      </div>
    </main>
  </div>
</template>
