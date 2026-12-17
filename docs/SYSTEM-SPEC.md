# Spesifikasi Kebutuhan Sistem — Kabary by Awanbeo

| Atribut | Detail |
| :--- | :--- |
| **Produk** | **Kabary by Awanbeo** (`https://kabary.awanbeo.my.id`) |
| **Tahap Roadmap** | **Tahap 2 — Analisis & Kebutuhan Sistem** |
| **Dokumen Terkait** | [PRD.md](./PRD.md) · [SITEMAP.md](./SITEMAP.md) · [USERFLOW.md](./USERFLOW.md) · [DATA-API-SPEC.md](./DATA-API-SPEC.md) |
| **Tanggal** | 17 Desember 2026 |

---

## 1. Ruang Lingkup & Ringkasan Arsitektur

Sistem **Kabary by Awanbeo** adalah aplikasi web *multi-tenant* berbasis edge (**Nuxt 3 + Tailwind CSS + Cloudflare Pages + D1 SQLite + R2**) dengan biaya operasional infrastruktur **Rp 0/bulan**. Satu instalasi melayani banyak instansi penyelenggara (sekolah, madrasah, lembaga kursus, pesantren, panitia lomba/instansi daerah) dengan isolasi data per akun (`school_id`) dan per event (`event_id`).

---

## 2. Kebutuhan Fungsional (`FR`)

| Kode | Modul | Spesifikasi Kebutuhan |
| :--- | :--- | :--- |
| **FR-01** | **Autentikasi & Profil Penyelenggara** | Penyelenggara dapat mendaftar mandiri (`/register`), masuk (`/login`), keluar (`/api/auth/logout`), dan mengelola profil instansi (nama, jenis instansi, NPSN/ID, alamat, 2 baris kop surat, nama/NIP pimpinan, serta unggah logo & TTD/stempel). |
| **FR-02** | **Pemulihan Sandi Hybrid** | Operator dapat meminta reset sandi di `/forgot-password`. Jika API Key Resend/Brevo terkonfigurasi, sistem mengirim tautan reset via HTTPS REST API secara otomatis; jika belum, Admin Awanbeo dapat membuat *one-time reset link* (berlaku 30 menit) dari `/admin` untuk dikirim via WhatsApp. |
| **FR-03** | **Manajemen Multi-Event & Preset** | Akun dapat membuat event dengan preset `KELULUSAN`, `PPDB`, `PEMBAGIAN_KELAS`, atau `SELEKSI_UMUM`; mengatur status (`DRAFT`, `PUBLISHED`, `ARCHIVED`), tema (`navy`, `emerald`, `maroon`, `royal`), sambutan, himbauan, serta OG Meta WhatsApp dinamis per slug. |
| **FR-04** | **Kunci Verifikasi Fleksibel** | Operator dapat mengustomisasi label kunci primer (`NISN`, `No. Pendaftaran`, `No. Peserta`, dll.) dan memilih 1 dari 3 mode kunci sekunder: `BIRTH_DATE` (Tanggal Lahir), `ACCESS_CODE` (PIN/Kode Akses), atau `NONE` (tanpa kunci sekunder). |
| **FR-05** | **Countdown Terkunci Server & Cek Privat** | Portal `/s/[slug]` menyinkronkan hitung mundur terhadap `serverNow` (`WIB`/`WITA`/`WIT`). Endpoint `POST /check` menolak permintaan (`403`) sebelum `announcement_at` tercapai, kecuali menyertakan `preview_token` operator. Pencarian hanya mengembalikan **1 data peserta** dan mencatat `checked_count` & `first_checked_at`. |
| **FR-06** | **Manajemen Peserta & Excel** | Operator dapat mengunduh template `.xlsx`, menambah/mengubah/menghapus peserta manual, serta mengunggah `.xlsx`/`.csv` (`upsert`/`replace`) dengan normalisasi awalan `0`, format tanggal Indonesia/Excel serial, kolom dinamis `Nilai: <Mapel>` / atribut, kolom opsional `Nomor Surat`, dan ekspor rekap cek `.xlsx`. |
| **FR-07** | **Dokumen PDF A4 + QR Code** | Tersedia untuk **Starter & Pro**. Peserta yang statusnya berhak dokumen dapat membuka `/doc/[token]` (dan alias `/skl/[token]`) untuk mencetak PDF A4 berkop surat resmi, tabel nilai/atribut, TTD pimpinan, dan SVG QR Code yang terverifikasi di `/verify/[token]`. Penomoran mendukung nomor kolektif event, pola `{NO_URUT}`, atau override per peserta dari Excel. |
| **FR-08** | **Lisensi Permanen & Add-on** | Paket **Starter** gratis selamanya (maks. 1 event aktif, maks. 50 peserta, cetak PDF+QR template standar). Paket **Pro Sekolah** (Rp 299.000 sekali bayar permanen di level akun) diaktifkan dengan kode `KABARY-PRO-...` untuk event & peserta tanpa batas, plus cetak **Kwitansi PDF SPJ BOS**. Add-on (`PRESTIGE` & `WHITELABEL`) diaktifkan melalui kode lisensi masing-masing. |
| **FR-09** | **Privasi & Kepatuhan UU PDP** | Tersedia halaman publik `/privacy` & `/terms`, tombol **"Bersihkan Data Peserta"** per event setelah masa pengumuman selesai, fungsi arsip event (`ARCHIVED`), dan kompresi aset gambar (≤ 100 KB) sesuai kebijakan *Fair Use*. |
| **FR-10** | **Panel Superadmin (`/admin`)** | Dilindungi `NUXT_ADMIN_SECRET`. Owner Awanbeo dapat memantau instansi/event, menghasilkan kode lisensi (`PRO_ACCOUNT`, `ADDON_PRESTIGE`, `ADDON_WHITELABEL`), dan membuat *one-time reset link* operator. |

