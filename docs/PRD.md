# Product Requirements Document (PRD) — Kabary by Awanbeo

| Atribut | Detail |
| :--- | :--- |
| **Nama Produk** | **Kabary by Awanbeo** |
| **Domain Target** | `https://kabary.awanbeo.my.id` |
| **Ekosistem** | Produk Digital Mandiri Awanbeo (`awanbeo.my.id` — selaras dengan Kasiry, Cataty, Undangy, Pesany) |
| **Model Bisnis** | Self-Service B2B SaaS (Freemium + Lisensi Pro per Event) |
| **Status Dokumen** | Draft Aktif untuk Review & Diskusi Pemilik Produk |
| **Tanggal Pembaruan** | 17 Desember 2026 |

---

## 1. Ringkasan Eksekutif

**Kabary by Awanbeo** adalah platform *self-service* berbasis web bagi sekolah di Indonesia (SD/MI, SMP/MTs, SMA/SMK/MA) untuk menyelenggarakan pengumuman resmi secara online—mulai dari **Pengumuman Kelulusan**, **Seleksi SPMB/PPDB**, hingga **Pembagian Kelas & Beasiswa**—lengkap dengan penerbitan **Surat Keterangan Lulus (SKL) Digital PDF A4 ber-QR Code verifikasi**.

Pemilihan nama payung **Kabary** (dari kata *kabar resmi*) bertujuan agar satu platform dan satu akun sekolah terasa natural digunakan sepanjang tahun ajaran untuk berbagai jenis pengumuman, bukan terbatas pada musim kelulusan saja.

Platform ini dirancang dengan biaya infrastruktur **Rp 0/bulan** di atas **Cloudflare Pages + D1 (SQLite) + R2**, sehingga tetap menguntungkan meski sifat permintaan pengumuman kelulusan bersifat musiman (Mei–Juli).

### Strategi Multi-Event (Mengatasi Sifat Musiman)
Agar Kabary relevan sepanjang tahun ajaran, satu akun sekolah dapat membuat banyak portal event:
1. **Mei–Juni:** Pengumuman Kelulusan + Cetak SKL Resmi.
2. **Juni–Juli:** Pengumuman Hasil Seleksi SPMB / PPDB & Pembagian Rombel/Kelas.
3. **Sepanjang Tahun:** Pengumuman penerima beasiswa/PIP, seleksi OSIS/ekskul, atau pengumuman internal lainnya.

---

## 2. Latar Belakang Masalah & Nilai Jual Utama

| Masalah Cara Lama (JSON Statis / Google Form) | Solusi Kabary by Awanbeo |
| :--- | :--- |
| File JSON mentah dapat diunduh siapa saja sebelum pengumuman dibuka (kebocoran PII siswa). | Data siswa tersimpan di database server (D1/SQLite). Pencarian hanya mengembalikan **1 data siswa** jika kombinasi `NISN` + `Tanggal Lahir` cocok. |
| Countdown berbasis jam perangkat HP mudah diakali dengan memajukan tanggal di HP siswa. | **Countdown terkunci server** (UTC ISO + offset `WIB`/`WITA`/`WIT`). Endpoint pengecekan menolak request (`403`) sebelum waktu server tiba. |
| Operator sekolah repot membuat surat SKL satu per satu di Word dan menempel foto/TTD manual. | **Auto-generate SKL PDF A4** resmi berkop surat sekolah, daftar nilai per mapel, TTD/stempel Kepsek, dan QR Code validasi. |
| Sulit memantau siswa mana yang sudah/belum melihat pengumuman. | Dashboard mencatat `checked_count` & `first_checked_at`, disertai ekspor rekap `.xlsx` untuk wali kelas. |

---

## 3. Persona & Alur Pengguna

### A. Operator Sekolah / Tata Usaha (TU)
1. Mendaftar akun sekolah di `/register` (otomatis mendapat 1 starter event).
2. Mengunduh template Excel `.xlsx`, mengisi data siswa & kolom nilai (`Nilai: <Mapel>`), lalu mengunggahnya di `/dashboard/events/[id]`.
3. Mengatur jadwal rilis (`WIB`/`WITA`/`WIT`), warna tema portal, kop surat, logo, dan TTD Kepala Sekolah.
4. Melakukan uji coba portal melalui tautan **Pratinjau Operator** (`?preview=<preview_token>`) tanpa membuka akses publik.
5. Membagikan tautan `/s/[slug]` dan template pesan broadcast WhatsApp ke grup wali murid.
6. *(Opsional Upgrade)* Menghubungi Admin Awanbeo via WhatsApp untuk pembayaran QRIS/transfer dan memasukkan kode lisensi `KABARY-PRO-XXXX-XXXX`.

