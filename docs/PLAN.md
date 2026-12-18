# Plan Pengembangan — Kabary by Awanbeo

| Atribut                 | Detail                                                                              |
| :---------------------- | :---------------------------------------------------------------------------------- |
| **Produk**              | **Kabary by Awanbeo** (`https://kabary.awanbeo.my.id`)                              |
| **Workspace**           | `d:\web\pengumuman-kelulusan`                                                       |
| **Tech Stack**          | Nuxt 3 (`cloudflare-pages`) · Tailwind CSS · Cloudflare D1 (SQLite) · Cloudflare R2 |
| **Terakhir Diperbarui** | 18 Desember 2026                                                                    |

---

## Ringkasan Keputusan Kunci (Sudah Dikunci)

1. **Rebranding & Scope:** Dari _Lulusy_ menjadi **Kabary by Awanbeo** — platform _self-service_ portal pengumuman resmi multi-event (`KELULUSAN`, `PPDB`, `PEMBAGIAN_KELAS`, `SELEKSI_UMUM`), dengan **Pengumuman Kelulusan Sekolah** sebagai studi kasus utama di landing page.
2. **Model Bisnis & Freemium:**
   - **Starter (Gratis Selamanya):** Maks. **1 Event Aktif**, maks. **50 peserta**, sudah termasuk **Cetak Dokumen PDF A4 + QR Code** (template standar + footer _Powered by Kabary · Awanbeo_).
   - **Pro Sekolah (Rp 299.000 Sekali Bayar / Permanen per Akun Sekolah):** Event & peserta tanpa batas (sesuai _Fair Use_), semua preset dokumen, badge minimal, kwitansi SPJ BOS.
   - **Add-on Opsional:** _White-Label & Custom Domain_, _Paket Prestige / Perayaan_ (amplop digital, confetti, foto gedung/Kepsek), dan _Jasa Setup Kilat_ (Rp 50K–100K/event).
3. **Sistem Verifikasi & Dokumen:**
   - Kunci primer fleksibel (`NISN`, `No. Pendaftaran`, dll.) + kunci sekunder (`BIRTH_DATE`, `ACCESS_CODE` PIN, atau `NONE`).
   - Reset sandi hybrid (HTTPS API Resend/Brevo + fallback _one-time reset link_ 30 menit di `/admin`).
   - Penomoran surat: nomor kolektif event, pola `{NO_URUT}`, atau override kolom `Nomor Surat` dari Excel.
4. **Identitas Visual & Warna Resmi:**
   - **Palet Brand:** _Civic Teal Ink & Brass Seal_ (`#0F4C5C` Primary Ink, `#1D6F72` Secondary, `#B45309` Brass Seal, `#F7F5F0` Warm Paper, `#FFFFFF` Surface, `#E2DDD4` Hairline).
   - **Tipografi:** `Newsreader` (Editorial/Dokumen) + `Plus Jakarta Sans` (UI) + `JetBrains Mono` (Data/NISN/Countdown).
   - **Brand Mark:** SVG Amplop Kabar (`#0F4C5C`) + Segel Kuningan Bercentang (`#B45309`) — tanpa logo kotak huruf polos dan tanpa emoji UI.
   - **Portal Instansi:** _Light-First_ + 5 Preset Tema Terkurasi + warna status terkunci WCAG AA.

---

## Status Tahapan Pengembangan

### Tahap 1 — PRD, Sitemap & User Flow `[SELESAI]`

- [x] Menyusun spesifikasi produk Kabary di [PRD.md](./PRD.md)
- [x] Menyusun hierarki rute & status di [SITEMAP.md](./SITEMAP.md)
- [x] Menyusun alur pengguna _end-to-end_ di [USERFLOW.md](./USERFLOW.md)

### Tahap 2 — Analisis & Kebutuhan Sistem `[SELESAI]`

