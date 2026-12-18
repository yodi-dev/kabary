<script setup lang="ts">
import {
  ShieldCheck,
  Clock,
  FileSpreadsheet,
  QrCode,
  CheckCircle2,
  ArrowRight,
  Lock,
  Sparkles,
  BarChart3,
  Upload,
  Share2,
  FileDown
} from 'lucide-vue-next'

const config = useRuntimeConfig()
const freeLimit = config.public.freeStudentLimit || 50

useSeoMeta({
  title: 'Kabary by Awanbeo — Portal Pengumuman Resmi & SKL Digital Sekolah',
  description:
    'Bagikan kabar kelulusan, SPMB/PPDB, dan pembagian kelas tanpa antre dan tanpa bocor data. Unggah Excel, kunci jam buka di server, dan terbitkan SKL A4 ber-QR Code.',
  ogTitle: 'Kabary by Awanbeo — Portal Pengumuman Resmi & SKL Digital Sekolah',
  ogDescription:
    'Platform self-service pengumuman kelulusan, SPMB/PPDB, dan pembagian kelas ber-QR Code untuk sekolah di Indonesia.',
  ogType: 'website',
  ogUrl: 'https://kabary.awanbeo.my.id'
})
</script>

<template>
  <div class="min-h-screen bg-canvas text-ink">
    <!-- Top Navbar -->
    <header class="sticky top-0 z-30 border-b border-hairline bg-canvas/90 backdrop-blur-md">
      <div class="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
        <NuxtLink to="/" class="flex items-center gap-2.5">
          <BrandMark :size="36" />
          <div>
            <span class="block text-base font-bold tracking-tight text-ink leading-none">Kabary</span>
            <span class="block text-[11px] font-medium text-ink-muted">by Awanbeo</span>
          </div>
        </NuxtLink>

        <nav aria-label="Navigasi utama" class="hidden items-center gap-6 text-sm font-medium text-ink-muted md:flex">
          <a href="#alur" class="hover:text-primary transition">Cara Kerja</a>
          <a href="#fitur" class="hover:text-primary transition">Fitur</a>
          <a href="#demo" class="hover:text-primary transition">Demo Live</a>
          <a href="#harga" class="hover:text-primary transition">Harga</a>
        </nav>

        <div class="flex items-center gap-2.5">
          <NuxtLink
            to="/login"
            class="inline-flex min-h-[40px] items-center rounded-xl px-3.5 py-2 text-sm font-semibold text-ink hover:bg-surface transition"
          >
            Masuk
          </NuxtLink>
          <NuxtLink
            to="/register"
            class="inline-flex min-h-[40px] items-center rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-hover transition shadow-sm"
          >
            Daftar Sekolah
          </NuxtLink>
        </div>
      </div>
    </header>

    <!-- Editorial Hero + Sealed SKL Mockup -->
    <section class="mx-auto max-w-6xl px-4 pt-12 pb-16 sm:px-6 md:pt-20 md:pb-24">
      <div class="grid items-center gap-10 lg:grid-cols-12">
        <div class="lg:col-span-7">
          <div class="inline-flex items-center gap-2 rounded-full border border-hairline bg-surface px-3.5 py-1.5 text-xs font-semibold text-primary shadow-sm mb-6">
            <Sparkles class="h-3.5 w-3.5 text-accent" />
            <span>Platform Self-Service Pengumuman Resmi · Ekosistem Awanbeo</span>
          </div>

          <h1 class="font-serif text-4xl font-medium tracking-tight text-ink sm:text-5xl md:text-[50px] md:leading-[1.12]">
            Bagikan Kabar Kelulusan &amp; SKL Resmi Sekolah,
            <span class="italic text-primary">Tanpa Antre dan Tanpa Bocor Data.</span>
          </h1>

          <p class="mt-5 text-base leading-relaxed text-ink-muted sm:text-lg max-w-2xl">
            Unggah Excel dari Dapodik, kunci jam buka pengumuman di server, dan biarkan wali murid mengunduh SKL resmi ber-QR Code langsung dari HP. Mendukung Kelulusan, SPMB/PPDB, hingga Pembagian Kelas.
          </p>

          <div class="mt-8 flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
            <NuxtLink
              to="/register"
              class="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-white hover:bg-primary-hover transition shadow-sm"
            >
              <span>Buat Portal Sekolah Gratis</span>
              <ArrowRight class="h-4 w-4" />
            </NuxtLink>
            <a
              href="#demo"
              class="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-hairline bg-surface px-6 py-3 text-sm font-semibold text-ink hover:bg-primary-soft transition"
            >
              <span>Coba Simulasi Demo</span>
            </a>
          </div>

          <p class="mt-4 text-xs text-ink-muted">
            Starter gratis selamanya untuk 1 event aktif &amp; maks. {{ freeLimit }} peserta · Termasuk cetak PDF A4 + QR Code
          </p>
        </div>

        <!-- Sealed SKL A4 Mockup -->
        <div class="lg:col-span-5">
          <div class="relative mx-auto max-w-md rounded-sm border border-hairline bg-white p-6 shadow-[0_12px_32px_-12px_rgba(15,37,43,0.14)]">
            <div class="flex items-center justify-between border-b-2 border-double border-ink pb-3">
              <div class="flex items-center gap-2.5">
                <BrandMark :size="30" />
                <div>
                  <p class="text-[10px] font-bold uppercase tracking-wider text-ink-muted">PEMERINTAH KABUPATEN SLEMAN</p>
                  <p class="font-serif text-sm font-bold text-ink">SD NEGERI MERDEKA 01</p>
                </div>
              </div>
              <span class="rounded-full bg-accent-soft px-2.5 py-0.5 text-[10px] font-bold text-accent">
                SAH · QR
              </span>
            </div>

            <div class="mt-4 text-center">
              <p class="text-xs font-bold uppercase underline underline-offset-4 text-ink">
                SURAT KETERANGAN LULUS
              </p>
              <p class="mt-0.5 font-mono text-[10px] text-ink-muted">No: 421.2/001/SDN-M01/VI/2026</p>
            </div>

            <div class="mt-4 space-y-1.5 rounded-lg border border-hairline bg-canvas p-3 text-xs">
              <div class="flex justify-between">
                <span class="text-ink-muted">Nama Peserta</span>
                <span class="font-bold text-ink">Bima Arya Pratama</span>
              </div>
              <div class="flex justify-between">
                <span class="text-ink-muted">NISN</span>
                <span class="font-mono text-ink">0134567890</span>
              </div>
            </div>

            <div class="mt-3 rounded-lg border border-status-positive-border bg-status-positive-bg py-2 text-center">
              <p class="text-[10px] uppercase tracking-wider text-status-positive">Keputusan Dewan Guru</p>
              <p class="text-lg font-extrabold tracking-widest text-status-positive">LULUS</p>
            </div>

            <div class="mt-4 flex items-center justify-between pt-2 border-t border-hairline">
              <div class="flex items-center gap-2">
                <div class="flex h-11 w-11 items-center justify-center rounded border border-hairline bg-canvas text-primary">
                  <QrCode class="h-7 w-7" />
                </div>
                <span class="text-[10px] text-ink-muted leading-tight max-w-[120px]">
                  Pindai QR untuk validasi keaslian
                </span>
              </div>
              <div class="text-right text-[10px] text-ink-muted">
                <p>Kepala Sekolah</p>
                <p class="mt-3 font-bold text-ink underline">Dra. Siti Aminah, M.Pd.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- 3-Step Flow -->
    <section id="alur" class="border-t border-hairline bg-surface py-14 sm:py-16">
      <div class="mx-auto max-w-6xl px-4 sm:px-6">
        <div class="text-center max-w-2xl mx-auto">
          <p class="text-xs font-bold uppercase tracking-widest text-secondary">Alur Kerja Ringkas</p>
          <h2 class="mt-2 font-serif text-3xl font-medium text-ink">Tiga Langkah Menuju Pengumuman Resmi</h2>
        </div>

        <div class="mt-10 grid gap-6 md:grid-cols-3">
          <div class="rounded-2xl border border-hairline bg-canvas p-6">
            <div class="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-white">
              <Upload class="h-5 w-5" />
            </div>
            <p class="mt-4 text-xs font-bold uppercase tracking-wider text-secondary">Langkah 1</p>
            <h3 class="mt-1 text-lg font-bold text-ink">Unggah Excel &amp; Atur Jadwal</h3>
            <p class="mt-2 text-sm text-ink-muted leading-relaxed">
              Impor data peserta dan nilai dari Excel, pilih kunci cek (NISN/PIN/Tanggal Lahir), lalu kunci jam buka pengumuman di server.
            </p>
          </div>

          <div class="rounded-2xl border border-hairline bg-canvas p-6">
            <div class="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-white">
              <Share2 class="h-5 w-5" />
            </div>
            <p class="mt-4 text-xs font-bold uppercase tracking-wider text-secondary">Langkah 2</p>
            <h3 class="mt-1 text-lg font-bold text-ink">Bagikan Tautan Portal</h3>
            <p class="mt-2 text-sm text-ink-muted leading-relaxed">
              Salin tautan portal sekolah dan format pesan broadcast WhatsApp yang siap dikirim ke grup wali murid.
            </p>
          </div>

          <div class="rounded-2xl border border-hairline bg-canvas p-6">
            <div class="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-white">
              <FileDown class="h-5 w-5" />
            </div>
            <p class="mt-4 text-xs font-bold uppercase tracking-wider text-secondary">Langkah 3</p>
            <h3 class="mt-1 text-lg font-bold text-ink">Cek &amp; Unduh Dokumen Ber-QR</h3>
            <p class="mt-2 text-sm text-ink-muted leading-relaxed">
              Orang tua membuka amplop kabar digital dari HP dan langsung mencetak dokumen resmi A4 lengkap dengan QR Code validasi.
            </p>
          </div>
        </div>
      </div>
    </section>

    <!-- Core Features -->
    <section id="fitur" class="border-t border-hairline py-16 sm:py-20">
      <div class="mx-auto max-w-6xl px-4 sm:px-6">
        <div class="max-w-2xl">
          <p class="text-xs font-bold uppercase tracking-widest text-secondary">Standar Baru Operator Sekolah</p>
          <h2 class="mt-2 font-serif text-3xl font-medium text-ink sm:text-4xl">
            Dirancang untuk keamanan data siswa &amp; ketenangan tim TU.
          </h2>
        </div>

        <div class="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          <div class="rounded-2xl border border-hairline bg-surface p-6">
            <div class="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-white">
              <ShieldCheck class="h-5 w-5" />
            </div>
            <h3 class="mt-4 text-lg font-bold text-ink">Anti-Bocor Data Siswa</h3>
            <p class="mt-2 text-sm leading-relaxed text-ink-muted">
              Daftar siswa tidak pernah dikirim ke browser sebagai JSON publik. Pencarian diproses di server dan hanya menampilkan 1 data jika kunci cocok.
            </p>
          </div>

          <div class="rounded-2xl border border-hairline bg-surface p-6">
            <div class="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-white">
              <Clock class="h-5 w-5" />
            </div>
            <h3 class="mt-4 text-lg font-bold text-ink">Countdown Terkunci Server</h3>
            <p class="mt-2 text-sm leading-relaxed text-ink-muted">
              Jadwal rilis dikunci oleh jam server (WIB, WITA, &amp; WIT). Tidak bisa diakali dengan mengubah jam perangkat.
            </p>
          </div>

          <div class="rounded-2xl border border-hairline bg-surface p-6">
            <div class="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-white">
              <FileSpreadsheet class="h-5 w-5" />
            </div>
            <h3 class="mt-4 text-lg font-bold text-ink">Import Excel &amp; Penomoran Otomatis</h3>
            <p class="mt-2 text-sm leading-relaxed text-ink-muted">
              NISN berawalan nol, format tanggal Excel, hingga penomoran surat dinamis <code>{NO_URUT}</code> diproses otomatis dan aman.
            </p>
          </div>

          <div class="rounded-2xl border border-hairline bg-surface p-6">
            <div class="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-white">
              <QrCode class="h-5 w-5" />
            </div>
            <h3 class="mt-4 text-lg font-bold text-ink">Cetak PDF A4 + QR Code</h3>
            <p class="mt-2 text-sm leading-relaxed text-ink-muted">
              Peserta yang lolos dapat langsung mencetak SKL, Bukti SPMB, atau Surat Kelas dalam format A4 berkop surat resmi dan QR verifikasi.
            </p>
          </div>

          <div class="rounded-2xl border border-hairline bg-surface p-6">
            <div class="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-white">
              <BarChart3 class="h-5 w-5" />
            </div>
            <h3 class="mt-4 text-lg font-bold text-ink">Pantau Siapa yang Sudah Cek</h3>
            <p class="mt-2 text-sm leading-relaxed text-ink-muted">
              Dashboard mencatat waktu peserta pertama kali membuka pengumuman serta menyediakan ekspor rekap Excel untuk wali kelas.
            </p>
          </div>

          <div class="rounded-2xl border border-hairline bg-surface p-6">
            <div class="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-white">
              <Lock class="h-5 w-5" />
            </div>
            <h3 class="mt-4 text-lg font-bold text-ink">Kepatuhan UU PDP</h3>
            <p class="mt-2 text-sm leading-relaxed text-ink-muted">
              Dilengkapi fitur pembersihan massal data peserta setelah masa pengumuman selesai agar data pribadi siswa tetap terlindungi.
            </p>
          </div>
        </div>
      </div>
    </section>

    <!-- Interactive Live Demo -->
    <section id="demo" class="border-t border-hairline bg-surface py-16 sm:py-20">
      <div class="mx-auto max-w-6xl px-4 sm:px-6">
        <div class="text-center max-w-2xl mx-auto">
          <p class="text-xs font-bold uppercase tracking-widest text-secondary">Coba Langsung Tanpa Daftar</p>
          <h2 class="mt-2 font-serif text-3xl font-medium text-ink">
            Dua Simulasi Portal Peserta
          </h2>
          <p class="mt-2 text-sm text-ink-muted">
            Uji pengalaman orang tua &amp; siswa saat membuka portal yang sudah rilis maupun yang masih terkunci countdown server.
          </p>
        </div>

        <div class="mt-10 grid gap-6 md:grid-cols-2">
          <div class="rounded-2xl border border-hairline bg-canvas p-7 flex flex-col justify-between">
            <div>
              <span class="inline-block rounded-full bg-status-positive-bg px-3 py-1 text-xs font-semibold text-status-positive">
                Portal Terbuka · Contoh Lengkap
              </span>
              <h3 class="mt-4 text-xl font-bold text-ink">SD Negeri Merdeka 01 (Demo)</h3>
              <p class="mt-2 text-sm text-ink-muted">
                Coba cek kelulusan siswa fiktif, lihat status <strong>LULUS</strong> vs <strong>DITUNDA</strong>, serta pratinjau cetak dokumen <strong>PDF SKL + QR Code</strong>.
              </p>
              <div class="mt-4 rounded-xl border border-hairline bg-surface p-3 text-xs font-mono text-ink space-y-1">
                <div>• Bima (LULUS + SKL): NISN <strong>0134567890</strong> · Tgl <strong>2014-05-12</strong></div>
                <div>• Rafi (DITUNDA): NISN <strong>0131122334</strong> · Tgl <strong>2014-02-14</strong></div>
              </div>
            </div>
            <NuxtLink
              to="/s/sdn-merdeka-01-demo"
              class="mt-6 inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white hover:bg-primary-hover transition"
            >
              <span>Buka Demo Portal &amp; SKL</span>
              <ArrowRight class="h-4 w-4" />
            </NuxtLink>
          </div>

          <div class="rounded-2xl border border-hairline bg-canvas p-7 flex flex-col justify-between">
            <div>
              <span class="inline-block rounded-full bg-status-pending-bg px-3 py-1 text-xs font-semibold text-status-pending">
                Countdown Terkunci Server
              </span>
              <h3 class="mt-4 text-xl font-bold text-ink">SMPN Nusantara (Demo Countdown)</h3>
              <p class="mt-2 text-sm text-ink-muted">
                Simulasi portal sebelum jam rilis pengumuman. Form cek disembunyikan oleh server dan hitung mundur tersinkronisasi otomatis.
              </p>
              <div class="mt-4 rounded-xl border border-hairline bg-surface p-3 text-xs text-ink-muted">
                Operator tetap dapat menguji portal sebelum hari-H menggunakan <em>Preview Token</em> rahasia dari dashboard.
              </div>
            </div>
            <NuxtLink
              to="/s/smpn-nusantara-countdown-demo"
              class="mt-6 inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-hairline bg-surface px-5 py-3 text-sm font-semibold text-ink hover:bg-primary-soft transition"
            >
              <span>Lihat Demo Countdown</span>
              <ArrowRight class="h-4 w-4" />
            </NuxtLink>
          </div>
        </div>
      </div>
    </section>

    <!-- Pricing -->
    <section id="harga" class="border-t border-hairline py-16 sm:py-20">
      <div class="mx-auto max-w-5xl px-4 sm:px-6">
        <div class="text-center max-w-2xl mx-auto">
          <p class="text-xs font-bold uppercase tracking-widest text-secondary">Harga Transparan &amp; Ramah SPJ BOS</p>
          <h2 class="mt-2 font-serif text-3xl font-medium text-ink">
            Gratis Selamanya untuk Starter, atau Pro Sekolah Rp 299K Sekali Bayar.
          </h2>
        </div>

        <div class="mt-10 grid gap-6 md:grid-cols-2">
          <!-- Starter Tier -->
          <div class="rounded-2xl border border-hairline bg-surface p-7 flex flex-col justify-between">
            <div>
              <div class="flex items-center justify-between">
                <h3 class="text-lg font-bold text-ink">Starter Sekolah</h3>
                <span class="rounded-full bg-canvas border border-hairline px-3 py-1 text-xs font-semibold text-ink">Gratis Selamanya</span>
              </div>
              <div class="mt-4 flex items-baseline gap-1">
                <span class="text-3xl font-extrabold text-ink">Rp 0</span>
                <span class="text-sm text-ink-muted">/ selamanya</span>
              </div>
              <p class="mt-2 text-sm text-ink-muted">
                Cocok untuk sekolah kecil atau uji coba portal resmi sebelum hari pengumuman.
              </p>
              <ul class="mt-6 space-y-3 text-sm text-ink">
                <li class="flex items-start gap-2.5">
                  <CheckCircle2 class="h-4 w-4 text-status-positive shrink-0 mt-0.5" />
                  <span>Maksimal <strong>1 Event Aktif</strong> &amp; <strong>{{ freeLimit }} peserta</strong>/event</span>
                </li>
                <li class="flex items-start gap-2.5">
                  <CheckCircle2 class="h-4 w-4 text-status-positive shrink-0 mt-0.5" />
                  <span>Sudah termasuk <strong>Cetak Dokumen PDF A4 + QR Code</strong></span>
                </li>
                <li class="flex items-start gap-2.5">
                  <CheckCircle2 class="h-4 w-4 text-status-positive shrink-0 mt-0.5" />
                  <span>Countdown terkunci server &amp; Import Excel 1-klik</span>
                </li>
                <li class="flex items-start gap-2.5">
                  <CheckCircle2 class="h-4 w-4 text-status-positive shrink-0 mt-0.5" />
                  <span>Footer standar <em>Powered by Kabary · Awanbeo</em></span>
                </li>
              </ul>
            </div>
            <NuxtLink
              to="/register"
              class="mt-8 inline-flex min-h-[48px] items-center justify-center rounded-xl border border-primary bg-surface px-5 py-3 text-sm font-semibold text-primary hover:bg-primary-soft transition"
            >
              Mulai Gratis Sekarang
            </NuxtLink>
          </div>

          <!-- Pro Tier -->
          <div class="rounded-2xl border-2 border-primary bg-surface p-7 shadow-lg flex flex-col justify-between relative">
            <div>
              <div class="flex items-center justify-between">
                <h3 class="text-lg font-bold text-ink">Pro Sekolah</h3>
                <span class="rounded-full bg-accent-soft px-3 py-1 text-xs font-bold text-accent">Paling Populer</span>
              </div>
              <div class="mt-4 flex items-baseline gap-1">
                <span class="text-3xl font-extrabold text-ink">Rp 299.000</span>
                <span class="text-sm text-ink-muted">/ sekali bayar permanen</span>
              </div>
              <p class="mt-2 text-sm text-ink-muted">
                Aktif permanen per akun sekolah untuk Kelulusan, SPMB/PPDB, dan Pembagian Kelas setiap tahun.
              </p>
              <ul class="mt-6 space-y-3 text-sm text-ink">
                <li class="flex items-start gap-2.5">
                  <CheckCircle2 class="h-4 w-4 text-status-positive shrink-0 mt-0.5" />
                  <span><strong>Event &amp; Peserta Tanpa Batas</strong> (sesuai Fair Use)</span>
                </li>
                <li class="flex items-start gap-2.5">
                  <CheckCircle2 class="h-4 w-4 text-status-positive shrink-0 mt-0.5" />
                  <span>Semua preset dokumen (<strong>SKL, SPMB, Kelas, Seleksi</strong>)</span>
                </li>
                <li class="flex items-start gap-2.5">
                  <CheckCircle2 class="h-4 w-4 text-status-positive shrink-0 mt-0.5" />
                  <span>Badge minimal profesional di halaman cetak &amp; portal</span>
                </li>
                <li class="flex items-start gap-2.5">
                  <CheckCircle2 class="h-4 w-4 text-status-positive shrink-0 mt-0.5" />
                  <span><strong>Kwitansi Resmi SPJ Dana BOS</strong> siap cetak</span>
                </li>
              </ul>
            </div>
            <NuxtLink
              to="/register"
              class="mt-8 inline-flex min-h-[48px] items-center justify-center rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white hover:bg-primary-hover transition"
            >
              Daftar &amp; Aktifkan Pro Sekolah
            </NuxtLink>
          </div>
        </div>

        <!-- Optional Add-ons -->
        <div class="mt-8 rounded-2xl border border-hairline bg-surface p-6">
          <p class="text-xs font-bold uppercase tracking-wider text-accent">Add-on Opsional</p>
          <div class="mt-3 grid gap-4 sm:grid-cols-3 text-xs text-ink-muted">
            <div>
              <p class="font-bold text-ink">White-Label &amp; Custom Domain</p>
              <p class="mt-1">Gunakan domain resmi sekolah sendiri untuk portal pengumuman.</p>
            </div>
            <div>
              <p class="font-bold text-ink">Paket Prestige / Perayaan</p>
              <p class="mt-1">Tambahan foto gedung sekolah, foto Kepsek, dan animasi perayaan.</p>
            </div>
            <div>
              <p class="font-bold text-ink">Jasa Setup Kilat (Rp 50K–100K/event)</p>
              <p class="mt-1">Tim Awanbeo bantu rapikan Excel, kop surat, hingga portal siap tayang.</p>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Footer -->
    <footer class="border-t border-hairline bg-surface py-10">
      <div class="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-xs text-ink-muted sm:flex-row sm:px-6">
        <div class="flex items-center gap-2">
          <BrandMark :size="24" />
          <p>
            &copy; {{ new Date().getFullYear() }} Kabary by
            <a href="https://awanbeo.my.id" target="_blank" class="font-semibold text-primary hover:underline">Awanbeo</a>.
          </p>
        </div>
        <div class="flex flex-wrap items-center gap-4">
          <NuxtLink to="/s/sdn-merdeka-01-demo" class="hover:text-primary">Demo Portal</NuxtLink>
          <NuxtLink to="/privacy" class="hover:text-primary">Kebijakan Privasi</NuxtLink>
          <NuxtLink to="/terms" class="hover:text-primary">Syarat &amp; Ketentuan</NuxtLink>
          <NuxtLink to="/login" class="hover:text-primary">Dashboard Operator</NuxtLink>
          <NuxtLink to="/admin" class="hover:text-primary">Admin</NuxtLink>
        </div>
      </div>
    </footer>
  </div>
</template>