### B. Siswa & Orang Tua / Wali Murid
1. Membuka tautan resmi sekolah (`/s/[slug]`).
2. Jika sebelum jadwal rilis: melihat hitung mundur yang tersinkronisasi dengan jam server.
3. Jika sudah rilis: memasukkan `NISN` dan `Tanggal Lahir`.
4. Melihat hasil kelulusan (`LULUS`, `TIDAK LULUS`, atau `DITUNDA`), rincian nilai, dan pesan sekolah.
5. *(Jika Paket Pro & Status LULUS)* Mengklik **"Cetak / Unduh PDF SKL Resmi"** menuju `/skl/[token]` untuk mencetak atau menyimpan PDF A4.

### C. Verifikator (Panitia PPDB Sekolah Tujuan / Pihak Ketiga)
1. Memindai QR Code yang tercetak pada dokumen SKL siswa.
2. Diarahkan ke `/verify/[token]` untuk memvalidasi keaslian surat (nama sekolah, NPSN, nama siswa, NISN, status kelulusan, nomor surat, dan tahun ajaran).

### D. Owner / Admin Awanbeo
1. Mengakses `/admin` dengan `NUXT_ADMIN_SECRET`.
2. Memantau daftar sekolah & event terdaftar, lalu membuat kode lisensi `KABARY-PRO-XXXX-XXXX` 1-klik setelah pembayaran QRIS dikonfirmasi.

---

## 4. Model Bisnis & Paket Harga

| Fitur | Starter Sekolah (Gratis) | Pro Sekolah (Rp 149.000 / event) |
| :--- | :--- | :--- |
| **Kuota Siswa per Event** | Maksimal **40 siswa** | **Tanpa Batas** |
| **Link Portal Khusus** | `/s/nama-sekolah` | `/s/nama-sekolah` |
| **Import Excel & Rekap Wali Kelas** | Ya | Ya |
| **Countdown Terkunci Server** | Ya | Ya |
| **Cetak PDF SKL A4 Resmi** | Tidak | **Ya** (Kop Surat, TTD Kepsek, Nilai Mapel) |
| **QR Code Verifikasi Keaslian** | Tidak | **Ya** (`/verify/[token]`) |
| **Branding Footer** | *Powered by Kabary · Awanbeo* | Bersih (*Terverifikasi oleh Kabary Digital*) |
| **Mekanisme Aktivasi** | Langsung Aktif | Kode Lisensi (`KABARY-PRO-...`) via QRIS + WhatsApp |

---

## 5. Ruang Lingkup Fitur & Roadmap

### Fase 1 — MVP Saat Ini (Sudah Terbangun di Repo)
* **Auth & Multi-Tenant Sekolah:** Registrasi, login PBKDF2-SHA256, sesi cookie HMAC-SHA256 (`kabary_session`), dan isolasi data per `school_id`.
* **Portal Publik (`/s/[slug]`):** 4 tema warna (`navy`, `emerald`, `maroon`, `royal`), server-synced countdown (`WIB`/`WITA`/`WIT`), modal hasil `<dialog>` native, serta 2 portal demo fiktif (`sdn-merdeka-01-demo` & `smpn-nusantara-countdown-demo`).
* **Manajemen Siswa & Excel:** Template `.xlsx`, parser Excel/CSV dengan normalisasi NISN berawalan `0`, konversi format tanggal Indonesia & Excel serial date, ekstraksi kolom `Nilai: <Mapel>`, pencarian/filter, dan ekspor rekap cek.
* **SKL Digital & Verifikasi:** Upload logo & TTD (kompresi Canvas ke R2/SQLite), render SKL A4 siap cetak dengan SVG QR Code, dan halaman verifikasi publik `/verify/[token]`.
* **Monetisasi & Admin:** Kuota 40 siswa pada paket `FREE`, redeem kode lisensi `PRO` atomik, dan panel `/admin`.

### Fase 2 — Kandidat Update Pra-Rilis Komersial (Untuk Didiskusikan)
1. **Lupa Kata Sandi Operator:** Mekanisme reset password mandiri (mis. via token/email atau bantuan verifikasi admin) agar operator yang lupa password tidak terkunci.
2. **Kunci Pencarian Fleksibel (Kelulusan vs PPDB):** Saat ini portal mewajibkan `NISN` + `Tanggal Lahir`. Untuk event PPDB/SD kelas 1 yang belum punya NISN, perlu opsi label & field alternatif (mis. *Nomor Pendaftaran* + *Tanggal Lahir*).
3. **Nomor SKL Dinamis per Siswa:** Mendukung placeholder pola nomor surat (mis. `421.2/{NO_URUT}/SKL/2026`) atau kolom `Nomor SKL` di Excel agar setiap siswa mendapat nomor surat unik jika diminta dinas.
4. **Bukti Pembayaran / Kwitansi PDF (Ramah SPJ Dana BOS):** Invoice/kwitansi otomatis untuk sekolah yang membeli Paket Pro agar bisa dipertanggungjawabkan dalam pelaporan Dana BOS.
5. **Kepatuhan Privasi (UU PDP):** Halaman `/privacy` dan `/terms`, serta tombol **"Hapus / Bersihkan Data Siswa"** bagi operator setelah masa pengumuman berakhir.
6. **Pratinjau Link WhatsApp (OG Meta Dinamis):** Menambahkan meta tag `og:title`, `og:description`, dan `og:image` per sekolah di `/s/[slug]` agar tautan terlihat profesional saat dibagikan di grup WhatsApp wali murid.