- [x] Menyusun 10 kebutuhan fungsional (`FR-01` s.d. `FR-10`), 6 aturan bisnis (`BR-01` s.d. `BR-06`), & `NFR` di [SYSTEM-SPEC.md](./SYSTEM-SPEC.md)
- [x] Merancang ERD & skema migrasi `0002_kabary_v2.sql` serta kontrak API lengkap di [DATA-API-SPEC.md](./DATA-API-SPEC.md)

### Tahap 3 — Desain Sistem `[SELESAI]`

- [x] Melakukan riset warna ekosistem Awanbeo & menetapkan _Civic Teal Ink & Brass Seal_
- [x] Menyusun 3-layer token, tipografi, komponen aksesibel, panduan _copywriting_, layout cetak A4, dan SVG Brand Mark di [DESIGN-SYSTEM.md](./DESIGN-SYSTEM.md)

### Tahap 4 — Prototype UI/UX di Figcraft (MCP) `[SELESAI]`

_Prototipe visual telah dibuat di Figcraft ([kabary-ui.figcraft](./design/kabary-ui.figcraft)) sesuai [DESIGN-SYSTEM.md](./DESIGN-SYSTEM.md) & [SITEMAP.md](./SITEMAP.md)._

- [x] Pastikan **Figcraft MCP** aktif di chat baru (`C:\Program Files\ArtCraft\FigCraft\figcraft-cli.exe` sudah terkonfigurasi di `mcp_config.json`)
- [x] Desain layar **1. Landing Page Kabary** (`/` — Hero editorial + mockup SKL bersegel, alur 3 langkah, simulasi demo, harga Starter vs Pro Rp 299K + Add-on)
- [x] Desain layar **2. Portal Peserta** (`/s/[slug]` — Mode Countdown Terkunci Server, Form Verifikasi Fleksibel, & Modal Hasil "Amplop Kabar")
- [x] Desain layar **3. Dokumen Resmi A4 & Verifikasi QR** (`/doc/[token]` & `/verify/[token]`)
- [x] Desain layar **4. Dashboard Operator** (`/dashboard` & `/dashboard/events/[id]` 4-tab)
- [x] Review & revisi prototipe bersama pemilik produk

### Tahap 5 — Implementasi Vertical Slice Kabary v2 `[SEDANG BERJALAN]`

*Basis kode MVP sudah ada di repo (`pages/`, `server/`, `utils/`, `migrations/0001_init.sql`, `tests/kabary.test.ts`). Eksekusi dilakukan per irisan fitur (*vertical slice*) dari database sampai UI dan verifikasi tes, lalu di-commit sebelum lanjut ke slice berikutnya.*

#### Slice 0 — Pondasi Skema v2 & Token Desain `[SELESAI]`

- [x] Buat migrasi `migrations/0002_kabary_v2.sql` dan perbarui `server/utils/schema.ts` + `server/utils/db.ts` (lisensi level akun `schools.plan`, `addons_json`, kunci cek fleksibel, `password_resets`, kompatibel D1 & SQLite lokal)
- [x] Terapkan token desain _Civic Teal Ink & Brass Seal_ (`#0F4C5C`, `#1D6F72`, `#B45309`, `#F7F5F0`, `#FFFFFF`, `#E2DDD4`), tipografi (`Newsreader`, `Plus Jakarta Sans`, `JetBrains Mono`), dan SVG Brand Mark di `tailwind.config.js` serta `assets/css/main.css`
- [x] Jalankan migrasi lokal (`npm run db:migrate:local`), pastikan `npm run dev` dan `npm test` tetap hijau, lalu _commit_

#### Slice 1 — Lisensi Akun, Auth & Reset Sandi Hybrid `[SELESAI]`

- [x] Terapkan logika paket **Starter** (maks. 1 event aktif, 50 peserta) vs **Pro Sekolah** (Rp 299.000 sekali bayar) dan `addons_json` pada backend & dashboard
- [x] Bangun API & alur reset sandi hybrid memakai tabel `password_resets` (HTTPS API Resend/Brevo + fallback _one-time reset link_ 30 menit di `/admin`)
- [x] Implementasikan halaman `/forgot-password` serta sesuaikan tampilan `/login`, `/register`, dan `/admin` dengan desain sistem baru
- [x] Tambah/perbarui test lisensi & reset sandi di `tests/kabary.test.ts`, jalankan `npm test`, lalu _commit_

