# Plan Pengembangan — Kabary by Awanbeo

| Atribut | Detail |
| :--- | :--- |
| **Produk** | **Kabary by Awanbeo** (`https://kabary.awanbeo.my.id`) |
| **Workspace** | `d:\web\pengumuman-kelulusan` |
| **Tech Stack** | Nuxt 3 (`cloudflare-pages`) · Tailwind CSS · Cloudflare D1 (SQLite) · Cloudflare R2 |
| **Terakhir Diperbarui** | 17 Desember 2026 |

---

## Ringkasan Keputusan Kunci (Sudah Dikunci)

1. **Rebranding & Scope:** Dari *Lulusy* menjadi **Kabary by Awanbeo** — platform *self-service* portal pengumuman resmi multi-event (`KELULUSAN`, `PPDB`, `PEMBAGIAN_KELAS`, `SELEKSI_UMUM`), dengan **Pengumuman Kelulusan Sekolah** sebagai studi kasus utama di landing page.
2. **Model Bisnis & Freemium:**
   * **Starter (Gratis Selamanya):** Maks. **1 Event Aktif**, maks. **50 peserta**, sudah termasuk **Cetak Dokumen PDF A4 + QR Code** (template standar + footer *Powered by Kabary · Awanbeo*).
   * **Pro Sekolah (Rp 299.000 Sekali Bayar / Permanen per Akun Sekolah):** Event & peserta tanpa batas (sesuai *Fair Use*), semua preset dokumen, badge minimal, kwitansi SPJ BOS.
   * **Add-on Opsional:** *White-Label & Custom Domain*, *Paket Prestige / Perayaan* (amplop digital, confetti, foto gedung/Kepsek), dan *Jasa Setup Kilat* (Rp 50K–100K/event).
3. **Sistem Verifikasi & Dokumen:**
   * Kunci primer fleksibel (`NISN`, `No. Pendaftaran`, dll.) + kunci sekunder (`BIRTH_DATE`, `ACCESS_CODE` PIN, atau `NONE`).
   * Reset sandi hybrid (HTTPS API Resend/Brevo + fallback *one-time reset link* 30 menit di `/admin`).
   * Penomoran surat: nomor kolektif event, pola `{NO_URUT}`, atau override kolom `Nomor Surat` dari Excel.
4. **Identitas Visual & Warna Resmi:**
   * **Palet Brand:** *Civic Teal Ink & Brass Seal* (`#0F4C5C` Primary Ink, `#1D6F72` Secondary, `#B45309` Brass Seal, `#F7F5F0` Warm Paper, `#FFFFFF` Surface, `#E2DDD4` Hairline).
   * **Tipografi:** `Newsreader` (Editorial/Dokumen) + `Plus Jakarta Sans` (UI) + `JetBrains Mono` (Data/NISN/Countdown).
   * **Brand Mark:** SVG Amplop Kabar (`#0F4C5C`) + Segel Kuningan Bercentang (`#B45309`) — tanpa logo kotak huruf polos dan tanpa emoji UI.
   * **Portal Instansi:** *Light-First* + 5 Preset Tema Terkurasi + warna status terkunci WCAG AA.

---

## Status Tahapan Pengembangan

### Tahap 1 — PRD, Sitemap & User Flow `[SELESAI]`
- [x] Menyusun spesifikasi produk Kabary di [PRD.md](./PRD.md)
- [x] Menyusun hierarki rute & status di [SITEMAP.md](./SITEMAP.md)
- [x] Menyusun alur pengguna *end-to-end* di [USERFLOW.md](./USERFLOW.md)

### Tahap 2 — Analisis & Kebutuhan Sistem `[SELESAI]`
- [x] Menyusun 10 kebutuhan fungsional (`FR-01` s.d. `FR-10`), 6 aturan bisnis (`BR-01` s.d. `BR-06`), & `NFR` di [SYSTEM-SPEC.md](./SYSTEM-SPEC.md)
- [x] Merancang ERD & skema migrasi `0002_kabary_v2.sql` serta kontrak API lengkap di [DATA-API-SPEC.md](./DATA-API-SPEC.md)

### Tahap 3 — Desain Sistem `[SELESAI]`
- [x] Melakukan riset warna ekosistem Awanbeo & menetapkan *Civic Teal Ink & Brass Seal*
- [x] Menyusun 3-layer token, tipografi, komponen aksesibel, panduan *copywriting*, layout cetak A4, dan SVG Brand Mark di [DESIGN-SYSTEM.md](./DESIGN-SYSTEM.md)

### Tahap 4 — Prototype UI/UX di Figcraft (MCP) `[BERIKUTNYA — BELUM DIMULAI]`
*Tujuan: Membuat prototipe visual lengkap di Figcraft sesuai [DESIGN-SYSTEM.md](./DESIGN-SYSTEM.md) & [SITEMAP.md](./SITEMAP.md) sebelum melakukan refactor kode.*
- [ ] Pastikan **Figcraft MCP** aktif di chat baru (`C:\Program Files\ArtCraft\FigCraft\figcraft-cli.exe` sudah terkonfigurasi di `mcp_config.json`)
- [ ] Desain layar **1. Landing Page Kabary** (`/` — Hero editorial + mockup SKL bersegel, alur 3 langkah, simulasi demo, harga Starter vs Pro Rp 299K + Add-on)
- [ ] Desain layar **2. Portal Peserta** (`/s/[slug]` — Mode Countdown Terkunci Server, Form Verifikasi Fleksibel, & Modal Hasil "Amplop Kabar")
- [ ] Desain layar **3. Dokumen Resmi A4 & Verifikasi QR** (`/doc/[token]` & `/verify/[token]`)
- [ ] Desain layar **4. Dashboard Operator** (`/dashboard` & `/dashboard/events/[id]` 4-tab)
- [ ] Review & revisi prototipe bersama pemilik produk

### Tahap 5 — Implementasi & Penyelarasan Kode Kabary `[BELUM DIMULAI]`
*Basis kode MVP Lulusy sudah ada di repo (`pages/`, `server/`, `utils/`, `migrations/0001_init.sql`, `tests/lulusy.test.ts`). Pada tahap ini kita selaraskan ke spesifikasi Kabary v2:*
- [ ] Buat migrasi `migrations/0002_kabary_v2.sql` & perbarui `server/utils/schema.ts` + `db.ts` (lisensi level akun `schools.plan`, `addons_json`, kunci cek fleksibel, `password_resets`)
- [ ] Terapkan desain sistem *Civic Teal & Brass* + SVG Brand Mark ke `tailwind.config.js`, `assets/css/main.css`, dan seluruh halaman UI sesuai prototipe Figcraft
- [ ] Implementasikan rute & API baru: `/doc/[token]` (alias `/skl/[token]`), `/forgot-password`, `/privacy`, `/terms`, preset multi-event, penomoran `{NO_URUT}`, tombol purge peserta, dan Kwitansi SPJ BOS
- [ ] Perbarui & jalankan `npm test` (Vitest) serta `npm run build` (Cloudflare Pages)
- [ ] Deploy ke Cloudflare Pages + D1 + R2 (`kabary.awanbeo.my.id`) & update katalog `awans-port`
