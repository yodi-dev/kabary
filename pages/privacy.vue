<script setup lang="ts">
import { ArrowLeft, ShieldCheck } from 'lucide-vue-next'

const config = useRuntimeConfig()
const appUrl = String(config.public.appUrl || 'https://kabary.awanbeo.my.id').replace(/\/+$/, '')

useSeoMeta({
  title: 'Kebijakan Privasi & Perlindungan Data (UU PDP) | Kabary by Awanbeo',
  description:
    'Komitmen Kabary by Awanbeo dalam melindungi data peserta didik dan kepatuhan terhadap Undang-Undang Pelindungan Data Pribadi (UU PDP).',
  robots: 'index, follow',
  ogTitle: 'Kebijakan Privasi & Perlindungan Data | Kabary by Awanbeo',
  ogDescription:
    'Komitmen Kabary by Awanbeo terhadap keamanan data siswa, minimalisasi data, dan kepatuhan UU PDP.',
  ogType: 'website',
  ogUrl: `${appUrl}/privacy`,
  ogImage: `${appUrl}/images/og-kabary.png`
})

useHead({
  link: [{ rel: 'canonical', href: `${appUrl}/privacy` }]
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
            class="inline-flex min-h-[38px] items-center rounded-xl bg-primary-soft px-3 py-1.5 text-xs font-bold text-primary"
          >
            Privasi
          </NuxtLink>
          <NuxtLink
            to="/terms"
            class="inline-flex min-h-[38px] items-center rounded-xl border border-hairline bg-surface px-3 py-1.5 text-xs font-semibold text-ink-muted hover:text-primary"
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
        <div class="inline-flex items-center gap-2 rounded-full bg-primary-soft px-3.5 py-1 text-xs font-semibold text-primary">
          <ShieldCheck class="h-4 w-4" />
          <span>Kepatuhan Perlindungan Data Pribadi (UU PDP)</span>
        </div>

        <div>
          <h1 class="font-serif text-3xl font-medium text-ink">Kebijakan Privasi Kabary by Awanbeo</h1>
          <p class="mt-1.5 text-sm text-ink-muted">Terakhir diperbarui: 18 Desember 2026</p>
        </div>

        <!-- Quick Jump TOC -->
        <nav aria-label="Daftar isi kebijakan privasi" class="rounded-2xl border border-hairline bg-canvas p-4">
          <p class="text-[11px] font-bold uppercase tracking-wider text-ink-muted mb-2">Daftar Isi</p>
          <div class="flex flex-wrap gap-2 text-xs">
            <a href="#privasi-1" class="rounded-lg border border-hairline bg-surface px-2.5 py-1 font-medium text-ink hover:border-primary hover:text-primary transition">1. Anti-Bocor Data</a>
            <a href="#privasi-2" class="rounded-lg border border-hairline bg-surface px-2.5 py-1 font-medium text-ink hover:border-primary hover:text-primary transition">2. Data yang Dikelola</a>
            <a href="#privasi-3" class="rounded-lg border border-hairline bg-surface px-2.5 py-1 font-medium text-ink hover:border-primary hover:text-primary transition">3. Penghapusan Massal</a>
            <a href="#privasi-4" class="rounded-lg border border-hairline bg-surface px-2.5 py-1 font-medium text-ink hover:border-primary hover:text-primary transition">4. Keamanan Akses</a>
          </div>
        </nav>

        <section id="privasi-1" class="scroll-mt-24 space-y-2 text-sm leading-relaxed text-ink">
          <h2 class="text-base font-bold">1. Prinsip Anti-Bocor Data Peserta</h2>
          <p class="text-ink-muted">
            Kabary tidak pernah mengirimkan daftar seluruh siswa/peserta ke browser publik sebagai JSON atau file terbuka. Pengecekan hasil pengumuman diproses di server dan hanya mengembalikan tepat satu data peserta apabila kunci primer dan kunci sekunder yang dimasukkan cocok.
          </p>
        </section>

        <section id="privasi-2" class="scroll-mt-24 space-y-2 text-sm leading-relaxed text-ink">
          <h2 class="text-base font-bold">2. Data yang Dikelola oleh Instansi</h2>
          <p class="text-ink-muted">
            Operator sekolah atau instansi bertindak sebagai pengendali data peserta (NISN/ID Peserta, Nama, Tanggal Lahir/PIN, status kelulusan, dan nilai). Kabary menyimpan data tersebut di infrastruktur terenkripsi Cloudflare D1 dan R2 hanya untuk keperluan penyajian pengumuman resmi dan verifikasi dokumen QR.
          </p>
        </section>

        <section id="privasi-3" class="scroll-mt-24 space-y-2 text-sm leading-relaxed text-ink">
          <h2 class="text-base font-bold">3. Hak Penghapusan Data (Purge UU PDP)</h2>
          <p class="text-ink-muted">
            Setelah masa pengumuman berakhir, operator sekolah dapat menghapus seluruh data peserta secara permanen melalui tombol <strong>Bersihkan Data (UU PDP)</strong> di dashboard event.
          </p>
        </section>

        <section id="privasi-4" class="scroll-mt-24 space-y-2 text-sm leading-relaxed text-ink">
          <h2 class="text-base font-bold">4. Keamanan Akses &amp; Kata Sandi</h2>
          <p class="text-ink-muted">
            Kata sandi operator disimpan menggunakan PBKDF2-SHA256 dan sesi login menggunakan cookie <code>HttpOnly</code> bertanda tangan HMAC-SHA256. Pemulihan kata sandi menggunakan token sekali pakai berdurasi 30 menit.
          </p>
        </section>

        <div class="flex flex-wrap items-center justify-between gap-3 border-t border-hairline pt-6 text-xs">
          <NuxtLink to="/" class="font-semibold text-ink-muted hover:text-primary">&larr; Kembali ke Beranda</NuxtLink>
          <NuxtLink to="/terms" class="font-semibold text-primary hover:underline">Baca Syarat &amp; Ketentuan &rarr;</NuxtLink>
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
