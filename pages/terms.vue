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
  <div class="min-h-screen bg-canvas text-ink flex flex-col">
    <header class="sticky top-0 z-20 border-b border-hairline bg-surface/95 backdrop-blur-md">
      <div class="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <NuxtLink to="/" class="flex items-center gap-2.5">
          <BrandMark :size="32" />
          <span class="font-bold text-ink">Kabary <span class="font-normal text-ink-muted">by Awanbeo</span></span>
        </NuxtLink>
        <nav aria-label="Navigasi dokumen legal" class="flex items-center gap-2">
          <NuxtLink
            to="/privacy"
            class="inline-flex min-h-[38px] items-center rounded-xl border border-hairline bg-surface px-3 py-1.5 text-xs font-semibold text-ink-muted hover:text-primary"
          >
            Privasi
          </NuxtLink>
          <NuxtLink
            to="/terms"
            class="inline-flex min-h-[38px] items-center rounded-xl bg-accent-soft px-3 py-1.5 text-xs font-bold text-accent"
          >
            Syarat &amp; Ketentuan
          </NuxtLink>
          <NuxtLink
            to="/"
            class="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-hairline bg-surface px-3 py-1.5 text-xs font-semibold text-ink hover:bg-canvas"
          >
            <ArrowLeft class="h-3.5 w-3.5" />
            <span class="hidden sm:inline">Beranda</span>
          </NuxtLink>
        </nav>
      </div>
    </header>

    <main class="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6">
      <div class="rounded-3xl border border-hairline bg-surface p-6 sm:p-10 shadow-sm space-y-6">
        <div class="inline-flex items-center gap-2 rounded-full bg-accent-soft px-3.5 py-1 text-xs font-semibold text-accent">
          <FileText class="h-4 w-4" />
          <span>Ketentuan Penggunaan Platform</span>
        </div>

        <div>
          <h1 class="font-serif text-3xl font-medium text-ink">Syarat &amp; Ketentuan Layanan Kabary</h1>
          <p class="mt-1.5 text-sm text-ink-muted">Terakhir diperbarui: 18 Desember 2026</p>
        </div>

        <!-- Quick Jump TOC -->
        <nav aria-label="Daftar isi syarat dan ketentuan" class="rounded-2xl border border-hairline bg-canvas p-4">
          <p class="text-[11px] font-bold uppercase tracking-wider text-ink-muted mb-2">Daftar Isi</p>
          <div class="flex flex-wrap gap-2 text-xs">
            <a href="#ketentuan-1" class="rounded-lg border border-hairline bg-surface px-2.5 py-1 font-medium text-ink hover:border-primary hover:text-primary transition">1. Ruang Lingkup</a>
            <a href="#ketentuan-2" class="rounded-lg border border-hairline bg-surface px-2.5 py-1 font-medium text-ink hover:border-primary hover:text-primary transition">2. Paket &amp; Lisensi</a>
            <a href="#ketentuan-3" class="rounded-lg border border-hairline bg-surface px-2.5 py-1 font-medium text-ink hover:border-primary hover:text-primary transition">3. Keabsahan Data</a>
          </div>
        </nav>

        <section id="ketentuan-1" class="scroll-mt-24 space-y-2 text-sm leading-relaxed text-ink">
          <h2 class="text-base font-bold">1. Ruang Lingkup Layanan</h2>
          <p class="text-ink-muted">
            Kabary by Awanbeo adalah platform self-service bagi sekolah, madrasah, lembaga, dan panitia untuk mempublikasikan pengumuman kelulusan, SPMB/PPDB, pembagian kelas, serta menerbitkan dokumen resmi A4 ber-QR Code.
          </p>
        </section>

        <section id="ketentuan-2" class="scroll-mt-24 space-y-2 text-sm leading-relaxed text-ink">
          <h2 class="text-base font-bold">2. Paket Starter &amp; Pro Sekolah</h2>
          <p class="text-ink-muted">
            <strong>Paket Starter</strong> gratis selamanya untuk maksimal 1 event aktif dan 50 peserta per event, sudah termasuk cetak PDF A4 + QR Code dengan footer <em>Powered by Kabary · Awanbeo</em>. <strong>Paket Pro Sekolah</strong> (Rp 299.000 sekali bayar permanen per akun instansi) membuka batas event dan peserta sesuai ketentuan penggunaan wajar (Fair Use) serta menyertakan kwitansi resmi SPJ BOS.
          </p>
        </section>

        <section id="ketentuan-3" class="scroll-mt-24 space-y-2 text-sm leading-relaxed text-ink">
          <h2 class="text-base font-bold">3. Keabsahan Data &amp; Dokumen</h2>
          <p class="text-ink-muted">
            Instansi pengguna bertanggung jawab penuh atas kebenaran data peserta, jadwal rilis pengumuman, nomor surat, serta keabsahan pejabat penandatangan yang diunggah ke dalam sistem.
          </p>
        </section>

        <div class="flex flex-wrap items-center justify-between gap-3 border-t border-hairline pt-6 text-xs">
          <NuxtLink to="/privacy" class="font-semibold text-primary hover:underline">&larr; Baca Kebijakan Privasi</NuxtLink>
          <NuxtLink to="/" class="font-semibold text-ink-muted hover:text-primary">Kembali ke Beranda &rarr;</NuxtLink>
        </div>
      </div>
    </main>

    <footer class="bg-ink py-6 text-white/75">
      <div class="mx-auto flex max-w-4xl flex-col items-center justify-between gap-3 px-4 text-xs sm:flex-row sm:px-6">
        <div class="flex items-center gap-2">
          <BrandMark :size="22" />
          <p>&copy; {{ new Date().getFullYear() }} Kabary by <strong class="text-white">Awanbeo</strong></p>
        </div>
        <div class="flex flex-wrap items-center gap-4">
          <NuxtLink to="/" class="hover:text-white transition">Beranda</NuxtLink>
          <NuxtLink to="/login" class="hover:text-white transition">Masuk Operator</NuxtLink>
          <NuxtLink to="/register" class="hover:text-white transition">Daftar Gratis</NuxtLink>
        </div>
      </div>
    </footer>
  </div>
</template>