---

## 3. Aturan Bisnis Kritis (*Business Rules*)

| ID | Aturan Bisnis | Perilaku Sistem |
| :--- | :--- | :--- |
| **BR-01** | **Batas Event Aktif Starter** | Akun dengan `schools.plan = 'FREE'` hanya boleh memiliki **maksimal 1 event** berstatus `DRAFT` atau `PUBLISHED`. Membuat event baru saat kuota penuh mengembalikan `402 Payment Required`. Mengubah event lama menjadi `ARCHIVED` membebaskan slot event aktif Starter. |
| **BR-02** | **Batas Peserta Starter** | Event di bawah akun `FREE` dibatasi maksimal **50 peserta**. Import Excel atau tambah manual yang membuat total melebihi 50 ditolak dengan `402 Payment Required` (data tidak tersimpan sebagian). |
| **BR-03** | **Upgrade Akun Pro Permanen** | Redeem kode bertipe `PRO_ACCOUNT` mengubah `schools.plan = 'PRO'` secara atomik (`used_count < max_uses`), sehingga seluruh event (lama & baru) milik akun tersebut otomatis mendapatkan kuota event & peserta tanpa batas. |
| **BR-04** | **Prioritas Penomoran Surat** | Saat merender `/doc/[token]`, nomor surat ditentukan berurutan: (1) `students.doc_number` jika diisi di Excel/manual; (2) `events.doc_number_format` dengan mengganti `{NO_URUT}` menjadi `row_order` 3-digit (`001`, `002`, ...); (3) fallback `421/{NISN_4_DIGIT}/{TAHUN}`. |
| **BR-05** | **Perilaku Add-on Gengsi** | Jika `addons_json.prestige = true`, portal mengaktifkan efek amplop digital terbuka & confetti untuk status lulus/diterima serta menampilkan foto gedung/pimpinan jika diunggah. Jika `addons_json.whitelabel = true`, seluruh footer/credit Kabary & Awanbeo disembunyikan dan `custom_domain` diizinkan. |
| **BR-06** | **Isolasi Data Demo** | Event dan akun dengan `is_demo = 1` bersifat *read-only* bagi publik dan tidak pernah mengizinkan mutasi (`403 Forbidden`). |

---

## 4. Kebutuhan Non-Fungsional (`NFR`)

1. **Keamanan & Kriptografi:**
   * Kata sandi di-hash menggunakan `PBKDF2-SHA256` (100.000 iterasi, salt acak 16-byte).
   * Sesi operator memakai cookie `HttpOnly`, `SameSite=Lax`, bertanda tangan `HMAC-SHA256`.
   * Token reset sandi disimpan di DB dalam bentuk hash `SHA-256` (bukan plaintext) dengan masa berlaku 30 menit dan sekali pakai.
   * Rate limiting sliding-window pada `/api/auth/login` (10 req/mnt/IP), `/api/auth/forgot-password` (5 req/mnt/IP), dan `/api/public/events/[slug]/check` (15 req/mnt/IP+slug).
2. **Privasi Data (UU PDP):**
   * Endpoint publik tidak pernah mengembalikan daftar peserta.
   * Operator memiliki kontrol penuh untuk membersihkan data peserta (`DELETE` seluruh `students` pada event tertentu) setelah masa pengumuman usai.
3. **Performa & Skalabilitas Edge:**
   * Berjalan di Cloudflare Pages Workers tanpa *cold-start* database (*D1*) dan tanpa *auto-pause*, mampu menangani lonjakan akses serentak saat detik pembukaan pengumuman.
   * Aset gambar logo/TTD/foto dikompresi di sisi klien sebelum diunggah (maks. 100–150 KB).
4. **Aksesibilitas & Standar UI:**
   * Mematuhi *Modern Web Guidance*: native `<dialog>` dengan `showModal()` dan fallback `closedby="any"`, kontrol form semantik (`<label>`, `inputmode`, tombol tampilkan sandi `aria-pressed`), target sentuh min. `48px`, serta tabel dibungkus `<div role="region" tabindex="0">`.
