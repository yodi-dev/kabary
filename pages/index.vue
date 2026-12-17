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
  BarChart3
} from 'lucide-vue-next'

const config = useRuntimeConfig()
const freeLimit = config.public.freeStudentLimit
</script>

<template>
  <div class="min-h-screen bg-canvas text-navy-900">
    <!-- Top Navbar -->
    <header class="sticky top-0 z-30 border-b border-hairline bg-canvas/90 backdrop-blur-md">
      <div class="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
        <NuxtLink to="/" class="flex items-center gap-2.5">
          <div class="flex h-9 w-9 items-center justify-center rounded-xl bg-navy-900 text-white font-serif font-semibold text-lg">
            K
          </div>
          <div>
            <span class="block text-base font-bold tracking-tight text-navy-900 leading-none">Kabary</span>
            <span class="block text-[11px] font-medium text-navy-500">by Awanbeo</span>
          </div>
        </NuxtLink>

        <nav class="hidden items-center gap-6 text-sm font-medium text-navy-700 md:flex">
          <a href="#fitur" class="hover:text-navy-900 transition">Fitur</a>
          <a href="#demo" class="hover:text-navy-900 transition">Demo Live</a>
          <a href="#harga" class="hover:text-navy-900 transition">Harga</a>
        </nav>

        <div class="flex items-center gap-2.5">
          <NuxtLink
            to="/login"
            class="rounded-xl px-3.5 py-2 text-sm font-semibold text-navy-800 hover:bg-navy-50 transition"
          >
            Masuk
          </NuxtLink>
          <NuxtLink
            to="/register"
            class="rounded-xl bg-navy-900 px-4 py-2 text-sm font-semibold text-white hover:bg-navy-800 transition shadow-sm"
          >
            Daftar Sekolah
          </NuxtLink>
        </div>
      </div>
    </header>

    <!-- Hero -->
    <section class="mx-auto max-w-6xl px-4 pt-14 pb-16 sm:px-6 md:pt-20 md:pb-24">
      <div class="mx-auto max-w-3xl text-center">
        <div class="inline-flex items-center gap-2 rounded-full border border-navy-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-navy-700 shadow-sm mb-6">
          <Sparkles class="h-3.5 w-3.5 text-navy-600" />
          <span>Platform Self-Service Pengumuman Sekolah · Ekosistem Awanbeo</span>
        </div>

        <h1 class="font-serif text-4xl font-medium tracking-tight text-navy-950 sm:text-5xl md:text-[54px] md:leading-[1.12]">
          Portal Pengumuman Resmi &amp; SKL Digital Sekolah, <span class="italic text-navy-600">Siap dalam 5 Menit.</span>
        </h1>

        <p class="mt-5 text-base leading-relaxed text-navy-700 sm:text-lg">
          Satu platform untuk Kelulusan, PPDB/SPMB, hingga Pembagian Kelas. Upload Excel, kunci jadwal rilis lewat server, dan terbitkan Surat Keterangan Lulus (SKL) PDF lengkap dengan QR Code verifikasi keaslian.
        </p>

        <div class="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <NuxtLink
            to="/register"
            class="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-navy-900 px-6 py-3.5 text-sm font-semibold text-white hover:bg-navy-800 transition shadow-md"
          >
            <span>Buat Portal Sekolah Gratis</span>
            <ArrowRight class="h-4 w-4" />
          </NuxtLink>
          <a
            href="#demo"
            class="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl border border-hairline bg-white px-6 py-3.5 text-sm font-semibold text-navy-800 hover:bg-navy-50 transition"
          >
            <span>Lihat Demo Portal Siswa</span>
          </a>
        </div>

        <p class="mt-4 text-xs text-navy-500">
          Gratis selamanya untuk sekolah s.d. {{ freeLimit }} siswa · Tanpa kartu kredit · Cocok untuk SD, SMP, SMA/SMK, &amp; Madrasah
        </p>
      </div>
    </section>

    <!-- Core Features -->
    <section id="fitur" class="border-t border-hairline bg-white py-16 sm:py-20">
      <div class="mx-auto max-w-6xl px-4 sm:px-6">
        <div class="max-w-2xl">
          <p class="text-xs font-bold uppercase tracking-widest text-navy-500">Standar Baru Operator Sekolah</p>
          <h2 class="mt-2 font-serif text-3xl font-medium text-navy-950 sm:text-4xl">
            Dirancang khusus untuk keamanan data siswa &amp; kemudahan TU.
          </h2>
        </div>

        <div class="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          <div class="rounded-2xl border border-hairline bg-canvas/50 p-6">
            <div class="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-900 text-white">
              <ShieldCheck class="h-5 w-5" />
            </div>
            <h3 class="mt-4 text-lg font-bold text-navy-900">Anti-Bocor Data Siswa</h3>
            <p class="mt-2 text-sm leading-relaxed text-navy-700">
              Data siswa tidak pernah dikirim ke browser sebagai file JSON publik. Pencarian diproses di server dan hanya menampilkan 1 data jika NISN &amp; Tanggal Lahir cocok.
            </p>
          </div>

          <div class="rounded-2xl border border-hairline bg-canvas/50 p-6">
            <div class="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-900 text-white">
              <Clock class="h-5 w-5" />
            </div>
            <h3 class="mt-4 text-lg font-bold text-navy-900">Countdown Terkunci Server</h3>
            <p class="mt-2 text-sm leading-relaxed text-navy-700">
              Jadwal rilis dikunci oleh jam server (mendukung WIB, WITA, &amp; WIT). Siswa tidak bisa mengakali pengumuman dengan memajukan jam di HP.
            </p>
          </div>

          <div class="rounded-2xl border border-hairline bg-canvas/50 p-6">
            <div class="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-900 text-white">
              <FileSpreadsheet class="h-5 w-5" />
            </div>
            <h3 class="mt-4 text-lg font-bold text-navy-900">Import Excel 1-Klik</h3>
            <p class="mt-2 text-sm leading-relaxed text-navy-700">
              Unduh template Excel resmi, isi data siswa &amp; nilai per mata pelajaran, lalu upload. NISN berawalan nol (0) dan format tanggal Excel otomatis dinormalisasi.
            </p>
          </div>

          <div class="rounded-2xl border border-hairline bg-canvas/50 p-6">
            <div class="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-900 text-white">
              <QrCode class="h-5 w-5" />
            </div>
            <h3 class="mt-4 text-lg font-bold text-navy-900">Cetak PDF SKL + QR Code</h3>
            <p class="mt-2 text-sm leading-relaxed text-navy-700">
              Siswa yang lulus langsung dapat mencetak Surat Keterangan Lulus (SKL) A4 berkop surat resmi sekolah, tanda tangan Kepsek, nilai, dan QR Code validasi.
            </p>
          </div>

          <div class="rounded-2xl border border-hairline bg-canvas/50 p-6">
            <div class="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-900 text-white">
              <BarChart3 class="h-5 w-5" />
            </div>
            <h3 class="mt-4 text-lg font-bold text-navy-900">Pantau Siapa yang Sudah Cek</h3>
            <p class="mt-2 text-sm leading-relaxed text-navy-700">
              Dashboard operator mencatat waktu siswa pertama kali membuka pengumuman. Wali kelas bisa mengekspor rekap Excel untuk melihat siswa yang belum mengecek.
            </p>
          </div>

          <div class="rounded-2xl border border-hairline bg-canvas/50 p-6">
            <div class="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-900 text-white">
              <Lock class="h-5 w-5" />
            </div>
            <h3 class="mt-4 text-lg font-bold text-navy-900">Multiguna Sepanjang Tahun</h3>
            <p class="mt-2 text-sm leading-relaxed text-navy-700">
              Selain pengumuman kelulusan, sekolah juga bisa membuat portal pengumuman seleksi SPMB / PPDB maupun pembagian kelas baru dalam satu akun.
            </p>
          </div>
        </div>
      </div>
    </section>

    <!-- Interactive Live Demo -->
    <section id="demo" class="border-t border-hairline py-16 sm:py-20">
      <div class="mx-auto max-w-6xl px-4 sm:px-6">
        <div class="text-center max-w-2xl mx-auto">
          <p class="text-xs font-bold uppercase tracking-widest text-navy-500">Coba Langsung Tanpa Daftar</p>
          <h2 class="mt-2 font-serif text-3xl font-medium text-navy-950">
            Dua Simulasi Portal Siswa
          </h2>
          <p class="mt-2 text-sm text-navy-700">
            Uji pengalaman orang tua &amp; siswa saat membuka portal pengumuman yang sudah rilis maupun yang masih terkunci countdown server.
          </p>
        </div>

        <div class="mt-10 grid gap-6 md:grid-cols-2">
          <div class="rounded-2xl border border-hairline bg-white p-7 shadow-sm flex flex-col justify-between">
            <div>
              <span class="inline-block rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                Portal Terbuka · Paket Pro
              </span>
              <h3 class="mt-4 text-xl font-bold text-navy-900">SD Negeri Merdeka 01 (Demo)</h3>
              <p class="mt-2 text-sm text-navy-700">
                Coba cek kelulusan siswa fiktif, lihat status <strong>LULUS</strong> vs <strong>DITUNDA</strong>, serta pratinjau cetak dokumen <strong>PDF SKL + QR Code</strong>.
              </p>
              <div class="mt-4 rounded-xl bg-canvas p-3 text-xs font-mono text-navy-700 space-y-1">
                <div>• Bima (LULUS + SKL): NISN <strong>0134567890</strong> · Tgl <strong>2014-05-12</strong></div>
                <div>• Rafi (DITUNDA): NISN <strong>0131122334</strong> · Tgl <strong>2014-02-14</strong></div>
              </div>
            </div>
            <NuxtLink
              to="/s/sdn-merdeka-01-demo"
              class="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-navy-900 px-5 py-3 text-sm font-semibold text-white hover:bg-navy-800 transition"
            >
              <span>Buka Demo Portal &amp; SKL</span>
              <ArrowRight class="h-4 w-4" />
            </NuxtLink>
          </div>

          <div class="rounded-2xl border border-hairline bg-white p-7 shadow-sm flex flex-col justify-between">
            <div>
              <span class="inline-block rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">
                Countdown Terkunci Server
              </span>
              <h3 class="mt-4 text-xl font-bold text-navy-900">SMPN Nusantara (Demo Countdown)</h3>
              <p class="mt-2 text-sm text-navy-700">
                Simulasi portal sebelum jam rilis pengumuman. Form NISN disembunyikan oleh server dan hitung mundur tersinkronisasi otomatis dengan waktu server.
              </p>
              <div class="mt-4 rounded-xl bg-canvas p-3 text-xs text-navy-700">
                Mode operator dapat menembus countdown menggunakan <em>Preview Token</em> rahasia dari dashboard sekolah untuk uji coba sebelum hari-H.
              </div>
            </div>
            <NuxtLink
              to="/s/smpn-nusantara-countdown-demo"
              class="mt-6 inline-flex items-center justify-center gap-2 rounded-xl border border-navy-200 bg-navy-50 px-5 py-3 text-sm font-semibold text-navy-900 hover:bg-navy-100 transition"
            >
              <span>Lihat Demo Countdown</span>
              <ArrowRight class="h-4 w-4" />
            </NuxtLink>
          </div>
        </div>
      </div>
    </section>

    <!-- Pricing -->
    <section id="harga" class="border-t border-hairline bg-white py-16 sm:py-20">
      <div class="mx-auto max-w-5xl px-4 sm:px-6">
        <div class="text-center max-w-2xl mx-auto">
          <p class="text-xs font-bold uppercase tracking-widest text-navy-500">Harga Transparan &amp; Ramah BOS</p>
          <h2 class="mt-2 font-serif text-3xl font-medium text-navy-950">
            Mulai Gratis, Upgrade Hanya Saat Butuh SKL Digital.
          </h2>
        </div>

        <div class="mt-10 grid gap-6 md:grid-cols-2">
          <!-- Free Tier -->
          <div class="rounded-2xl border border-hairline bg-canvas/40 p-7 flex flex-col justify-between">
            <div>
              <div class="flex items-center justify-between">
                <h3 class="text-lg font-bold text-navy-900">Starter Sekolah</h3>
                <span class="rounded-full bg-navy-100 px-3 py-1 text-xs font-semibold text-navy-800">Gratis</span>
              </div>
              <div class="mt-4 flex items-baseline gap-1">
                <span class="text-3xl font-extrabold text-navy-950">Rp 0</span>
                <span class="text-sm text-navy-500">/ selamanya</span>
              </div>
              <p class="mt-2 text-sm text-navy-700">
                Cocok untuk SD kecil atau uji coba sistem sebelum hari pengumuman.
              </p>
              <ul class="mt-6 space-y-3 text-sm text-navy-800">
                <li class="flex items-start gap-2.5">
                  <CheckCircle2 class="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>Maksimal <strong>{{ freeLimit }} siswa</strong> per pengumuman</span>
                </li>
                <li class="flex items-start gap-2.5">
                  <CheckCircle2 class="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>Link portal khusus sekolah (<code>/s/nama-sekolah</code>)</span>
                </li>
                <li class="flex items-start gap-2.5">
                  <CheckCircle2 class="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>Import Excel &amp; Countdown terkunci server</span>
                </li>
                <li class="flex items-start gap-2.5">
                  <CheckCircle2 class="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>Statistik real-time siswa yang sudah cek</span>
                </li>
              </ul>
            </div>
            <NuxtLink
              to="/register"
              class="mt-8 inline-flex items-center justify-center rounded-xl border border-navy-900 bg-white px-5 py-3 text-sm font-semibold text-navy-900 hover:bg-navy-50 transition"
            >
              Mulai Gratis Sekarang
            </NuxtLink>
          </div>

          <!-- Pro Tier -->
          <div class="rounded-2xl border-2 border-navy-900 bg-white p-7 shadow-lg flex flex-col justify-between relative">
            <div>
              <div class="flex items-center justify-between">
                <h3 class="text-lg font-bold text-navy-900">Pro Sekolah</h3>
                <span class="rounded-full bg-navy-900 px-3 py-1 text-xs font-semibold text-white">Paling Populer</span>
              </div>
              <div class="mt-4 flex items-baseline gap-1">
                <span class="text-3xl font-extrabold text-navy-950">Rp 149.000</span>
                <span class="text-sm text-navy-500">/ event pengumuman</span>
              </div>
              <p class="mt-2 text-sm text-navy-700">
                Bayar sekali per event via QRIS/Transfer, langsung aktif dengan kode lisensi.
              </p>
              <ul class="mt-6 space-y-3 text-sm text-navy-800">
                <li class="flex items-start gap-2.5">
                  <CheckCircle2 class="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span><strong>Siswa Tanpa Batas</strong> (ratusan hingga ribuan siswa)</span>
                </li>
                <li class="flex items-start gap-2.5">
                  <CheckCircle2 class="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span><strong>Cetak PDF SKL Resmi (A4)</strong> dengan Kop Surat &amp; TTD Kepsek</span>
                </li>
                <li class="flex items-start gap-2.5">
                  <CheckCircle2 class="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span><strong>Tabel Nilai Mata Pelajaran</strong> otomatis dari Excel</span>
                </li>
                <li class="flex items-start gap-2.5">
                  <CheckCircle2 class="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span><strong>QR Code Verifikasi Keaslian</strong> di setiap dokumen SKL</span>
                </li>
              </ul>
            </div>
            <NuxtLink
              to="/register"
              class="mt-8 inline-flex items-center justify-center rounded-xl bg-navy-900 px-5 py-3 text-sm font-semibold text-white hover:bg-navy-800 transition"
            >
              Daftar &amp; Aktifkan Pro
            </NuxtLink>
          </div>
        </div>
      </div>
    </section>

    <!-- Footer -->
    <footer class="border-t border-hairline bg-canvas py-10">
      <div class="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-xs text-navy-600 sm:flex-row sm:px-6">
        <p>&copy; {{ new Date().getFullYear() }} Kabary by <a href="https://awanbeo.my.id" target="_blank" class="font-semibold text-navy-900 hover:underline">Awanbeo</a>. Rekayasa Web &amp; Produk Digital Mandiri.</p>
        <div class="flex items-center gap-4">
          <NuxtLink to="/s/sdn-merdeka-01-demo" class="hover:text-navy-900">Demo Portal</NuxtLink>
          <NuxtLink to="/login" class="hover:text-navy-900">Dashboard Operator</NuxtLink>
          <NuxtLink to="/admin" class="hover:text-navy-900">Admin Lisensi</NuxtLink>
        </div>
      </div>
    </footer>
  </div>
</template>
