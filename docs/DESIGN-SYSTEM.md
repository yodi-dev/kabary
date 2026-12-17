# Design System — Kabary by Awanbeo

| Atribut | Detail |
| :--- | :--- |
| **Produk** | **Kabary by Awanbeo** (`https://kabary.awanbeo.my.id`) |
| **Tahap Roadmap** | **Tahap 3 — Desain Sistem** |
| **Dokumen Terkait** | [PRD.md](./PRD.md) · [SITEMAP.md](./SITEMAP.md) · [USERFLOW.md](./USERFLOW.md) · [SYSTEM-SPEC.md](./SYSTEM-SPEC.md) |
| **Status** | Baseline v1.0 — Siap untuk Prototype Figcraft (Tahap 4) |
| **Tanggal** | 17 Desember 2026 |

---

## 1. Filosofi Visual: *"Kabar Resmi yang Ramah & Sah"*

Kabary memadukan dua dunia yang sering berseberangan: **kewibawaan dokumen negara/sekolah** dan **keramahan aplikasi web untuk pengguna awam**.

* **Gaya Utama:** *Swiss Editorial + Document Craft* (garis batas tipis yang rapi, hierarki tipografi kuat, ruang napas lega, minim bayangan berat).
* **Prinsip *Dual-Texture*:**
  * **Antarmuka Web & Dashboard (`radius 8px–12px`):** Terasa ramah, modern, dan mudah disentuh di layar HP oleh guru TU maupun orang tua.
  * **Dokumen Cetak & Kartu SKL (`radius 2px`):** Terasa resmi, tajam, dan sah—memakai garis ganda kop surat, stempel segel kuningan (*Brass Seal*), serta QR Code verifikasi.
* **Light-First Strategy:** Seluruh aplikasi menggunakan mode terang (*Warm Paper* `#F7F5F0` & Putih `#FFFFFF`) agar logo sekolah yang umumnya berlatar putih/JPEG menyatu mulus dan dokumen A4 tampil konsisten seperti kertas asli.

### 1.1. Brand Mark & Ikonografi (Anti-Generic)
* **Hindari Logo Huruf Kotak Generic & Emoji:** Jangan gunakan kotak berisi huruf `"K"`/`"L"` polos sebagai logo, dan jangan gunakan emoji (`🎉`, `⏳`, `✓`) sebagai ikon UI di tombol, badge, atau status.
* **Kabary Brand Mark (Amplop Kabar + Segel Kuningan):** Gunakan SVG mark khusus berbentuk **lipatan surat/amplop resmi (`#0F4C5C`) dengan segel stempel kuningan (`#B45309`)** di sudut kanan bawah—langsung merepresentasikan *"Kabar Resmi yang Sah"*.
  ```svg
  <svg viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <rect x="3" y="6" width="26" height="20" rx="3" fill="#0F4C5C"/>
    <path d="M3 9L16 18L29 9" stroke="#F7F5F0" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="27" cy="24" r="6.5" fill="#B45309" stroke="#F7F5F0" stroke-width="2"/>
    <path d="M24.5 24L26.2 25.7L29.7 22.2" stroke="#FFFFFF" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>
  ```
* **Ikonografi UI:** Gunakan ikon vektor konsisten (`@lucide/vue` dengan `stroke-width="1.75"`) pada seluruh komponen, selalu dipasangkan dengan teks/label yang jelas.

---

## 2. Arsitektur Token Warna (3-Layer)

### 2.1. Primitive & Semantic Tokens (Brand Kabary: *Civic Teal Ink & Brass Seal*)

| Peran Semantic | Token CSS | Hex | Penggunaan Utama |
| :--- | :--- | :--- | :--- |
| **Primary Ink** | `--color-primary` | `#0F4C5C` | Tombol CTA utama, header aktif, identitas utama Kabary (kontras > 9.5:1 dengan putih) |
| **Primary Hover** | `--color-primary-hover` | `#0B3A47` | State hover/active tombol utama |
| **Secondary Ink** | `--color-secondary` | `#1D6F72` | Sub-judul, tautan interaktif, *progress bar*, aksen sekunder |
| **Accent Seal (Brass)** | `--color-accent` | `#B45309` | Badge Pro/Prestige, segel "SAH", highlight penting |
| **Accent Soft** | `--color-accent-soft` | `#FEF3C7` | Latar pill/badge aksen kuningan |
| **Canvas (Warm Paper)** | `--color-canvas` | `#F7F5F0` | Latar belakang utama halaman (kertas hangat, ramah mata) |
| **Surface (Card)** | `--color-surface` | `#FFFFFF` | Kartu form, modal dialog, kertas dokumen A4 |
| **Hairline Border** | `--color-border` | `#E2DDD4` | Garis pemisah struktural `1px` |
| **Text Primary** | `--color-ink` | `#0F252B` | Teks judul & isi utama |
| **Text Muted** | `--color-muted` | `#4A6168` | Label sekunder, keterangan, metadata (kontras ≥ 5.5:1 di atas `#F7F5F0`) |

