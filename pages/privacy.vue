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
        <div class="inline-flex items-center gap-2 rounded-full bg-primary-soft px-3.5 py-1 text-xs font-semibold text-primary">
          <ShieldCheck class="h-4 w-4" />
          <span>Kepatuhan Perlindungan Data Pribadi (UU PDP)</span>
        </div>

        <h1 class="font-serif text-3xl font-medium text-ink">Kebijakan Privasi Kabary by Awanbeo</h1>
        <p class="text-sm text-ink-muted">Terakhir diperbarui: 18 Desember 2026</p>

        <section class="space-y-2 text-sm leading-relaxed text-ink">
          <h2 class="text-base font-bold">1. Prinsip Anti-Bocor Data Peserta</h2>
          <p class="text-ink-muted">
            Kabary tidak pernah mengirimkan daftar seluruh siswa/peserta ke browser publik sebagai JSON atau file terbuka. Pengecekan hasil pengumuman diproses di server dan hanya mengembalikan tepat satu data peserta apabila kunci primer dan kunci sekunder yang dimasukkan cocok.
          </p>
        </section>

        <section class="space-y-2 text-sm leading-relaxed text-ink">
          <h2 class="text-base font-bold">2. Data yang Dikelola oleh Instansi</h2>
          <p class="text-ink-muted">
            Operator sekolah atau instansi bertindak sebagai pengendali data peserta (NISN/ID Peserta, Nama, Tanggal Lahir/PIN, status kelulusan, dan nilai). Kabary menyimpan data tersebut di infrastruktur terenkripsi Cloudflare D1 dan R2 hanya untuk keperluan penyajian pengumuman resmi dan verifikasi dokumen QR.
          </p>
        </section>

        <section class="space-y-2 text-sm leading-relaxed text-ink">
          <h2 class="text-base font-bold">3. Hak Penghapusan Data (Purge UU PDP)</h2>
          <p class="text-ink-muted">
            Setelah masa pengumuman berakhir, operator sekolah dapat menghapus seluruh data peserta secara permanen melalui tombol <strong>Bersihkan Data (UU PDP)</strong> di dashboard event.
          </p>
        </section>

        <section class="space-y-2 text-sm leading-relaxed text-ink">
          <h2 class="text-base font-bold">4. Keamanan Akses &amp; Kata Sandi</h2>
          <p class="text-ink-muted">
            Kata sandi operator disimpan menggunakan PBKDF2-SHA256 dan sesi login menggunakan cookie <code>HttpOnly</code> bertanda tangan HMAC-SHA256. Pemulihan kata sandi menggunakan token sekali pakai berdurasi 30 menit.
          </p>
        </section>
      </div>
    </main>
  </div>
</template>
