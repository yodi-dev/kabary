<script setup lang="ts">
import {
  QrCode,
  CheckCircle2,
  XCircle,
  ArrowRight,
  Check,
  Search,
  AlertTriangle,
  FileDown,
  Clock,
  Menu,
  X,
  ChevronDown
} from 'lucide-vue-next'

const config = useRuntimeConfig()
const freeLimit = config.public.freeStudentLimit || 50
const appUrl = String(config.public.appUrl || 'https://kabary.awanbeo.my.id').replace(/\/+$/, '')
const ogImageUrl = `${appUrl}/images/og-kabary.png`

const FAQ_ITEMS = computed(() => [
  {
    q: 'Apakah Paket Starter benar-benar gratis selamanya?',
    a: `Ya. Paket Starter gratis selamanya untuk 1 event aktif dan maksimal ${freeLimit} peserta per event, termasuk jadwal buka otomatis, import/ekspor Excel, serta cetak dokumen PDF A4 ber-QR Code standar.`
  },
  {
    q: 'Apakah pembayaran Paket Pro Sekolah bisa untuk SPJ Dana BOS?',
    a: 'Bisa. Paket Pro Sekolah seharga Rp 299.000 dibayar sekali untuk permanen (tanpa langganan tahunan) dan dilengkapi kwitansi PDF resmi yang siap dilampirkan untuk laporan SPJ Dana BOS sekolah.'
  },
  {
    q: 'Apakah siswa bisa membuka pengumuman lebih awal dengan memajukan jam HP?',
    a: 'Tidak bisa. Validasi waktu rilis dilakukan langsung di server sesuai zona waktu yang dipilih (WIB, WITA, atau WIT). Sebelum waktu resmi tiba, formulir dan data siswa terkunci sepenuhnya.'
  },
  {
    q: 'Apakah data pribadi dan nilai siswa aman dari kebocoran?',
    a: 'Aman. Pencarian menggunakan verifikasi kunci ganda (mis. NISN + Tanggal Lahir atau PIN Akses) dan server hanya mengembalikan 1 data siswa yang cocok, bukan daftar seluruh siswa. Operator juga bisa membersihkan data peserta setelah acara selesai.'
  },
  {
    q: 'Apakah satu akun bisa dipakai untuk banyak acara dan tahun ajaran berikutnya?',
    a: 'Bisa. Satu akun sekolah dapat mengelola berbagai agenda seperti Kelulusan, SPMB/PPDB, Pembagian Kelas, dan Seleksi Umum. Profil sekolah, kop surat, logo, dan tanda tangan cukup diisi sekali di menu Profil & Kop Sekolah.'
  },
  {
    q: 'Apa perbedaan footer dan teks QR dokumen antara Starter, Pro, dan White-Label?',
    a: 'Paket Starter menampilkan footer "Powered by Kabary by Awanbeo" dan teks verifikasi QR menyebut sistem Kabary by Awanbeo. Paket Pro menghapus footer bawah dokumen agar bersih seperti surat resmi sekolah. Add-on White-Label menghapus footer sekaligus membuat teks QR menjadi netral tanpa nama merek.'
  },
  {
    q: 'Bagaimana cara aktivasi Paket Pro Sekolah?',
    a: 'Setelah mendaftar akun sekolah gratis, klik badge Paket Starter di bagian atas dashboard lalu pilih pesan via WhatsApp untuk mendapatkan QRIS atau nomor rekening resmi Awanbeo. Setelah pembayaran dikonfirmasi, masukkan kode lisensi yang dikirim Admin untuk mengaktifkan Pro secara instan.'
  }
])

useScrollReveal()

useSeoMeta({
  title: 'Kabary by Awanbeo — Portal Pengumuman Resmi & SKL Digital Sekolah',
  description:
    'Bagikan kabar kelulusan, SPMB/PPDB, dan pembagian kelas tanpa antre dan tanpa bocor data. Unggah Excel, kunci jam buka di server, dan terbitkan SKL A4 ber-QR Code.',
  robots: 'index, follow',
  ogTitle: 'Kabary by Awanbeo — Portal Pengumuman Resmi & SKL Digital Sekolah',
  ogDescription:
    'Platform self-service pengumuman kelulusan, SPMB/PPDB, dan pembagian kelas ber-QR Code untuk sekolah di Indonesia.',
  ogType: 'website',
  ogUrl: `${appUrl}/`,
  ogSiteName: 'Kabary by Awanbeo',
  ogLocale: 'id_ID',
  ogImage: ogImageUrl,
  ogImageWidth: 1200,
  ogImageHeight: 630,
  twitterCard: 'summary_large_image',
  twitterTitle: 'Kabary by Awanbeo — Portal Pengumuman Resmi & SKL Digital Sekolah',
  twitterDescription:
    'Bagikan kabar kelulusan, SPMB/PPDB, dan pembagian kelas tanpa antre dan tanpa bocor data.',
  twitterImage: ogImageUrl
})

useHead({
  link: [{ rel: 'canonical', href: `${appUrl}/` }],
  script: [
    {
      type: 'application/ld+json',
      innerHTML: JSON.stringify({
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'Organization',
            name: 'Awanbeo',
            url: 'https://awanbeo.my.id',
            brand: {
              '@type': 'Brand',
              name: 'Kabary by Awanbeo'
            }
          },
          {
            '@type': 'SoftwareApplication',
            name: 'Kabary by Awanbeo',
            applicationCategory: 'EducationalApplication',
            operatingSystem: 'Web',
            url: `${appUrl}/`,
            description:
              'Platform self-service pengumuman kelulusan, SPMB/PPDB, pembagian kelas, dan cetak SKL digital ber-QR Code untuk sekolah di Indonesia.',
            offers: [
              {
                '@type': 'Offer',
                name: 'Starter Sekolah',
                price: '0',
                priceCurrency: 'IDR'
              },
              {
                '@type': 'Offer',
                name: 'Pro Sekolah Permanen',
                price: '299000',
                priceCurrency: 'IDR'
              }
            ]
          },
          {
            '@type': 'FAQPage',
            mainEntity: FAQ_ITEMS.value.map((item) => ({
              '@type': 'Question',
              name: item.q,
              acceptedAnswer: {
                '@type': 'Answer',
                text: item.a
              }
            }))
          }
        ]
      })
    }
  ]
})

// Interactive Simulator State (Figcraft Section 4)
const mobileMenuOpen = ref(false)
const simNisn = ref('0098412573')
const simBirthDate = ref('2011-08-14')
const simError = ref('')

interface SimStudent {
  nisn: string
  name: string
  birthDateDisplay: string
  className: string
  average: string
  status: 'LULUS' | 'DITUNDA'
  grades: { subject: string; score: string }[]
  note: string
}

const SIM_RECORDS: Record<string, SimStudent> = {
  '0098412573': {
    nisn: '0098412573',
    name: 'Nadira Kusuma Putri',
    birthDateDisplay: '14 Agustus 2011',
    className: 'IX-A',
    average: '92,00',
    status: 'LULUS',
    grades: [
      { subject: 'Matematika', score: '92,00' },
      { subject: 'Bahasa Indonesia', score: '94,00' },
      { subject: 'Ilmu Pengetahuan Alam', score: '90,00' }
    ],
    note: 'Selamat atas kelulusan ananda. Silakan unduh Surat Keterangan Lulus (SKL) resmi ber-QR Code di bawah ini untuk keperluan pendaftaran jenjang berikutnya.'
  },
  '0098412574': {
    nisn: '0098412574',
    name: 'Dimas Pratama Putra',
    birthDateDisplay: '14 Agustus 2011',
    className: 'IX-B',
    average: '—',
    status: 'DITUNDA',
    grades: [],
    note: 'Harap menghadap Wali Kelas IX-B atau Panitia Kelulusan untuk penyelesaian administrasi perpustakaan sebelum SKL diterbitkan.'
  }
}

const simMode = ref<'result' | 'countdown'>('result')
const simResult = ref<SimStudent>(SIM_RECORDS['0098412573'])
const simCountdownSec = ref(2 * 86400 + 4 * 3600 + 18 * 60 + 42)
let simTimer: ReturnType<typeof setInterval> | null = null