### Fase 3 — Ekspansi Pasca-Validasi Pasar
* Integrasi Payment Gateway otomatis (Midtrans / Duitku / Mayar) tanpa input kode manual.
* Dukungan Custom Domain sekolah (mis. `kelulusan.sdn206.sch.id`).
* Notifikasi WhatsApp otomatis atau pengingat pembukaan portal.

---

## 6. Arsitektur Teknis, Keamanan & Standar Kualitas

* **Tech Stack:** Nuxt 3 (`cloudflare-pages` preset), Vue 3, Tailwind CSS, Lucide Icons, SheetJS (`xlsx`), `qrcode`.
* **Database & Storage:** Dual-runtime adapter ([db.ts](file:///d:/web/pengumuman-kelulusan/server/utils/db.ts)) — Cloudflare D1 di produksi & Node 22 `node:sqlite` di lokal; Cloudflare R2 (`BUCKET`) dengan fallback tabel `media_files` untuk aset gambar.
* **Keamanan:**
  * Password di-hash dengan `PBKDF2-SHA256` (100.000 iterasi + salt 16-byte).
  * Token sesi ditandatangani dengan `HMAC-SHA256` (`HttpOnly`, `SameSite=Lax`).
  * Rate limiter sliding-window pada `/api/auth/login` (10 req/menit) dan `/api/public/events/[slug]/check` (15 req/menit per IP+slug).
  * Tidak ada endpoint publik yang mengembalikan daftar seluruh siswa.
* **Aksesibilitas & UI:** Mengikuti standar *Modern Web Guidance* (native `<dialog>` dengan `showModal()` & `closedby="any"` fallback, semantic `<form>` & `<search>`, target sentuh minimal `48px`, kontras tinggi, dan `<div role="region" tabindex="0">` pada tabel).

---

## 7. Peta Rute & Entitas Data

### Rute Halaman Utama
| Rute | Akses | Fungsi |
| :--- | :--- | :--- |
| `/` | Publik | Landing page SaaS, simulasi demo, dan tabel harga |
| `/register`, `/login` | Publik | Registrasi sekolah baru & masuk operator |
| `/dashboard` | Operator | Ringkasan statistik & daftar event sekolah |
| `/dashboard/events/[id]` | Operator | Workspace 4 tab (Siswa/Excel, Jadwal/Tema, Kop/SKL, Paket Pro) |
| `/s/[slug]` | Publik | Portal pengumuman siswa (countdown server & cek hasil) |
| `/skl/[token]` | Publik | Dokumen SKL A4 siap cetak PDF + QR Code |
| `/verify/[token]` | Publik | Halaman verifikasi keaslian SKL saat QR dipindai |
| `/admin` | Owner | Panel generator kode lisensi Pro & daftar sekolah |

### Entitas Database (`migrations/0001_init.sql`)
* `schools`: Profil sekolah, NPSN, kop surat, nama/NIP Kepsek, logo, TTD, kredensial login.
* `events`: Konfigurasi pengumuman (`slug`, `event_type`, `announcement_at`, `timezone`, `theme_color`, `status`, `plan`, `preview_token`, format SKL).
* `students`: Data siswa per event (`nisn`, `birth_date`, `status`, `grades_json`, `verify_token`, `checked_count`, `first_checked_at`).
* `license_codes`: Kode aktivasi `KABARY-PRO-...`, kuota pemakaian, dan riwayat redeem.
* `media_files`: Fallback penyimpanan gambar base64 jika R2 belum terpasang.

---

## 8. Poin Diskusi Terbuka

Sebelum kita melangkah ke implementasi update Fase 2 dan merapikan file lainnya, ada 5 hal yang bagus kita sepakati di PRD ini:

1. **Kuota Gratis (40 Siswa) & Harga Pro (Rp 149.000/event):** Apakah angka ini sudah pas untuk target pasar SD/SMP di daerahmu? *(Catatan: di banyak SD negeri pedesaan, jumlah siswa kelas VI sering berkisar 20–45 anak).*
2. **Fleksibilitas Field Cek Siswa:** Apakah perlu langsung menambah opsi **"Nomor Pendaftaran / ID Peserta"** sebagai pengganti label "NISN" untuk mendukung event PPDB dan TK/SD awal?
3. **Invoice / Kwitansi Ramah SPJ BOS:** Apakah kita perlu menambahkan fitur cetak kwitansi pembayaran Awanbeo di tab Paket Pro untuk sekolah yang memakai Dana BOS?
4. **Kepatuhan Privasi (`/privacy` & Hapus Data):** Perlu langsung dibuatkan halaman kebijakan privasi & tombol hapus data siswa setelah masa pengumuman selesai?
5. **Urutan Prioritas Fase 2:** Dari daftar fitur Fase 2 di atas, mana yang mau kita eksekusi lebih dulu sebelum deploy ke `kabary.awanbeo.my.id`?
