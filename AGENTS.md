# AGENTS.md — Kabary by Awanbeo

Panduan untuk AI coding agent yang bekerja di repositori **Kabary by Awanbeo** (portal pengumuman kelulusan, PPDB/SPMB, pembagian kelas, dan cetak SKL digital ber-QR Code untuk sekolah di Indonesia).

## Tech Stack

- **Framework:** Nuxt 3 (`^3.15.4`, Nitro preset `cloudflare-pages`) + TypeScript
- **Styling:** Tailwind CSS (`@nuxtjs/tailwindcss`) + `lucide-vue-next`
- **Database & Storage:** Cloudflare D1 (`kabary-db`, binding `DB`) + Cloudflare R2 (`kabary-media`, binding `BUCKET`), serta SQLite lokal (`.data/kabary.sqlite`) untuk development
- **Utilities:** `xlsx` (import/ekspor data & nilai siswa), `qrcode` (QR Code verifikasi SKL)
- **Testing & CLI:** Vitest (`vitest run`), Wrangler (`wrangler`)

---

## Daftar Skill yang Digunakan

Baca skill **hanya** saat tugas yang dikerjakan menyentuh area terkait agar konteks dan token tetap efisien:

### 1. Dokumentasi Framework & Library

| Skill          | Kapan Digunakan                                                                                                       |
| -------------- | --------------------------------------------------------------------------------------------------------------------- |
| `context7-mcp` | Mengambil dokumentasi & contoh kode terbaru untuk **Nuxt 3**, **Nitro**, **Vue 3**, **Vitest**, `xlsx`, dan `qrcode`. |

### 2. Cloudflare (Pages, D1, R2, Workers/Wrangler)

| Skill                    | Kapan Digunakan                                                                        |
| ------------------------ | -------------------------------------------------------------------------------------- |
| `wrangler`               | CLI utama untuk `wrangler.toml`, migrasi D1 lokal/remote, R2, build, dan deploy Pages. |
| `workers-best-practices` | Review dan penulisan kode server/Nitro di runtime Cloudflare edge.                     |
| `cloudflare`             | Konfigurasi layanan Cloudflare atau diagnosis error (`52x`, `1xxx`, `403`).            |
| `workers-development`    | Debugging local dev dengan binding D1/R2 serta inspeksi log/trace.                     |

### 3. Frontend, UI/UX & Styling

| Skill                 | Kapan Digunakan                                                                                                                       |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `ui-ux-pro-max`       | **Tata letak & hierarki visual:** merancang atau memperbaiki struktur halaman portal siswa, `/dashboard`, `/admin`, dan cetak SKL A4. |
| `ui-styling`          | **Implementasi komponen:** menulis class Tailwind CSS, state form, dialog, dropdown, tabel responsif, dan dark mode.                  |
| `emilkowalski-motion` | Micro-interaction atau animasi transisi state yang halus (opsional, setelah layout statis beres).                                     |

### 4. Keamanan & Kualitas Sistem

| Skill                                          | Kapan Digunakan                                                                                                                                                                       |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `security-audit`                               | Audit endpoint API (`server/api/**`), autentikasi PBKDF2/HMAC (`server/utils/crypto.ts`), rate limiting (`server/utils/rateLimit.ts`), validasi input Excel, dan proteksi data siswa. |
| `accessibility-compliance-accessibility-audit` | Audit aksesibilitas (WCAG) pada portal publik (`/s/[slug]`), halaman verifikasi (`/verify/[token]`), dan dashboard.                                                                   |
| `web-performance-optimization`                 | Optimasi performa, Core Web Vitals, dan ukuran bundle agar tahan lonjakan traffic serentak saat jam pengumuman.                                                                       |
| `image-optimization`                           | Optimasi aset gambar (logo sekolah, tanda tangan Kepsek di R2, `/images/tut-wuri.png`).                                                                                               |

### 5. Konten & SEO

| Skill         | Kapan Digunakan                                                                                      |
| ------------- | ---------------------------------------------------------------------------------------------------- |
| `seo`         | Optimasi meta tags, Open Graph, dan struktur HTML landing page (`pages/index.vue`).                  |
| `copywriting` | Penulisan dan penyempurnaan copy halaman utama, onboarding operator sekolah, dan paket Freemium/Pro. |