#### Slice 2 — Manajemen Multi-Event & Kunci Cek Fleksibel (`/dashboard`) `[SELESAI]`

- [x] Sambungkan preset multi-event (`KELULUSAN`, `PPDB`, `PEMBAGIAN_KELAS`, `SELEKSI_UMUM`) serta 5 preset tema portal instansi
- [x] Implementasikan konfigurasi kunci primer fleksibel + kunci sekunder (`BIRTH_DATE`, `ACCESS_CODE` PIN, atau `NONE`)
- [x] Tambahkan logika penomoran surat (kolektif event, pola `{NO_URUT}`, dan override kolom `Nomor Surat` dari Excel)
- [x] Tambahkan fitur & tombol _purge_ data peserta beserta validasi isolasi akses (anti-IDOR) di `/api/dashboard/**`
- [x] Selaraskan tampilan `/dashboard` & `/dashboard/events/[id]` (4-tab) sesuai prototipe Figcraft
- [x] Uji alur CRUD event & import/ekspor `xlsx` (termasuk sanitasi formula injection), jalankan `npm test`, lalu _commit_

#### Slice 3 — Portal Peserta & Modal "Amplop Kabar" (`/s/[slug]`) `[SELESAI]`

- [x] Perbarui endpoint `/api/public/events/[slug]/check` agar mendukung kunci cek fleksibel, tetap mengembalikan maksimal 1 data peserta yang cocok, dan mengunci _countdown_ di sisi server (WIB/WITA/WIT)
- [x] Selaraskan UI `/s/[slug]` sesuai prototipe Figcraft: mode _countdown_ terkunci server, form verifikasi fleksibel dengan validasi _inline_, dan modal hasil "Amplop Kabar"
- [x] Uji skenario _countdown_ belum/sudah dibuka, input salah, dan kecocokan tiap jenis kunci cek di browser
- [x] Perbarui test endpoint publik di `tests/kabary.test.ts`, jalankan `npm test`, lalu _commit_

#### Slice 4 — Dokumen Resmi A4 & Verifikasi QR (`/doc/[token]` & `/verify/[token]`) `[SELESAI]`

- [x] Implementasikan rute `/doc/[token]` (dengan alias `/skl/[token]`) dan selaraskan tampilan dokumen resmi A4 + CSS `@media print` agar pas satu lembar dan QR Code tidak terpotong
- [x] Terapkan perbedaan footer _Powered by Kabary · Awanbeo_ (Starter) vs badge minimal (Pro) serta format tanggal lokal sesuai timezone event
- [x] Selaraskan halaman verifikasi `/verify/[token]` agar terbaca jelas di mobile dan desktop
- [x] Uji cetak PDF A4 di browser serta jalankan `npm test` untuk validasi token & QR, lalu _commit_

#### Slice 5 — Landing Page, Halaman Statis, Kwitansi SPJ BOS & Deploy `[SIAP DEPLOY]`

- [x] Selaraskan tampilan landing page `/` (Hero editorial, mockup SKL bersegel, alur 3 langkah, simulasi demo, harga Starter vs Pro Rp 299K + Add-on)
- [x] Tambahkan halaman `/privacy` dan `/terms`, serta fitur **Kwitansi SPJ BOS** untuk akun Pro
- [x] Jalankan verifikasi akhir: `npm test` dan `npm run build` (preset `cloudflare-pages`) tanpa error
- [ ] Migrasi D1 remote (`npm run db:migrate:remote`), _deploy_ ke Cloudflare Pages + D1 + R2 (`kabary.awanbeo.my.id`), lalu perbarui katalog `awans-port`