### 2.2. Warna Semantik Status Pengumuman (Dikunci Sistem)
Tidak boleh diubah oleh tema instansi dan **wajib** dipasangkan dengan ikon/teks (tidak mengandalkan warna saja, sesuai WCAG 1.4.1).

| Status Peserta | Teks & Ikon | Latar | Border | Makna |
| :--- | :--- | :--- | :--- | :--- |
| **Positif** (`LULUS` / `DITERIMA` / `LOLOS`) | `#047857` | `#ECFDF5` | `#A7F3D0` | Selamat, berhasil lolos/lulus |
| **Tunda** (`DITUNDA` / `CADANGAN` / `VERIFIKASI`) | `#B45309` | `#FFFBEB` | `#FDE68A` | Perlu tindak lanjut/menunggu |
| **Negatif** (`TIDAK LULUS` / `BELUM DITERIMA`) | `#BE123C` | `#FFF1F2` | `#FECDD3` | Rose-crimson tegas namun tetap empatik |

### 2.3. Lima Preset Tema Portal Instansi (`/s/[slug]`)
Operator memilih dari 5 preset terkurasi berikut (tanpa *free color picker* agar kontras WCAG AA tetap terjaga):

| Key Tema | Nama Preset | Primary Hex | Latar Halaman Lembut | Cocok Untuk |
| :--- | :--- | :--- | :--- | :--- |
| `teal` *(Default)* | **Teal Kabary** | `#0F4C5C` | `#F7F5F0` → `#EDF5F6` | Umum / Default semua instansi |
| `navy` | **Navy Kedinasan** | `#1B2C45` | `#F8F4F3` → `#F0F4F9` | SMP/SMA Negeri & Instansi Daerah |
| `madrasah` | **Hijau Madrasah** | `#143D30` | `#FAF8F4` → `#ECFDF5` | MI / MTs / MA & Pesantren |
| `maroon` | **Marun Tut Wuri** | `#7F1D1D` | `#FAF8F6` → `#FFF1F2` | SD Negeri & Umum |
| `royal` | **Biru Akademik** | `#1E40AF` | `#F8FAFC` → `#EFF6FF` | SMK, Kampus, & Lembaga Kursus |

---

## 3. Tipografi & Skala Teks

| Peran | Font Family | Penggunaan | Catatan |
| :--- | :--- | :--- | :--- |
| **Editorial / Display** | `Newsreader` (Serif) | Judul Hero, Nama Instansi di Portal, Judul Dokumen Resmi | Memberi kesan berwibawa & editorial |
| **UI & Body** | `Plus Jakarta Sans` (Sans) | Navigasi, form, tabel dashboard, deskripsi, tombol | Bersih, modern, sangat jelas di HP |
| **Data & Kode** | `JetBrains Mono` (Mono) | NISN, Countdown (`tabular-nums`), Nomor Surat, Kode Lisensi | Angka sejajar dan mudah dibaca |

### Skala Ukuran & Line Height
* **Hero Display:** `2.25rem – 3.25rem` (36–52px), `line-height: 1.12`, `letter-spacing: -0.025em`.
* **Page Heading (`h1`/`h2`):** `1.5rem – 2rem` (24–32px), `line-height: 1.2`.
* **Body Copy:** `0.9375rem – 1rem` (15–16px), `line-height: 1.6`.
* **Form Input:** Minimal `1rem` (16px) untuk mencegah *auto-zoom* pada Safari iOS.
* **Caption / Meta:** `0.75rem – 0.8125rem` (12–13px).

---

## 4. Spasi, Radius & Elevasi