const simCountdownParts = computed(() => {
  const total = Math.max(0, simCountdownSec.value)
  const days = Math.floor(total / 86400)
  const hours = Math.floor((total % 86400) / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const seconds = total % 60
  return { days, hours, minutes, seconds }
})

onMounted(() => {
  simTimer = setInterval(() => {
    if (simCountdownSec.value > 0) {
      simCountdownSec.value -= 1
    }
  }, 1000)
})

onBeforeUnmount(() => {
  if (simTimer) clearInterval(simTimer)
})

function runSimCheck() {
  simError.value = ''
  const cleanNisn = simNisn.value.trim()
  const match = SIM_RECORDS[cleanNisn]
  if (!match || simBirthDate.value !== '2011-08-14') {
    simError.value = 'Data tidak cocok. Gunakan NISN 0098412573 atau 0098412574 dengan Tanggal Lahir 14/08/2011.'
    return
  }
  simMode.value = 'result'
  simResult.value = match
}

function fillSimPreset(nisn: string) {
  simNisn.value = nisn
  simBirthDate.value = '2011-08-14'
  simError.value = ''
  simMode.value = 'result'
  simResult.value = SIM_RECORDS[nisn]
}

function showSimCountdown() {
  simError.value = ''
  simMode.value = 'countdown'
}
</script>

<template>
  <div class="min-h-screen bg-canvas text-ink overflow-x-clip">
    <!-- Top Navbar (Figcraft Shell/Navbar) -->
    <header class="sticky top-0 z-30 border-b border-hairline bg-canvas/95 backdrop-blur-md">
      <div class="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
        <NuxtLink to="/" class="group flex items-center gap-2.5">
          <BrandMark :size="36" class="transition-transform duration-200 group-hover:scale-105" />
          <div>
            <span class="block text-base font-bold tracking-tight text-ink leading-none">Kabary</span>
            <span class="block text-[11px] font-medium text-ink-muted">by Awanbeo</span>
          </div>
        </NuxtLink>

        <nav aria-label="Navigasi utama" class="hidden items-center gap-7 text-sm font-medium text-ink-muted md:flex">
          <a href="#multi-event" class="kb-nav-link hover:text-primary transition-colors">Multi-Event</a>
          <a href="#alur" class="kb-nav-link hover:text-primary transition-colors">Cara Kerja</a>
          <a href="#demo" class="kb-nav-link hover:text-primary transition-colors">Simulasi Demo</a>
          <a href="#harga" class="kb-nav-link hover:text-primary transition-colors">Harga</a>
          <a href="#faq" class="kb-nav-link hover:text-primary transition-colors">FAQ</a>
        </nav>

        <div class="hidden sm:flex items-center gap-2.5">
          <NuxtLink
            to="/login"
            class="kb-btn inline-flex min-h-[40px] items-center rounded-xl border border-hairline bg-surface px-4 py-2 text-sm font-semibold text-ink hover:bg-primary-soft"
          >
            Masuk Operator
          </NuxtLink>
          <NuxtLink
            to="/register"
            class="kb-btn inline-flex min-h-[40px] items-center rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-hover shadow-sm"
          >
            Buat Portal Gratis
          </NuxtLink>
        </div>

        <button
          type="button"
          class="inline-flex sm:hidden min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-hairline bg-surface text-ink hover:bg-primary-soft"
          :aria-expanded="mobileMenuOpen"
          aria-label="Buka menu navigasi"
          @click="mobileMenuOpen = !mobileMenuOpen"
        >
          <X v-if="mobileMenuOpen" class="h-5 w-5" />
          <Menu v-else class="h-5 w-5" />
        </button>
      </div>

      <!-- Mobile Dropdown Menu -->
      <div
        v-if="mobileMenuOpen"
        class="border-t border-hairline bg-surface px-4 py-4 sm:hidden space-y-3"
      >
        <nav aria-label="Navigasi mobile" class="flex flex-col gap-1 text-sm font-medium text-ink">
          <a href="#multi-event" class="rounded-xl px-3 py-2.5 hover:bg-canvas" @click="mobileMenuOpen = false">Multi-Event</a>
          <a href="#alur" class="rounded-xl px-3 py-2.5 hover:bg-canvas" @click="mobileMenuOpen = false">Cara Kerja</a>
          <a href="#demo" class="rounded-xl px-3 py-2.5 hover:bg-canvas" @click="mobileMenuOpen = false">Simulasi Demo</a>
          <a href="#harga" class="rounded-xl px-3 py-2.5 hover:bg-canvas" @click="mobileMenuOpen = false">Harga</a>
          <a href="#faq" class="rounded-xl px-3 py-2.5 hover:bg-canvas" @click="mobileMenuOpen = false">FAQ</a>
        </nav>
        <div class="grid grid-cols-2 gap-2 border-t border-hairline pt-3">
          <NuxtLink
            to="/login"
            class="inline-flex min-h-[42px] items-center justify-center rounded-xl border border-hairline bg-surface px-3 py-2 text-xs font-semibold text-ink hover:bg-primary-soft"
            @click="mobileMenuOpen = false"
          >
            Masuk Operator
          </NuxtLink>
          <NuxtLink
            to="/register"
            class="inline-flex min-h-[42px] items-center justify-center rounded-xl bg-primary px-3 py-2 text-xs font-semibold text-white hover:bg-primary-hover"
            @click="mobileMenuOpen = false"
          >
            Buat Portal Gratis
          </NuxtLink>
        </div>
      </div>
    </header>

    <!-- 1. Editorial Hero + Sealed SKL A4 Preview -->
    <section class="kb-paper-grid border-b border-hairline">
      <div class="mx-auto max-w-6xl px-4 pt-12 pb-16 sm:px-6 md:pt-16 md:pb-20">
        <div class="grid items-center gap-10 lg:grid-cols-12">
          <!-- Left Column -->
          <div class="min-w-0 lg:col-span-6 kb-enter text-center lg:text-left">
            <div class="inline-flex items-center gap-2 rounded-full border border-status-pending-border bg-accent-soft px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-wider text-accent mb-6">
              <span class="h-2 w-2 shrink-0 rounded-full bg-accent"></span>
              <span>Portal Pengumuman Resmi &amp; SKL Digital</span>
            </div>

            <h1 class="font-serif text-3xl font-semibold tracking-tight text-ink sm:text-5xl md:text-[52px] leading-[1.12] md:leading-[1.08] [text-wrap:balance]">
              Umumkan Kelulusan Resmi, Tanpa Antre.
            </h1>

            <p class="mx-auto mt-5 max-w-lg text-base leading-relaxed text-ink-muted sm:text-lg lg:mx-0 [text-wrap:pretty]">
              Unggah Excel, kunci jam rilis otomatis, dan bagikan SKL ber-QR Code langsung ke HP wali murid.
            </p>

            <div class="mt-8 flex flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:justify-center lg:justify-start">
              <NuxtLink
                to="/register"
                class="group kb-btn inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-white hover:bg-primary-hover shadow-sm"
              >
                <span>Buat Portal Gratis Sekarang</span>
                <ArrowRight class="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
              </NuxtLink>
              <a
                href="#demo"
                class="hidden sm:inline-flex kb-btn min-h-[48px] items-center justify-center gap-2 rounded-xl border border-hairline bg-surface px-6 py-3 text-sm font-semibold text-ink hover:border-primary/40 hover:bg-primary-soft"
              >
                <span>Coba Simulasi Portal</span>
              </a>
            </div>

            <div class="mt-6 flex flex-wrap items-center justify-center lg:justify-start gap-x-5 gap-y-2 text-xs font-medium text-ink-muted">
              <span class="inline-flex items-center gap-1.5">
                <Check class="h-3.5 w-3.5 text-secondary" />
                Gratis hingga {{ freeLimit }} peserta
              </span>
              <span class="inline-flex items-center gap-1.5">
                <Check class="h-3.5 w-3.5 text-secondary" />
                Jam buka terkunci otomatis
              </span>
              <span class="inline-flex items-center gap-1.5">
                <Check class="h-3.5 w-3.5 text-secondary" />
                PDF A4 + QR Verifikasi
              </span>
            </div>
          </div>

          <!-- Right Column: Crisp A4 SKL Mockup + Detached Status Strip -->
          <div class="min-w-0 lg:col-span-6 kb-enter-delay-1">
            <div class="kb-doc-float mx-auto w-full max-w-lg rounded-sm border border-hairline bg-white p-4 sm:p-7 shadow-[0_14px_34px_-12px_rgba(15,37,43,0.14)]">
              <!-- Kop Surat -->
              <div class="flex items-center gap-3 sm:gap-4 border-b-[3px] border-double border-ink pb-3.5">
                <div class="flex h-10 w-10 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-full border-2 border-primary bg-canvas text-primary">
                  <div class="h-5 w-4 sm:h-6 sm:w-5 rounded-sm border border-primary flex items-center justify-center">
                    <span class="h-2 w-2 rounded-full bg-accent"></span>
                  </div>
                </div>
                <div class="min-w-0 flex-1 text-center leading-tight">
                  <p class="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-ink-muted">
                    PEMERINTAH KABUPATEN BANDUNG · DINAS PENDIDIKAN
                  </p>
                  <p class="mt-0.5 font-serif text-xs sm:text-base font-bold uppercase text-ink">
                    SMP NEGERI 1 CONTOH NUSANTARA
                  </p>
                  <p class="mt-0.5 text-[9px] sm:text-[10px] text-ink-muted">
                    NPSN: 20219876 · Jl. Pendidikan No. 12, Kab. Bandung, Jawa Barat
                  </p>
                </div>
              </div>

              <!-- Title -->
              <div class="mt-4 text-center">
                <p class="text-xs font-bold uppercase tracking-wide text-ink">SURAT KETERANGAN LULUS</p>
                <p class="mt-0.5 font-mono text-[10px] text-ink-muted">Nomor: 421.3/018/SKL/2026</p>
              </div>

              <!-- Biodata -->
              <dl class="mt-4 grid grid-cols-3 gap-x-2 gap-y-1 text-[11px]">
                <dt class="text-ink-muted">Nama Peserta</dt>
                <dd class="col-span-2 min-w-0 break-words font-bold text-ink">: NADIRA KUSUMA PUTRI</dd>
                <dt class="text-ink-muted">NISN</dt>
                <dd class="col-span-2 min-w-0 font-mono font-semibold text-ink">: 0098412573</dd>
                <dt class="text-ink-muted">Kelas / TA</dt>
                <dd class="col-span-2 min-w-0 text-ink">: IX-A · Tahun Ajaran 2025/2026</dd>
              </dl>

              <!-- Decision Bar -->
              <div class="mt-4 flex flex-wrap items-center justify-between gap-2.5 rounded-lg border border-status-positive-border bg-status-positive-bg px-3.5 sm:px-4 py-2.5">
                <div>
                  <p class="text-[9px] font-bold uppercase tracking-wider text-status-positive">DINYATAKAN</p>
                  <p class="font-serif text-xl font-bold tracking-wide text-status-positive leading-none mt-0.5">LULUS</p>
                </div>
                <span class="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-status-pending-border bg-accent-soft px-2.5 py-1 text-[10px] font-bold text-accent whitespace-nowrap">
                  <span class="h-1.5 w-1.5 rounded-full bg-accent"></span>
                  SAH · TERVERIFIKASI QR
                </span>
              </div>

              <!-- Mini Grades Table -->
              <div class="mt-4 overflow-hidden rounded-lg border border-hairline text-[11px]">
                <div class="flex justify-between bg-canvas px-3 py-1.5 font-semibold text-ink-muted">
                  <span>Mata Pelajaran</span>
                  <span>Nilai Akhir</span>
                </div>
                <div class="divide-y divide-hairline bg-white">
                  <div class="flex justify-between px-3 py-1.5 transition-colors hover:bg-primary-soft/40">
                    <span>Matematika</span>
                    <span class="font-mono font-semibold tabular-nums">92,00</span>
                  </div>
                  <div class="flex justify-between px-3 py-1.5 transition-colors hover:bg-primary-soft/40">
                    <span>Bahasa Indonesia</span>
                    <span class="font-mono font-semibold tabular-nums">94,00</span>
                  </div>
                  <div class="flex justify-between px-3 py-1.5 transition-colors hover:bg-primary-soft/40">
                    <span>Ilmu Pengetahuan Alam</span>
                    <span class="font-mono font-semibold tabular-nums">90,00</span>
                  </div>
                  <div class="flex justify-between bg-canvas px-3 py-1.5 font-bold text-ink">
                    <span>Rata-rata Nilai Kelulusan</span>
                    <span class="font-mono text-primary tabular-nums">92,00</span>
                  </div>
                </div>
              </div>

              <!-- Footer Signature + QR -->
              <div class="mt-4 flex flex-col items-start justify-between gap-4 pt-2 sm:flex-row sm:items-end">
                <div class="flex min-w-0 items-center gap-2.5">
                  <div class="flex h-11 w-11 shrink-0 items-center justify-center rounded border border-hairline bg-canvas text-ink">
                    <QrCode class="h-8 w-8" />
                  </div>
                  <div class="min-w-0 text-[10px] leading-snug">
                    <p class="font-semibold text-ink">Pindai QR untuk verifikasi keaslian</p>
                    <p class="font-mono text-ink-muted break-all sm:break-normal">kabary.awanbeo.my.id/verify/skl-98a2</p>
                  </div>
                </div>
                <div class="shrink-0 text-left text-[10px] leading-snug text-ink-muted">
                  <p>Bandung, 5 Mei 2026</p>
                  <p>Kepala Sekolah,</p>
                  <svg viewBox="0 0 90 16" class="my-1 h-4 w-20 text-primary" fill="none" aria-hidden="true">
                    <path d="M2 12C15 2 22 14 38 7C50 2 56 13 72 8C78 6 84 9 88 6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
                  </svg>
                  <p class="font-bold text-ink">Drs. H. Ahmad Fauzi, M.Pd.</p>
                  <p class="font-mono text-[9px]">NIP. 19680412 199403 1 008</p>
                </div>
              </div>
            </div>

            <!-- Detached Status Strip -->
            <div class="mx-auto mt-3 flex max-w-lg flex-wrap items-center justify-between gap-2 rounded-xl border border-hairline bg-surface px-4 py-2.5 text-[11px] font-mono shadow-sm transition-all duration-200 hover:border-primary/40 hover:shadow-md">
              <span class="font-semibold text-ink">Jadwal Terkunci · 05 Mei 2026 10:00 WIB</span>
              <span class="font-semibold text-secondary">Anti-Bocor Data · Verifikasi 2 Kunci</span>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- 2. Multi-Event Strip (Enlarged with Editorial SVG Mini-Illustrations) -->
    <section id="multi-event" data-reveal class="kb-reveal border-b border-hairline bg-surface py-16 sm:py-20">
      <div class="mx-auto max-w-6xl px-4 sm:px-6">
        <div class="text-center max-w-2xl mx-auto">
          <p class="text-[11px] font-bold uppercase tracking-widest text-secondary">
            Satu Akun Sekolah, Untuk Sepanjang Tahun Ajaran
          </p>
          <h2 class="mt-2 font-serif text-3xl font-semibold text-ink sm:text-4xl">
            Satu Platform untuk Seluruh Agenda Pengumuman Sekolah
          </h2>
          <p class="mt-2.5 text-sm text-ink-muted">
            Dari kelulusan hingga pembagian kelas — kelola semuanya dari satu dashboard tanpa perlu membuat situs baru setiap acara.
          </p>
        </div>

        <div class="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <!-- Card 1: Kelulusan & SKL -->
          <div class="group kb-card-hover rounded-2xl border border-hairline bg-canvas p-6 hover:bg-surface flex flex-col justify-between">
            <div>
              <div class="mb-4 flex h-28 w-full items-center justify-center overflow-hidden rounded-xl border border-hairline bg-surface p-3">
                <svg viewBox="0 0 220 96" class="h-full w-full transition-transform duration-300 group-hover:scale-[1.03]" fill="none" aria-hidden="true">
                  <rect x="20" y="6" width="180" height="84" rx="4" fill="#FFFFFF" stroke="#E2DDD4" stroke-width="1.5" />
                  <line x1="34" y1="20" x2="136" y2="20" stroke="#0F4C5C" stroke-width="2.5" stroke-linecap="round" />
                  <line x1="34" y1="27" x2="108" y2="27" stroke="#CBD5E1" stroke-width="2" stroke-linecap="round" />
                  <line x1="34" y1="34" x2="186" y2="34" stroke="#0F252B" stroke-width="1.5" />
                  <rect x="34" y="43" width="66" height="16" rx="8" fill="#ECFDF5" stroke="#A7F3D0" />
                  <text x="67" y="54" text-anchor="middle" fill="#047857" font-size="8" font-weight="700" font-family="sans-serif">LULUS</text>
                  <rect x="34" y="66" width="84" height="5" rx="2.5" fill="#E2DDD4" />
                  <rect x="34" y="75" width="58" height="5" rx="2.5" fill="#E2DDD4" />
                  <rect x="156" y="44" width="28" height="28" rx="3" fill="#F7F5F0" stroke="#0F4C5C" stroke-width="1.2" />
                  <rect x="161" y="49" width="7" height="7" fill="#0F4C5C" />
                  <rect x="172" y="49" width="7" height="7" fill="#0F4C5C" />
                  <rect x="161" y="60" width="7" height="7" fill="#0F4C5C" />
                  <circle cx="144" cy="70" r="10" fill="#FEF3C7" stroke="#B45309" stroke-width="1.5" />
                  <path d="M140 70L143 73L149 67" stroke="#B45309" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
                </svg>
              </div>
              <span class="inline-block rounded-full bg-accent-soft px-2.5 py-0.5 text-[11px] font-bold text-accent transition-transform duration-200 group-hover:scale-105">
                Mei – Juni
              </span>
              <h3 class="mt-3 text-base font-bold text-ink transition-colors group-hover:text-primary">Kelulusan &amp; SKL</h3>
              <p class="mt-1.5 text-xs leading-relaxed text-ink-muted">
                Pengumuman kelulusan SD/SMP/SMA/Madrasah + cetak SKL otomatis ber-QR Code.
              </p>
            </div>
            <p class="mt-4 border-t border-hairline pt-3 font-mono text-[10px] font-semibold text-ink-muted">
              Kunci: NISN + Tanggal Lahir
            </p>
          </div>

          <!-- Card 2: Seleksi SPMB / PPDB -->
          <div class="group kb-card-hover rounded-2xl border border-hairline bg-canvas p-6 hover:bg-surface flex flex-col justify-between">
            <div>
              <div class="mb-4 flex h-28 w-full items-center justify-center overflow-hidden rounded-xl border border-hairline bg-surface p-3">
                <svg viewBox="0 0 220 96" class="h-full w-full transition-transform duration-300 group-hover:scale-[1.03]" fill="none" aria-hidden="true">
                  <rect x="20" y="8" width="180" height="80" rx="8" fill="#FFFFFF" stroke="#E2DDD4" stroke-width="1.5" />
                  <rect x="34" y="18" width="76" height="16" rx="8" fill="#EDF5F6" stroke="#1D6F72" stroke-opacity="0.3" />
                  <text x="72" y="29" text-anchor="middle" fill="#0F4C5C" font-size="8" font-weight="700" font-family="sans-serif">DITERIMA</text>
                  <rect x="132" y="21" width="54" height="10" rx="4" fill="#F7F5F0" stroke="#E2DDD4" />
                  <line x1="34" y1="45" x2="186" y2="45" stroke="#E2DDD4" stroke-width="1" />
                  <circle cx="40" cy="57" r="5" fill="#ECFDF5" stroke="#047857" stroke-width="1.3" />
                  <path d="M38 57L39.5 58.5L42.5 55.5" stroke="#047857" stroke-width="1.2" stroke-linecap="round" />
                  <rect x="52" y="54" width="110" height="6" rx="3" fill="#CBD5E1" />
                  <circle cx="40" cy="72" r="5" fill="#ECFDF5" stroke="#047857" stroke-width="1.3" />
                  <path d="M38 72L39.5 73.5L42.5 70.5" stroke="#047857" stroke-width="1.2" stroke-linecap="round" />
                  <rect x="52" y="69" width="88" height="6" rx="3" fill="#E2DDD4" />
                </svg>
              </div>
              <span class="inline-block rounded-full bg-primary-soft px-2.5 py-0.5 text-[11px] font-bold text-primary transition-transform duration-200 group-hover:scale-105">
                Juni – Juli
              </span>
              <h3 class="mt-3 text-base font-bold text-ink transition-colors group-hover:text-primary">Seleksi SPMB / PPDB</h3>
              <p class="mt-1.5 text-xs leading-relaxed text-ink-muted">
                Hasil penerimaan peserta didik baru lengkap dengan bukti diterima &amp; info daftar ulang.
              </p>
            </div>
            <p class="mt-4 border-t border-hairline pt-3 font-mono text-[10px] font-semibold text-ink-muted">
              Kunci: No. Pendaftaran + Tgl Lahir
            </p>
          </div>

          <!-- Card 3: Pembagian Kelas -->
          <div class="group kb-card-hover rounded-2xl border border-hairline bg-canvas p-6 hover:bg-surface flex flex-col justify-between">
            <div>
              <div class="mb-4 flex h-28 w-full items-center justify-center overflow-hidden rounded-xl border border-hairline bg-surface p-3">
                <svg viewBox="0 0 220 96" class="h-full w-full transition-transform duration-300 group-hover:scale-[1.03]" fill="none" aria-hidden="true">
                  <rect x="20" y="8" width="180" height="80" rx="8" fill="#FFFFFF" stroke="#E2DDD4" stroke-width="1.5" />
                  <rect x="34" y="20" width="52" height="56" rx="8" fill="#0F4C5C" />
                  <text x="60" y="45" text-anchor="middle" fill="#FFFFFF" font-size="14" font-weight="800" font-family="sans-serif">VII-A</text>
                  <text x="60" y="61" text-anchor="middle" fill="#EDF5F6" font-size="7.5" font-family="sans-serif">RUANG 04</text>
                  <rect x="98" y="24" width="84" height="8" rx="4" fill="#0F252B" fill-opacity="0.8" />
                  <rect x="98" y="39" width="68" height="6" rx="3" fill="#CBD5E1" />
                  <rect x="98" y="54" width="80" height="18" rx="5" fill="#F7F5F0" stroke="#E2DDD4" />
                  <rect x="106" y="60" width="54" height="5" rx="2.5" fill="#1D6F72" />
                </svg>
              </div>
              <span class="inline-block rounded-full bg-primary-soft px-2.5 py-0.5 text-[11px] font-bold text-primary transition-transform duration-200 group-hover:scale-105">
                Juli
              </span>
              <h3 class="mt-3 text-base font-bold text-ink transition-colors group-hover:text-primary">Pembagian Kelas</h3>
              <p class="mt-1.5 text-xs leading-relaxed text-ink-muted">
                Penempatan rombel &amp; wali kelas rapi tanpa antre di depan papan pengumuman.
              </p>
            </div>
            <p class="mt-4 border-t border-hairline pt-3 font-mono text-[10px] font-semibold text-ink-muted">
              Kunci: Cukup NISN / ID Siswa
            </p>
          </div>

          <!-- Card 4: Seleksi Umum & Beasiswa -->
          <div class="group kb-card-hover rounded-2xl border border-hairline bg-canvas p-6 hover:bg-surface flex flex-col justify-between">
            <div>
              <div class="mb-4 flex h-28 w-full items-center justify-center overflow-hidden rounded-xl border border-hairline bg-surface p-3">
                <svg viewBox="0 0 220 96" class="h-full w-full transition-transform duration-300 group-hover:scale-[1.03]" fill="none" aria-hidden="true">
                  <rect x="20" y="8" width="180" height="80" rx="8" fill="#FFFFFF" stroke="#E2DDD4" stroke-width="1.5" />
                  <rect x="34" y="22" width="106" height="22" rx="6" fill="#F7F5F0" stroke="#0F4C5C" stroke-opacity="0.35" />
                  <circle cx="48" cy="33" r="3" fill="#0F4C5C" />
                  <circle cx="60" cy="33" r="3" fill="#0F4C5C" />
                  <circle cx="72" cy="33" r="3" fill="#0F4C5C" />
                  <circle cx="84" cy="33" r="3" fill="#0F4C5C" />
                  <circle cx="96" cy="33" r="3" fill="#0F4C5C" />
                  <circle cx="108" cy="33" r="3" fill="#0F4C5C" />
                  <rect x="34" y="54" width="64" height="18" rx="9" fill="#FEF3C7" stroke="#FDE68A" />
                  <text x="66" y="66" text-anchor="middle" fill="#B45309" font-size="8" font-weight="700" font-family="sans-serif">LOLOS</text>
                  <circle cx="166" cy="48" r="18" fill="#EDF5F6" stroke="#0F4C5C" stroke-width="1.5" />
                  <path d="M160 48L164.5 52.5L173 43.5" stroke="#0F4C5C" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />
                </svg>
              </div>
              <span class="inline-block rounded-full border border-hairline bg-surface px-2.5 py-0.5 text-[11px] font-bold text-ink-muted transition-transform duration-200 group-hover:scale-105">
                Sepanjang Tahun
              </span>
              <h3 class="mt-3 text-base font-bold text-ink transition-colors group-hover:text-primary">Seleksi Umum &amp; Beasiswa</h3>
              <p class="mt-1.5 text-xs leading-relaxed text-ink-muted">
                Beasiswa, seleksi OSIS, lomba, kursus, atau penetapan peserta dengan PIN akses.
              </p>
            </div>
            <p class="mt-4 border-t border-hairline pt-3 font-mono text-[10px] font-semibold text-ink-muted">
              Kunci: ID Peserta + PIN Akses
            </p>
          </div>
        </div>
      </div>
    </section>

    <!-- 3. How It Works (3 Steps) -->
    <section id="alur" data-reveal class="kb-reveal border-b border-hairline bg-canvas py-16 sm:py-20">
      <div class="mx-auto max-w-6xl px-4 sm:px-6">
        <div class="text-center max-w-2xl mx-auto">
          <p class="text-[11px] font-bold uppercase tracking-widest text-secondary">Cara Kerja</p>
          <h2 class="mt-2 font-serif text-3xl font-semibold text-ink sm:text-4xl">
            Tiga Langkah Mudah Menuju Portal Resmi Sekolah
          </h2>
          <p class="mt-2.5 text-sm text-ink-muted">
            Dirancang khusus untuk guru TU &amp; panitia sekolah — cukup pakai data Excel yang sudah ada, langsung siap pakai.
          </p>
        </div>

        <div class="mt-10 grid gap-6 md:grid-cols-3">
          <div class="group kb-card-hover rounded-2xl border border-hairline bg-surface p-6 sm:p-7">
            <span class="inline-flex h-8 w-9 items-center justify-center rounded-lg bg-primary-soft font-mono text-xs font-bold text-primary transition-all duration-200 group-hover:bg-primary group-hover:text-white group-hover:scale-105">
              01
            </span>
            <h3 class="mt-4 text-lg font-bold text-ink transition-colors group-hover:text-primary">Unggah Excel dari Dapodik</h3>
            <p class="mt-2 text-sm leading-relaxed text-ink-muted">
              Unduh contoh Excel, salin daftar NISN, tanggal lahir, status kelulusan, dan nilai mapel. Data langsung diperiksa otomatis sebelum disimpan.
            </p>
          </div>

          <div class="group kb-card-hover rounded-2xl border border-hairline bg-surface p-6 sm:p-7">
            <span class="inline-flex h-8 w-9 items-center justify-center rounded-lg bg-primary-soft font-mono text-xs font-bold text-primary transition-all duration-200 group-hover:bg-primary group-hover:text-white group-hover:scale-105">
              02
            </span>
            <h3 class="mt-4 text-lg font-bold text-ink transition-colors group-hover:text-primary">Kunci Jadwal &amp; Kop Surat</h3>
            <p class="mt-2 text-sm leading-relaxed text-ink-muted">
              Atur jam buka WIB/WITA/WIT yang terbuka otomatis sesuai jadwal resmi, pilih 1 dari 5 tema warna sekolah, lalu unggah logo &amp; TTD Kepala Sekolah.
            </p>
          </div>

          <div class="group kb-card-hover rounded-2xl border border-hairline bg-surface p-6 sm:p-7">
            <span class="inline-flex h-8 w-9 items-center justify-center rounded-lg bg-primary-soft font-mono text-xs font-bold text-primary transition-all duration-200 group-hover:bg-primary group-hover:text-white group-hover:scale-105">
              03
            </span>
            <h3 class="mt-4 text-lg font-bold text-ink transition-colors group-hover:text-primary">Bagikan Tautan &amp; Pantau Statistik</h3>
            <p class="mt-2 text-sm leading-relaxed text-ink-muted">
              Kirim 1 tautan ke grup WhatsApp wali murid. Siswa cetak SKL PDF A4 ber-QR Code, panitia pantau rekap pembukaan secara langsung.
            </p>
          </div>
        </div>
      </div>
    </section>

    <!-- 4. Interactive Portal Simulation (Figcraft Section 4) -->
    <section id="demo" data-reveal class="kb-reveal border-b border-hairline bg-surface py-16 sm:py-20">
      <div class="mx-auto max-w-6xl px-4 sm:px-6">
        <div class="text-center max-w-2xl mx-auto">
          <p class="text-[11px] font-bold uppercase tracking-widest text-secondary">Simulasi Portal Peserta</p>
          <h2 class="mt-2 font-serif text-3xl font-semibold text-ink sm:text-4xl">
            Rasakan Pengalaman Siswa &amp; Wali Murid
          </h2>
          <p class="mt-2.5 text-sm text-ink-muted">
            Tampilan portal SMPN 1 Contoh Nusantara dengan verifikasi 2 kunci &amp; kartu hasil Amplop Kabar.
          </p>
        </div>

        <div class="mt-10 overflow-hidden rounded-3xl border border-hairline bg-canvas shadow-sm">
          <!-- Browser Window Chrome Bar -->
          <div class="flex flex-wrap items-center justify-between gap-2.5 border-b border-hairline bg-surface px-4 sm:px-5 py-3">
            <div class="flex items-center gap-1.5" aria-hidden="true">
              <span class="h-2.5 w-2.5 rounded-full bg-status-negative/60"></span>
              <span class="h-2.5 w-2.5 rounded-full bg-accent/60"></span>
              <span class="h-2.5 w-2.5 rounded-full bg-status-positive/60"></span>
            </div>
            <div class="inline-flex min-w-0 max-w-full items-center gap-2 rounded-full border border-hairline bg-canvas px-3 py-1 font-mono text-[10px] sm:text-[11px] text-ink-muted overflow-hidden">
              <span class="h-2 w-2 shrink-0 rounded-full bg-status-positive"></span>
              <span class="truncate">kabary.awanbeo.my.id/s/smpn1-contoh-2026</span>
            </div>
            <span class="rounded-full bg-primary-soft px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-primary whitespace-nowrap">
              Simulasi Interaktif
            </span>
          </div>

          <div class="grid gap-5 p-4 sm:gap-6 sm:p-8 lg:grid-cols-2 items-stretch">
            <!-- Left: Interactive Form (mirrors /s/[slug]) -->
            <div class="flex min-w-0 flex-col justify-between rounded-2xl border border-hairline bg-surface p-4 sm:p-6 shadow-sm">
              <div>
                <div class="text-center">
                  <div class="mx-auto flex h-12 w-12 items-center justify-center rounded-full border-2 border-primary bg-canvas text-primary shadow-sm">
                    <div class="flex h-6 w-5 items-center justify-center rounded-sm border border-primary">
                      <span class="h-2 w-2 rounded-full bg-accent"></span>
                    </div>
                  </div>
                  <span class="mt-3 inline-block rounded-full bg-primary-soft px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider text-primary">
                    Tahun Ajaran 2025/2026
                  </span>
                  <h3 class="mt-2 text-sm font-bold text-ink">Pengumuman Kelulusan Kelas IX</h3>
                  <p class="font-serif text-xl font-semibold text-primary">SMPN 1 Contoh Nusantara</p>
                  <p class="mt-1 text-xs text-ink-muted">
                    Masukkan NISN dan Tanggal Lahir untuk membuka hasil pengumuman resmi.
                  </p>
                </div>

                <div
                  v-if="simError"
                  role="alert"
                  class="mt-4 rounded-xl border border-status-negative-border bg-status-negative-bg px-3.5 py-2.5 text-xs text-status-negative"
                >
                  {{ simError }}
                </div>

                <form class="mt-5 space-y-3.5" @submit.prevent="runSimCheck">
                  <div>
                    <label for="sim-nisn" class="block text-xs font-bold text-ink">NISN (10 Digit)</label>
                    <input
                      id="sim-nisn"
                      v-model="simNisn"
                      type="text"
                      class="mt-1 block w-full min-h-[44px] rounded-xl border border-primary/40 bg-surface px-3.5 font-mono text-sm font-semibold text-ink focus:border-primary focus:outline-none"
                    />
                  </div>

                  <div>
                    <label for="sim-bdate" class="block text-xs font-bold text-ink">Tanggal Lahir</label>
                    <input
                      id="sim-bdate"
                      v-model="simBirthDate"
                      type="date"
                      class="mt-1 block w-full min-h-[44px] rounded-xl border border-hairline bg-surface px-3.5 text-sm text-ink focus:border-primary focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    class="kb-btn inline-flex w-full min-h-[46px] items-center justify-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
                  >
                    <Search class="h-4 w-4" />
                    <span>Buka Amplop Kabar</span>
                  </button>
                </form>
              </div>

              <div class="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-hairline pt-4">
                <span class="font-mono text-[11px] font-semibold text-ink-muted">Isi cepat (14/08/2011):</span>
                <div class="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    :class="
                      simMode === 'result' && simResult.nisn === '0098412573'
                        ? 'bg-primary text-white border-primary'
                        : 'bg-canvas text-ink border-hairline hover:border-primary hover:text-primary'
                    "
                    class="kb-btn rounded-lg border px-2.5 py-1 font-mono text-[11px] font-bold"
                    @click="fillSimPreset('0098412573')"
                  >
                    0098412573 (Lulus)
                  </button>
                  <button
                    type="button"
                    :class="
                      simMode === 'result' && simResult.nisn === '0098412574'
                        ? 'bg-primary text-white border-primary'
                        : 'bg-canvas text-ink border-hairline hover:border-primary hover:text-primary'
                    "
                    class="kb-btn rounded-lg border px-2.5 py-1 font-mono text-[11px] font-bold"
                    @click="fillSimPreset('0098412574')"
                  >
                    0098412574 (Ditunda)
                  </button>
                  <button
                    type="button"
                    :class="
                      simMode === 'countdown'
                        ? 'bg-accent text-white border-accent'
                        : 'bg-canvas text-ink border-hairline hover:border-accent hover:text-accent'
                    "
                    class="kb-btn inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 font-mono text-[11px] font-bold"
                    @click="showSimCountdown"
                  >
                    <Clock class="h-3 w-3" />
                    Demo Countdown
                  </button>
                </div>
              </div>
            </div>

            <!-- Right: Amplop Kabar Result Card / Countdown Preview (mirrors /s/[slug]) -->
            <div class="flex min-w-0 flex-col">
              <Transition name="kb-swap" mode="out-in">
                <div
                  v-if="simMode === 'countdown'"
                  key="countdown"
                  class="flex h-full flex-col justify-between rounded-2xl border border-hairline border-t-4 border-t-accent bg-surface p-4 sm:p-6 text-center shadow-sm transition-shadow duration-200 hover:shadow-md space-y-5"
                >
                  <div class="my-auto space-y-4">
                    <div class="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-accent-soft text-accent">
                      <Clock class="h-6 w-6" />
                    </div>
                    <div class="inline-flex items-center gap-2 rounded-full border border-status-pending-border bg-status-pending-bg px-3 py-1 text-[11px] font-semibold text-status-pending">
                      <span class="relative flex h-2 w-2">
                        <span class="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-75"></span>
                        <span class="relative inline-flex h-2 w-2 rounded-full bg-accent"></span>
                      </span>
                      <span>Terkunci Jam Server (WIB)</span>
                    </div>
                    <div>
                      <h3 class="font-serif text-xl font-semibold text-ink">Pengumuman Belum Dibuka</h3>
                      <p class="mt-1.5 text-xs leading-relaxed text-ink-muted">
                        Portal akan terbuka otomatis sesuai jadwal resmi sekolah. Sebelum waktu tiba, formulir &amp; data siswa terkunci sepenuhnya di server.
                      </p>
                    </div>

                    <div class="grid grid-cols-4 gap-1.5 sm:gap-3 pt-1">
                      <div class="rounded-xl sm:rounded-2xl border border-hairline bg-canvas p-2 sm:p-3">
                        <span class="block font-mono tabular-nums text-xl font-bold text-ink sm:text-3xl">{{ String(simCountdownParts.days).padStart(2, '0') }}</span>
                        <span class="text-[10px] font-semibold uppercase text-ink-muted">Hari</span>
                      </div>
                      <div class="rounded-xl sm:rounded-2xl border border-hairline bg-canvas p-2 sm:p-3">
                        <span class="block font-mono tabular-nums text-xl font-bold text-ink sm:text-3xl">{{ String(simCountdownParts.hours).padStart(2, '0') }}</span>
                        <span class="text-[10px] font-semibold uppercase text-ink-muted">Jam</span>
                      </div>
                      <div class="rounded-xl sm:rounded-2xl border border-hairline bg-canvas p-2 sm:p-3">
                        <span class="block font-mono tabular-nums text-xl font-bold text-ink sm:text-3xl">{{ String(simCountdownParts.minutes).padStart(2, '0') }}</span>
                        <span class="text-[10px] font-semibold uppercase text-ink-muted">Menit</span>
                      </div>
                      <div class="rounded-xl sm:rounded-2xl border border-hairline bg-canvas p-2 sm:p-3">
                        <span class="block font-mono tabular-nums text-xl font-bold text-status-negative sm:text-3xl">{{ String(simCountdownParts.seconds).padStart(2, '0') }}</span>
                        <span class="text-[10px] font-semibold uppercase text-ink-muted">Detik</span>
                      </div>
                    </div>

                    <p class="rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-xs text-ink-muted">
                      Jadwal simulasi: <span class="font-semibold text-ink">Senin, 1 Juni 2026 · 10.00 WIB</span>
                    </p>
                  </div>

                  <div class="flex flex-wrap gap-2.5 border-t border-hairline pt-4">
                    <button
                      type="button"
                      class="kb-btn inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-hairline bg-surface px-4 py-2.5 text-xs font-semibold text-ink hover:border-primary/40 hover:bg-primary-soft"
                      @click="fillSimPreset('0098412573')"
                    >
                      <span>Lihat Contoh Hasil Lulus</span>
                    </button>
                    <NuxtLink
                      to="/s/sdn-merdeka-01-demo"
                      class="kb-btn inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 text-xs font-semibold text-white hover:bg-primary-hover"
                    >
                      <FileDown class="h-4 w-4" />
                      <span>Coba Portal &amp; SKL Asli</span>
                    </NuxtLink>
                  </div>
                </div>

                <div
                  v-else
                  :key="simResult.nisn"
                  class="flex h-full flex-col justify-between rounded-2xl border border-hairline border-t-4 border-t-accent bg-surface p-4 sm:p-6 shadow-sm transition-shadow duration-200 hover:shadow-md space-y-4"
                >
                  <div class="space-y-4">
                    <div class="flex items-center gap-2.5">
                      <BrandMark :size="26" />
                      <div>
                        <p class="text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                          SMPN 1 Contoh Nusantara
                        </p>
                        <h3 class="font-serif text-lg font-medium text-ink leading-tight">
                          Kabar Resmi Peserta
                        </h3>
                      </div>
                    </div>

                    <div
                      v-if="simResult.status === 'LULUS'"
                      class="flex items-center gap-3 rounded-2xl border border-status-positive-border bg-status-positive-bg px-4 py-3 text-status-positive"
                    >
                      <CheckCircle2 class="h-6 w-6 shrink-0" />
                      <div>
                        <p class="text-[10px] font-semibold uppercase tracking-wider">Hasil Resmi</p>
                        <p class="text-sm font-extrabold sm:text-base">SELAMAT! DINYATAKAN LULUS</p>
                      </div>
                    </div>
                    <div
                      v-else
                      class="flex items-center gap-3 rounded-2xl border border-status-pending-border bg-status-pending-bg px-4 py-3 text-status-pending"
                    >
                      <AlertTriangle class="h-6 w-6 shrink-0" />
                      <div>
                        <p class="text-[10px] font-semibold uppercase tracking-wider">Status Pengumuman</p>
                        <p class="text-sm font-extrabold sm:text-base">PENGUMUMAN DITUNDA</p>
                      </div>
                    </div>

                    <div class="rounded-xl border border-hairline bg-canvas p-3.5 text-xs">
                      <dl class="grid grid-cols-3 gap-x-2 gap-y-1.5">
                        <dt class="font-semibold text-ink-muted">Nama Peserta</dt>
                        <dd class="col-span-2 min-w-0 break-words font-bold text-ink">{{ simResult.name }}</dd>
                        <dt class="font-semibold text-ink-muted">NISN</dt>
                        <dd class="col-span-2 min-w-0 break-all font-mono text-ink">{{ simResult.nisn }}</dd>
                        <dt class="font-semibold text-ink-muted">Tanggal Lahir</dt>
                        <dd class="col-span-2 min-w-0 text-ink">{{ simResult.birthDateDisplay }}</dd>
                        <dt class="font-semibold text-ink-muted">Kelas</dt>
                        <dd class="col-span-2 min-w-0 text-ink">{{ simResult.className }}</dd>
                        <template v-if="simResult.status === 'LULUS'">
                          <dt class="font-semibold text-ink-muted">Rata-rata</dt>
                          <dd class="col-span-2 min-w-0 font-bold text-ink tabular-nums">{{ simResult.average }}</dd>
                        </template>
                      </dl>
                    </div>

                    <div
                      v-if="simResult.grades.length > 0"
                      class="overflow-hidden rounded-xl border border-hairline text-xs"
                    >
                      <table class="w-full text-left">
                        <thead class="bg-canvas text-ink-muted">
                          <tr>
                            <th class="px-3 py-1.5 font-semibold">Mata Pelajaran</th>
                            <th class="px-3 py-1.5 text-right font-semibold">Nilai</th>
                          </tr>
                        </thead>
                        <tbody class="divide-y divide-hairline">
                          <tr v-for="g in simResult.grades" :key="g.subject">
                            <td class="px-3 py-1.5 text-ink">{{ g.subject }}</td>
                            <td class="px-3 py-1.5 text-right font-mono font-semibold text-ink tabular-nums">{{ g.score }}</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>

                    <div class="rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-xs leading-relaxed text-ink">
                      {{ simResult.note }}
                    </div>
                  </div>

                  <div class="flex flex-wrap gap-2.5 border-t border-hairline pt-4">
                    <NuxtLink
                      to="/s/sdn-merdeka-01-demo"
                      class="kb-btn inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 text-xs font-semibold text-white hover:bg-primary-hover"
                    >
                      <FileDown class="h-4 w-4" />
                      <span>Coba Portal &amp; SKL Asli</span>
                    </NuxtLink>
                  </div>
                </div>
              </Transition>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- 5. Security Comparison (Figcraft Section 5) -->
    <section data-reveal class="kb-reveal border-b border-hairline bg-canvas py-16 sm:py-20">
      <div class="mx-auto max-w-5xl px-4 sm:px-6">
        <div class="text-center max-w-2xl mx-auto">
          <p class="text-[11px] font-bold uppercase tracking-widest text-secondary">Keamanan &amp; Efisiensi Operasional</p>
          <h2 class="mt-2 font-serif text-3xl font-semibold text-ink sm:text-4xl">
            Kenapa Sekolah Beralih dari PDF Massal &amp; Google Form?
          </h2>
        </div>

        <div class="mt-10 grid gap-6 md:grid-cols-2 items-stretch">
          <!-- Cara Lama -->
          <div class="rounded-2xl border border-status-negative-border bg-status-negative-bg p-6 sm:p-7 transition-all duration-200 hover:border-status-negative/60 hover:shadow-md">
            <span class="inline-flex items-center gap-1.5 rounded-full border border-status-negative-border bg-surface px-3 py-1 text-[11px] font-bold text-status-negative">
              <span class="h-1.5 w-1.5 rounded-full bg-status-negative"></span>
              CARA LAMA (RISIKO TINGGI)
            </span>
            <ul class="mt-5 space-y-4 text-sm leading-relaxed text-ink">
              <li class="flex items-start gap-3">
                <XCircle class="h-4 w-4 text-status-negative shrink-0 mt-1" />
                <p class="flex-1">
                  Daftar PDF massal atau tautan Google Drive bisa diunduh siapa saja sebelum jam buka resmi (rawan bocor data pribadi siswa).
                </p>
              </li>
              <li class="flex items-start gap-3">
                <XCircle class="h-4 w-4 text-status-negative shrink-0 mt-1" />
                <p class="flex-1">
                  Hitung mundur biasa di web mudah diakali siswa hanya dengan memajukan jam di HP mereka.
                </p>
              </li>
              <li class="flex items-start gap-3">
                <XCircle class="h-4 w-4 text-status-negative shrink-0 mt-1" />
                <p class="flex-1">
                  Operator TU repot membuat surat keterangan satu per satu di Word dan menempel tanda tangan manual.
                </p>
              </li>
              <li class="flex items-start gap-3">
                <XCircle class="h-4 w-4 text-status-negative shrink-0 mt-1" />
                <p class="flex-1">
                  Sulit melacak siswa mana yang sudah atau belum membuka pengumuman untuk tindak lanjut wali kelas.
                </p>
              </li>
            </ul>
          </div>

          <!-- Kabary by Awanbeo -->
          <div class="kb-card-pro-hover rounded-2xl border border-primary/30 bg-surface p-6 sm:p-7 shadow-sm">
            <span class="inline-flex items-center gap-1.5 rounded-full border border-status-positive-border bg-status-positive-bg px-3 py-1 text-[11px] font-bold text-status-positive">
              <span class="h-1.5 w-1.5 rounded-full bg-status-positive"></span>
              KABARY BY AWANBEO
            </span>
            <ul class="mt-5 space-y-4 text-sm leading-relaxed text-ink">
              <li class="flex items-start gap-3">
                <Check class="h-4 w-4 text-status-positive shrink-0 mt-1" />
                <p class="flex-1">
                  Setiap siswa hanya bisa melihat hasilnya sendiri setelah memasukkan NISN &amp; Tanggal Lahir yang cocok — data teman sekelas tetap aman.
                </p>
              </li>
              <li class="flex items-start gap-3">
                <Check class="h-4 w-4 text-status-positive shrink-0 mt-1" />
                <p class="flex-1">
                  Jadwal buka terkunci otomatis sesuai waktu resmi (WIB/WITA/WIT) — tidak bisa dibuka lebih awal meski jam HP dimajukan.
                </p>
              </li>
              <li class="flex items-start gap-3">
                <Check class="h-4 w-4 text-status-positive shrink-0 mt-1" />
                <p class="flex-1">
                  SKL &amp; surat resmi PDF A4 tercetak otomatis lengkap dengan kop surat, daftar nilai, TTD Kepsek, dan QR Code keaslian.
                </p>
              </li>
              <li class="flex items-start gap-3">
                <Check class="h-4 w-4 text-status-positive shrink-0 mt-1" />
                <p class="flex-1">
                  Pantau langsung siapa yang sudah membuka hasil, unduh rekap Excel untuk wali kelas, dan bersihkan data peserta setelah acara selesai.
                </p>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </section>

    <!-- 6. Pricing Section (Figcraft Section 6) -->
    <section id="harga" data-reveal class="kb-reveal bg-surface py-16 sm:py-20">
      <div class="mx-auto max-w-5xl px-4 sm:px-6">
        <div class="text-center max-w-2xl mx-auto">
          <p class="text-[11px] font-bold uppercase tracking-widest text-secondary">
            Harga Transparan · Tanpa Langganan Bulanan
          </p>
          <h2 class="mt-2 font-serif text-3xl font-semibold text-ink sm:text-4xl">
            Mulai Gratis, Upgrade Sekali Bayar untuk Selamanya
          </h2>
          <p class="mt-2.5 text-sm text-ink-muted">
            Dilengkapi kwitansi resmi PDF siap lampir untuk SPJ Dana BOS sekolah.
          </p>
        </div>

        <div class="mt-10 grid gap-6 md:grid-cols-2 items-stretch">
          <!-- Starter -->
          <div class="kb-card-hover rounded-2xl border border-hairline bg-canvas p-5 sm:p-7 flex flex-col justify-between">
            <div>
              <h3 class="text-xl font-bold text-ink">Starter</h3>
              <p class="mt-1 text-xs text-ink-muted">Gratis selamanya · Cocok untuk uji coba &amp; sekolah kecil.</p>
              <div class="mt-5 flex items-baseline gap-1.5 border-b border-hairline pb-5">
                <span class="font-serif text-4xl font-bold text-ink">Rp 0</span>
                <span class="text-xs text-ink-muted">/ selamanya</span>
              </div>
              <ul class="mt-5 space-y-3 text-xs sm:text-sm text-ink">
                <li class="flex items-start gap-2.5">
                  <Check class="h-4 w-4 text-secondary shrink-0 mt-0.5" />
                  <span>Maksimal 1 Event Aktif</span>
                </li>
                <li class="flex items-start gap-2.5">
                  <Check class="h-4 w-4 text-secondary shrink-0 mt-0.5" />
                  <span>Hingga {{ freeLimit }} peserta per event</span>
                </li>
                <li class="flex items-start gap-2.5">
                  <Check class="h-4 w-4 text-secondary shrink-0 mt-0.5" />
                  <span>Jadwal buka otomatis &amp; unggah/unduh data Excel</span>
                </li>
                <li class="flex items-start gap-2.5">
                  <Check class="h-4 w-4 text-secondary shrink-0 mt-0.5" />
                  <span><strong>Termasuk cetak Dokumen PDF A4 + QR Code (standar)</strong></span>
                </li>
                <li class="flex items-start gap-2.5 text-ink-muted">
                  <Check class="h-4 w-4 text-secondary shrink-0 mt-0.5" />
                  <span>Footer: Powered by Kabary · Awanbeo</span>
                </li>
              </ul>
            </div>
            <NuxtLink
              to="/register"
              class="kb-btn mt-8 inline-flex min-h-[46px] items-center justify-center rounded-xl border border-primary bg-surface px-5 py-3 text-sm font-semibold text-primary hover:bg-primary-soft"
            >
              Daftar Gratis Sekarang
            </NuxtLink>
          </div>

          <!-- Pro Sekolah -->
          <div class="kb-card-pro-hover rounded-2xl border-2 border-primary bg-surface p-5 sm:p-7 shadow-lg flex flex-col justify-between">
            <div>
              <span class="inline-flex items-center gap-1.5 rounded-full border border-status-pending-border bg-accent-soft px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-accent">
                <span class="h-1.5 w-1.5 rounded-full bg-accent"></span>
                Paling Populer · Sekali Bayar Permanen
              </span>
              <h3 class="mt-3 text-xl font-bold text-ink">Pro Sekolah</h3>
              <p class="mt-1 text-xs text-ink-muted">
                Lisensi permanen per akun sekolah untuk semua event sepanjang tahun.
              </p>
              <div class="mt-5 flex items-baseline gap-2 border-b border-hairline pb-5">
                <span class="font-serif text-4xl font-bold text-primary">Rp 299.000</span>
                <span class="text-xs text-ink-muted">sekali bayar · tanpa perpanjangan</span>
              </div>
              <ul class="mt-5 space-y-3 text-xs sm:text-sm text-ink">
                <li class="flex items-start gap-2.5">
                  <Check class="h-4 w-4 text-status-positive shrink-0 mt-0.5" />
                  <span><strong>Event tanpa batas</strong> (Kelulusan, PPDB, Pembagian Kelas, dll.)</span>
                </li>
                <li class="flex items-start gap-2.5">
                  <Check class="h-4 w-4 text-status-positive shrink-0 mt-0.5" />
                  <span><strong>Kuota peserta tanpa batas</strong> untuk seluruh angkatan</span>
                </li>
                <li class="flex items-start gap-2.5">
                  <Check class="h-4 w-4 text-status-positive shrink-0 mt-0.5" />
                  <span>Semua format Dokumen Resmi + nomor surat otomatis per siswa</span>
                </li>
                <li class="flex items-start gap-2.5">
                  <Check class="h-4 w-4 text-status-positive shrink-0 mt-0.5" />
                  <span>Tampilan bersih dengan label verifikasi resmi yang rapi</span>
                </li>
                <li class="flex items-start gap-2.5">
                  <Check class="h-4 w-4 text-status-positive shrink-0 mt-0.5" />
                  <span><strong>Kwitansi PDF Resmi siap lampir untuk SPJ Dana BOS</strong></span>
                </li>
                <li class="flex items-start gap-2.5">
                  <Check class="h-4 w-4 text-status-positive shrink-0 mt-0.5" />
                  <span>Aktivasi kode lisensi instan via QRIS / Transfer Bank</span>
                </li>
              </ul>
            </div>
            <NuxtLink
              to="/register"
              class="kb-btn mt-8 inline-flex min-h-[46px] items-center justify-center rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white hover:bg-primary-hover"
            >
              Aktifkan Pro Sekolah — Rp 299K
            </NuxtLink>
          </div>
        </div>

        <!-- Optional Add-ons -->
        <div class="mt-8 rounded-2xl border border-hairline bg-canvas p-6">
          <p class="font-serif text-base font-bold text-ink">Add-on Opsional (Kapan Saja Dibutuhkan)</p>
          <div class="mt-4 grid gap-4 sm:grid-cols-3">
            <div class="group kb-card-hover rounded-xl border border-hairline bg-surface p-4">
              <p class="text-xs font-bold text-ink transition-colors group-hover:text-primary">Domain Resmi Sekolah (Tanpa Label Kabary)</p>
              <p class="mt-1.5 text-[11px] leading-relaxed text-ink-muted">
                Pakai alamat web sekolah sendiri (mis. kelulusan.sekolah.sch.id) tanpa tulisan Kabary.
              </p>
            </div>
            <div class="group kb-card-hover rounded-xl border border-hairline bg-surface p-4">
              <p class="text-xs font-bold text-ink transition-colors group-hover:text-primary">Tampilan Perayaan &amp; Sambutan Kepsek</p>
              <p class="mt-1.5 text-[11px] leading-relaxed text-ink-muted">
                Amplop digital yang terbuka, ucapan selamat meriah, foto gedung &amp; sambutan Kepala Sekolah.
              </p>
            </div>
            <div class="group kb-card-hover rounded-xl border border-hairline bg-surface p-4">
              <p class="text-xs font-bold text-ink transition-colors group-hover:text-primary">Jasa Terima Beres (Rp 50K–100K / acara)</p>
              <p class="mt-1.5 text-[11px] leading-relaxed text-ink-muted">
                Tim Awanbeo bantu rapikan Excel, bersihkan latar tanda tangan/stempel hingga portal siap tayang.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- 7. FAQ Section -->
    <section id="faq" data-reveal class="kb-reveal border-t border-hairline bg-canvas py-16 sm:py-20 scroll-mt-16">
      <div class="mx-auto max-w-3xl px-4 sm:px-6">
        <div class="text-center max-w-2xl mx-auto">
          <p class="text-[11px] font-bold uppercase tracking-widest text-secondary">
            Tanya Jawab
          </p>
          <h2 class="mt-2 font-serif text-3xl font-semibold text-ink sm:text-4xl">
            Pertanyaan yang Sering Diajukan
          </h2>
          <p class="mt-2.5 text-sm text-ink-muted">
            Ringkasan cepat seputar kuota gratis, keamanan data siswa, SPJ Dana BOS, dan aktivasi lisensi sekolah.
          </p>
        </div>

        <div class="mt-10 space-y-3">
          <details
            v-for="(item, idx) in FAQ_ITEMS"
            :key="item.q"
            name="kabary-faq"
            :open="idx === 0"
            class="group rounded-2xl border border-hairline bg-surface transition-colors open:border-primary/35 open:shadow-sm"
          >
            <summary class="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 sm:px-6 sm:py-4.5 text-left text-sm font-bold text-ink select-none [&::-webkit-details-marker]:hidden">
              <span>{{ item.q }}</span>
              <ChevronDown
                class="h-4 w-4 shrink-0 text-ink-muted transition-transform duration-200 group-open:rotate-180 group-open:text-primary"
                aria-hidden="true"
              />
            </summary>
            <div class="border-t border-hairline/70 px-5 py-4 sm:px-6 text-xs sm:text-sm leading-relaxed text-ink-muted">
              {{ item.a }}
            </div>
          </details>
        </div>
      </div>
    </section>

    <!-- 8. Full-Bleed Final CTA Band (Figcraft Section 7) -->
    <section data-reveal class="kb-reveal group relative overflow-hidden bg-primary py-16 text-center text-white">
      <svg
        aria-hidden="true"
        viewBox="0 0 240 240"
        fill="none"
        class="pointer-events-none absolute right-6 -top-10 h-60 w-60 opacity-15 transition-transform duration-700 group-hover:rotate-12 group-hover:scale-105"
      >
        <circle cx="120" cy="120" r="96" stroke="#F7F5F0" stroke-width="1.5" stroke-dasharray="6 6" />
        <circle cx="120" cy="120" r="68" stroke="#B45309" stroke-width="2" />
        <circle cx="120" cy="120" r="40" stroke="#F7F5F0" stroke-width="1.5" />
      </svg>

      <div class="relative mx-auto max-w-3xl px-4 sm:px-6">
        <h2 class="font-serif text-3xl font-semibold sm:text-4xl">
          Siapkan Pengumuman Resmi Sekolah Anda Hari Ini
        </h2>
        <p class="mt-3 text-sm text-white/85">
          Daftar gratis, coba langsung dengan contoh data sekolah, dan bagikan pengumuman dengan tenang.
        </p>
        <div class="mt-7">
          <NuxtLink
            to="/register"
            class="group/btn kb-btn inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-surface px-6 py-3 text-sm font-bold text-primary hover:bg-canvas shadow-sm"
          >
            <span>Buat Akun Sekolah Gratis</span>
            <ArrowRight class="h-4 w-4 transition-transform duration-200 group-hover/btn:translate-x-1" />
          </NuxtLink>
        </div>
      </div>
    </section>

    <!-- 8. Dark Footer (Figcraft Shell/Footer) -->
    <footer class="bg-ink py-7 text-white/75">
      <div class="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-xs sm:flex-row sm:px-6">
        <div class="flex items-center gap-2.5">
          <BrandMark :size="24" />
          <p>&copy; {{ new Date().getFullYear() }} Kabary by <strong class="text-white">Awanbeo</strong></p>
        </div>
        <div class="flex flex-wrap items-center justify-center gap-x-5 gap-y-2.5 sm:justify-end">
          <NuxtLink to="/privacy" class="hover:text-white transition">Kebijakan Privasi (UU PDP)</NuxtLink>
          <NuxtLink to="/terms" class="hover:text-white transition">Syarat &amp; Ketentuan</NuxtLink>
          <NuxtLink to="/verify/demo-skl-bima-0134567890" class="hover:text-white transition">Verifikasi QR</NuxtLink>
          <NuxtLink to="/login" class="hover:text-white transition">Masuk Operator</NuxtLink>
        </div>
      </div>
    </footer>
  </div>
</template>
