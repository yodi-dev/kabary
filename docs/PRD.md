# Product Requirements Document (PRD) — Kabary by Awanbeo

| Atribut | Detail |
| :--- | :--- |
| **Nama Produk** | **Kabary by Awanbeo** |
| **Domain Target** | `https://kabary.awanbeo.my.id` |
| **Ekosistem** | Produk Digital Mandiri Awanbeo (`awanbeo.my.id` — selaras dengan Kasiry, Cataty, Undangy, Pesany) |
| **Model Bisnis** | Self-Service B2B SaaS (Starter Gratis + Pro Sekolah Rp 299.000 Sekali Bayar + Add-on Gengsi & Layanan) |
| **Dokumen Terkait** | [SITEMAP.md](./SITEMAP.md) · [USERFLOW.md](./USERFLOW.md) · [SYSTEM-SPEC.md](./SYSTEM-SPEC.md) · [DATA-API-SPEC.md](./DATA-API-SPEC.md) · [DESIGN-SYSTEM.md](./DESIGN-SYSTEM.md) |
| **Status Dokumen** | Final Baseline v1.0 — Siap ke Tahap 2 (Analisis & Kebutuhan Sistem) |
| **Tanggal Pembaruan** | 17 Desember 2026 |

---

## 1. Ringkasan Eksekutif & Visi Produk

**Kabary by Awanbeo** (dari kata *kabar resmi*) adalah platform *self-service* portal pengumuman resmi dan penerbitan dokumen keterangan digital berbasis web.

* **Target Pasar Utama (Beachhead):** Sekolah & Madrasah di Indonesia (SD/MI, SMP/MTs, SMA/SMK/MA) untuk kebutuhan tahunan yang berulang. Pada landing page dan materi promosi awal, **Pengumuman Kelulusan Sekolah** dijadikan studi kasus utama yang paling mudah dipahami.
* **Perluasan Pasar (Scope Generik):** Arsitektur Kabary dirancang agar tetap natural dipakai oleh **lembaga kursus/pelatihan, pesantren, panitia lomba/beasiswa, kampus, dan instansi daerah** untuk segala jenis pengumuman hasil seleksi atau penetapan status.
* **Strategi Anti-Musiman:** Satu akun penyelenggara dapat mengelola banyak portal event sepanjang tahun ajaran:
  1. **Mei–Juni:** Pengumuman Kelulusan + Cetak SKL Resmi.
  2. **Juni–Juli:** Pengumuman Seleksi SPMB / PPDB + Bukti Diterima & Pembagian Kelas.
  3. **Sepanjang Tahun:** Pengumuman penerima beasiswa/PIP, seleksi OSIS/ekskul, rekrutmen panitia, atau penetapan peserta ujian.

---

## 2. Masalah & Proposisi Nilai

| Masalah Cara Lama (JSON Statis / Google Form / PDF Massal) | Solusi Kabary by Awanbeo |
| :--- | :--- |
| File JSON atau PDF daftar peserta bisa diunduh siapa saja sebelum jadwal rilis (kebocoran data pribadi). | Data tersimpan aman di database server. Portal hanya mengembalikan **1 data peserta** jika kombinasi kunci verifikasi cocok. |
| Countdown berbasis jam perangkat HP mudah diakali dengan memajukan jam sistem. | **Countdown terkunci server** (UTC ISO + offset `WIB`/`WITA`/`WIT`). API menolak pengecekan (`403`) sebelum waktu server tiba. |
| Panitia/TU repot membuat surat keterangan satu per satu di Word dan menempel TTD manual. | **Auto-generate Dokumen Resmi PDF A4** berkop instansi, tabel nilai/atribut dinamis, TTD pimpinan, dan **QR Code verifikasi**. |
| Sulit melacak peserta mana yang sudah/belum membuka hasil pengumuman. | Dashboard mencatat `checked_count` dan waktu buka pertama, lengkap dengan ekspor rekap `.xlsx`. |

---

## 3. Spesifikasi Fungsional Produk

### 3.1. Sistem Multi-Event & Preset Status
Setiap event pengumuman memilih salah satu preset agar teks hasil, warna status, dan templat dokumen sesuai konteks:

| Preset Event | Contoh Penggunaan | Pilihan Status Default | Dokumen Resmi (Starter & Pro) |
| :--- | :--- | :--- | :--- |
| `KELULUSAN` | Kelulusan SD, SMP, SMA/SMK, Madrasah | `LULUS`, `TIDAK LULUS`, `DITUNDA` | Surat Keterangan Lulus (SKL) + Nilai Mapel |
| `PPDB` / `SPMB` | Penerimaan Peserta Didik Baru | `DITERIMA`, `CADANGAN`, `BELUM DITERIMA` | Bukti Diterima & Info Daftar Ulang |
| `PEMBAGIAN_KELAS` | Penempatan Rombel / Wali Kelas | `DITETAPKAN` | Kartu Penempatan Kelas (Opsional) |
| `SELEKSI_UMUM` | Beasiswa, Lomba, OSIS, Kursus, Instansi | `LOLOS`, `TIDAK LOLOS`, `VERIFIKASI` | Surat Keterangan Hasil Seleksi |

### 3.2. Kunci Verifikasi Peserta yang Fleksibel
* **Kondisi Saat Ini (MVP):** Menggunakan `NISN` + `Tanggal Lahir`.
* **Spesifikasi Target Kabary:** Operator dapat memilih label kunci utama per event sesuai kebutuhan peserta:
  * **Kunci Primer:** `NISN`, `Nomor Pendaftaran`, `Nomor Peserta`, atau `NIK/ID Peserta` (normalisasi otomatis menjaga angka `0` di depan).
  * **Kunci Sekunder:** `Tanggal Lahir` (format fleksibel `YYYY-MM-DD`, `DD/MM/YYYY`, dan Excel serial date) atau `PIN / Kode Akses` (untuk event non-siswa seperti lomba/umum).

### 3.3. Portal Publik & Countdown Server
* URL unik per event: `/s/[slug]` dengan pilihan tema warna (`navy`, `emerald`, `maroon`, `royal`).
* Waktu rilis disimpan dalam UTC ISO dan ditampilkan sesuai zona waktu (`WIB`, `WITA`, `WIT`).
* Mode **Pratinjau Operator** (`?preview=<preview_token>`) memungkinkan pengujian sebelum hari-H tanpa membuka akses publik dan tanpa mencatat statistik buka peserta.
* **OG Meta Dinamis (Fase 2):** Pratinjau tautan WhatsApp menampilkan judul event dan nama sekolah/instansi.

### 3.4. Manajemen Peserta & Import/Export Excel
* Unduh template `.xlsx` siap pakai sesuai struktur kolom event.
* Upload `.xlsx` / `.csv` dengan pratinjau validasi per baris sebelum disimpan (`upsert` atau `replace`).
* Ekstraksi otomatis kolom dinamis berawalan `Nilai:` atau `Mapel:` (dan atribut tambahan) ke dalam `grades_json` serta kalkulasi rata-rata otomatis.
* Ekspor rekap pembukaan pengumuman ke `.xlsx` untuk tindak lanjut wali kelas/panitia.

### 3.5. Dokumen Resmi PDF A4 & Verifikasi QR Code
* Kop surat kustom (2 baris instansi/yayasan, nama sekolah/lembaga, NPSN/ID, alamat, logo) dan blok tanda tangan pimpinan (nama, NIP/jabatan, gambar TTD/stempel).
* Dukungan penomoran surat dinamis per peserta (mis. pola `{NO_URUT}` atau kolom `Nomor Surat` di Excel — Fase 2).
* Setiap dokumen menyematkan SVG QR Code menuju `/verify/[token]` untuk validasi keaslian publik oleh pihak ketiga.

---

## 4. Model Bisnis & Monetisasi

### 4.1. Paket Inti (Core)
| Komponen | Starter (Gratis Selamanya) | Pro Sekolah (Rp 299.000 Sekali Bayar) |
| :--- | :--- | :--- |
| **Cakupan Lisensi** | Level Akun (Maks. **1 Event Aktif**) | **Permanen per Akun Sekolah** (Event Tanpa Batas) |
| **Kuota Peserta** | Maksimal **50 peserta** | **Tanpa Batas** (sesuai kebijakan *Fair Use* retensi data) |
| **Fitur Inti Portal & Excel** | Lengkap (Countdown Server, Import/Export Excel, Statistik) | Lengkap |
| **Cetak Dokumen PDF A4 + QR** | **Ya** (Template Standar — mesin promosi viral) | **Ya** (Semua Preset Template Dokumen Resmi) |
| **Branding Footer** | *Powered by Kabary · Awanbeo* | Badge minimal (*Terverifikasi oleh Kabary Digital*) |
| **Aktivasi & Bukti Bayar** | Otomatis saat daftar | 1x Kode Lisensi `KABARY-PRO-...` via QRIS/Transfer + Kwitansi PDF SPJ BOS |