* **Spacing Scale:** Kelipatan `4px` (`4, 8, 12, 16, 24, 32, 48, 64`).
* **Radius:**
  * Tombol & Input Form: `8px` (`rounded-lg`) atau `10px` (`rounded-xl`).
  * Kartu UI & Modal `<dialog>`: `12px – 16px`.
  * Dokumen Cetak A4 & Preview SKL: `2px` (`rounded-sm`).
  * Pill Status / Badge: `9999px` (`rounded-full`).
* **Elevasi:** Mengutamakan border `1px solid #E2DDD4` di atas shadow berat. Bayangan halus (`0 8px 24px -8px rgba(15, 37, 43, 0.08)`) hanya dipakai pada kartu cek portal utama dan modal `<dialog>`.

---

## 5. Komponen Inti & Standar Aksesibilitas

1. **Button:** Tinggi sentuh minimal `48px` pada aksi utama/mobile, fokus ring jelas (`outline: 2px solid #0F4C5C; outline-offset: 2px`), status *disabled* saat submit berjalan untuk mencegah *double-post*.
2. **Form Controls:** `<label>` selalu diletakkan di atas `<input>` (`for` + `id`), instruksi format (mis. *"10 digit NISN"*) ditulis di helper text, validasi error muncul setelah *blur* atau *submit* (`aria-live="polite"`), dan hilang otomatis saat pengguna mengetik ulang (`input`).
3. **Modal Dialog:** Menggunakan elemen native `<dialog closedby="any" aria-labelledby="...">` dibuka lewat `showModal()`, dengan *backdrop blur* dan `overscroll-behavior: contain`.
4. **Data Table (Dashboard):** Dibungkus `<div tabindex="0" role="region" aria-labelledby="...">`, filter dibungkus `<search>`, dan angka statistik menggunakan `tabular-nums`.

---

## 6. Panduan Copywriting & *Tone of Voice*

* **Kepribadian Suara:** Tenang, terpercaya, berbahasa Indonesia baku yang hangat (*bukan bahasa programmer*).
* **Prinsip Utama:** Jelaskan **manfaat nyata bagi Kepsek/TU dan rasa aman bagi orang tua**, bukan istilah infrastruktur.

| Konteks | Hindari (Bahasa Teknis) | Gunakan (Bahasa Kabary) |
| :--- | :--- | :--- |
| **Hero Headline** | *Platform SaaS Pengumuman dengan Countdown Server & JSON-Free* | *"Bagikan Kabar Kelulusan & SKL Resmi Sekolah, Tanpa Antre dan Tanpa Bocor Data."* |
| **Hero Subheadline** | *Upload spreadsheet, verifikasi PBKDF2, dan render PDF via Cloudflare* | *"Unggah Excel dari Dapodik, kunci jam buka pengumuman, dan biarkan wali murid mengunduh SKL ber-QR Code langsung dari HP."* |
| **Portal Terkunci** | *403 Locked: Waiting for UTC timestamp* | *"Pengumuman belum dibuka. Portal akan terbuka otomatis sesuai jadwal resmi sekolah."* |
| **Hasil Tidak Cocok** | *404 Student record not found* | *"Data tidak ditemukan. Pastikan NISN dan Tanggal Lahir sudah sesuai dengan kartu peserta."* |

---

## 7. Spesifikasi Dokumen Cetak A4 (`/doc/[token]`)

* **Ukuran & Margin:** `@page { size: A4 portrait; margin: 14mm; }`.
* **Struktur Resmi:**
  1. **Kop Surat:** Logo sekolah/instansi di kiri, 2 baris instansi/dinas + nama sekolah + alamat/NPSN di tengah, dipisahkan garis ganda `3px double #000`.
  2. **Judul & Nomor Surat:** Huruf kapital bergaris bawah (`SURAT KETERANGAN LULUS` / `BUKTI DITERIMA SPMB`) + Nomor Surat dinamis/kolektif.
  3. **Biodata & Kotak Keputusan:** Tabel biodata rapi + kotak keputusan berbingkai tegas `2px solid #000`.
  4. **Tabel Nilai / Atribut:** Tabel hitam-putih kontras tinggi dengan baris rata-rata.
  5. **Blok Pengesahan Ganda:** Kiri bawah **SVG QR Code** + keterangan verifikasi digital; kanan bawah tempat/tanggal terbit, tanda tangan/stempel Kepsek, nama, dan NIP.