---

## Struktur Direktori Utama

- `pages/` — Halaman Nuxt (`index.vue`, `login.vue`, `register.vue`, `admin.vue`, `dashboard/**`, `s/[slug].vue`, `skl/[token].vue`, `verify/[token].vue`)
- `server/api/` — API endpoints Nitro untuk `auth`, `dashboard`, `admin`, `media`, dan `public`
- `server/utils/` — Utilitas server (`db.ts`, `schema.ts`, `crypto.ts`, `rateLimit.ts`)
- `migrations/` — Skema migrasi SQL D1 (`0001_init.sql`)
- `tests/` — Unit & integration test (`kabary.test.ts`)
- `wrangler.toml` — Konfigurasi Cloudflare Pages, D1 (`DB`), dan R2 (`BUCKET`)

---

## Perintah Penting

```bash
# Development lokal
npm run dev

# Menjalankan unit & integration test
npm test

# Build produksi (Cloudflare Pages preset)
npm run build

# Migrasi database D1 lokal & remote
npm run db:migrate:local
npm run db:migrate:remote
```

---

## Aturan Proyek yang Harus Dijaga

### Keamanan & Backend

1. **Anti-Bocor Data Siswa:** Pencarian di `/api/public/events/[slug]/check` hanya boleh mengembalikan 1 data siswa yang cocok (`NISN + Tanggal Lahir`), tidak boleh mengekspos daftar seluruh siswa ke publik.
2. **Isolasi Akses (Anti-IDOR):** Endpoint `/api/dashboard/**` wajib memvalidasi sesi dan kepemilikan _event_ sekolah agar operator sekolah A tidak bisa membaca atau mengubah data sekolah B.
3. **Countdown Terkunci Server:** Penentuan waktu rilis pengumuman (WIB/WITA/WIT) selalu divalidasi di server, bukan mengandalkan jam browser/client.
4. **Dual-Runtime Database:** Perubahan query atau skema database harus kompatibel dengan adaptor D1 (produksi) maupun SQLite lokal (`server/utils/db.ts` & `migrations/0001_init.sql`).
5. **Kompatibilitas Edge Runtime:** Jangan gunakan API khusus Node.js di `server/api/**` atau `server/utils/**` yang tidak didukung runtime Cloudflare Pages/Workers.
6. **Keamanan File Excel (`xlsx`):** Saat import/ekspor, batasi tipe dan ukuran file serta cegah _formula injection_ (sanitasi sel yang diawali `=`, `+`, `-`, `@` sebelum diekspor ulang).

### Frontend, UI & Cetak

7. **Sanitasi HTML (Anti-XSS):** Selalu escape/sanitasi input sebelum dirender ke DOM. Hindari `v-html` atau `innerHTML` untuk data dinamis (nama siswa, catatan, atau hasil import Excel).
8. **Validasi Form Client-Side:** Gunakan validasi form dengan pesan error inline yang konsisten di UI; hindari `alert()` atau `confirm()` bawaan browser.
9. **Tanggal & Timezone Konsisten:** Gunakan format tanggal lokal Indonesia dan timezone sesuai event (`Asia/Jakarta`, `Asia/Makassar`, atau `Asia/Jayapura`) secara konsisten di tampilan maupun halaman cetak SKL A4 agar tanggal tidak bergeser akibat UTC.
10. **Cetak SKL A4:** Jaga CSS `@media print` pada `pages/skl/[token].vue` agar tetap pas satu lembar A4 dan QR Code verifikasi tidak terpotong atau pecah saat dicetak.
11. **Konsistensi Bahasa UI:** Semua label, _toast_, tombol, dan pesan error untuk pengguna menggunakan Bahasa Indonesia yang rapi dan jelas.

### Verifikasi

12. **Wajib Tes Sebelum Selesai:** Jalankan `npm test` setelah melakukan perubahan pada logika backend, parser Excel, kriptografi, atau endpoint API.