### 4.2. Add-on Opsional (Gengsi, Estetika & Layanan)
Sumber pendapatan tambahan di atas lisensi inti tanpa memaksa sekolah berlangganan:
1. **White-Label & Custom Domain Sekolah:** Menghilangkan seluruh branding Kabary/Awanbeo dan memakai domain resmi sekolah (mis. `kelulusan.sdn206.sch.id`).
2. **Paket Tampilan *Prestige / Perayaan*:** Animasi amplop digital terbuka & confetti saat dinyatakan lulus/diterima, header foto gedung/angkatan, sambutan foto Kepala Sekolah, serta pilihan bingkai dokumen/sertifikat elegan.
3. **Jasa Terima Beres / Setup Kilat (Rp 50.000 – Rp 100.000 / event):** Tim Awanbeo merapikan data Excel mentah, meng-crop tanda tangan/stempel transparan, dan mengonfigurasi portal hingga siap rilis.

---

## 5. Arsitektur Teknis, Keamanan & Kepatuhan

* **Stack & Infrastruktur (Biaya Rp 0):** Nuxt 3 (`cloudflare-pages` preset), Vue 3, Tailwind CSS, SheetJS (`xlsx`), `qrcode`. Database menggunakan **Cloudflare D1** di produksi dan **Node 22 `node:sqlite`** di lokal ([db.ts](file:///d:/web/pengumuman-kelulusan/server/utils/db.ts)); aset logo/TTD menggunakan **Cloudflare R2** dengan fallback tabel `media_files`.
* **Keamanan:**
  * Password operator di-hash dengan `PBKDF2-SHA256` (100.000 iterasi + salt 16-byte); sesi menggunakan cookie `HttpOnly` bertanda tangan `HMAC-SHA256`.
  * Rate limiting sliding-window pada endpoint login (`10 req/menit`) dan cek peserta (`15 req/menit` per IP+slug).
  * Tidak ada endpoint publik yang mengekspos daftar peserta.
* **Privasi (UU PDP) & Aksesibilitas:**
  * Rencana Fase 2: halaman `/privacy` & `/terms`, serta fitur **"Bersihkan / Hapus Data Peserta"** setelah event selesai.
  * UI mengikuti *Modern Web Guidance* (native `<dialog>` + `showModal()`, label form semantik, target sentuh min. `48px`, tabel `role="region"`).

---

## 6. Roadmap Pengembangan (5 Tahap)

* **Tahap 1 — PRD, Sitemap & User Flow *(Selesai — Baseline v1.0)*:** Penetapan visi Kabary, skema Freemium Starter + Pro Sekali Bayar + Add-on, peta rute ([SITEMAP.md](./SITEMAP.md)), dan alur pengguna ([USERFLOW.md](./USERFLOW.md)).
* **Tahap 2 — Analisis & Kebutuhan Sistem *(Selesai)*:** Penyusunan spesifikasi kebutuhan fungsional/non-fungsional ([SYSTEM-SPEC.md](./SYSTEM-SPEC.md)), perancangan ERD/skema database baru (lisensi permanen level akun, add-on, kunci cek fleksibel), dan kontrak API ([DATA-API-SPEC.md](./DATA-API-SPEC.md)).
* **Tahap 3 — Desain Sistem *(Selesai)*:** Penetapan *design tokens* Kabary (*Civic Teal Ink & Brass Seal*) di [DESIGN-SYSTEM.md](./DESIGN-SYSTEM.md), tipografi (`Newsreader`, `Plus Jakarta Sans`, `JetBrains Mono`), 5 preset tema portal instansi, panduan *copywriting*, dan layout dokumen cetak A4.
* **Tahap 4 — Prototype UI/UX di Figcraft (MCP):** Pembuatan prototipe interaktif seluruh layar utama di Figcraft untuk validasi pengalaman pengguna sebelum penulisan ulang kode.
* **Tahap 5 — Implementasi & Penyelarasan Kode Kabary:** Refactor codebase dari basis MVP saat ini ke arsitektur Kabary penuh, migrasi DB, pengujian otomatis Vitest, dan rilis ke `kabary.awanbeo.my.id`.

---

## 7. Catatan Tindak Lanjut ke Tahap 2

Detail teknis untuk item berikut akan dirumuskan secara formal pada **Tahap 2 (Analisis & Kebutuhan Sistem)**:
* Opsi kunci pencarian sekunder (`Tanggal Lahir` vs `PIN / Kode Akses` untuk event seleksi umum/lomba).
* Mekanisme reset kata sandi operator (`/forgot-password`), penomoran surat dinamis per peserta, kwitansi SPJ Dana BOS, OG Meta WhatsApp, serta kebijakan retensi & tombol pembersihan data peserta (kepatuhan UU PDP).
