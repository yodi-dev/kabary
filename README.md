# Kabary by Awanbeo

Platform **Self-Service Pengumuman Resmi Sekolah (Kelulusan, SPMB/PPDB, Pembagian Kelas) & Cetak SKL Digital Ber-QR Code** untuk sekolah SD, SMP, SMA/SMK, dan Madrasah di Indonesia.

Dibangun dengan **Nuxt 3 + Tailwind CSS + Cloudflare Pages + D1 (SQLite) + R2** agar biaya operasional server Rp 0, database tidak pernah *auto-pause*, dan siap melayani ribuan orang tua siswa secara serentak.

## Fitur Utama

- **Anti-Bocor Data Siswa**: Data siswa disimpan di database D1/SQLite (bukan file JSON publik). Pencarian hanya mengembalikan 1 data jika **NISN + Tanggal Lahir** cocok.
- **Countdown Terkunci Server**: Jadwal rilis dikunci menggunakan waktu server (mendukung WIB, WITA, WIT) dan tidak bisa diakali dengan memajukan jam HP.
- **Import Excel 1-Klik**: Unduh template `.xlsx`, unggah data siswa & kolom nilai mata pelajaran (`Nilai: Matematika`, dst.), otomatis menormalisasi NISN berawalan `0` dan format tanggal Excel.
- **Cetak PDF SKL Resmi + QR Verification**: Paket Pro membuka fitur cetak A4 Surat Keterangan Lulus (SKL) berkop surat sekolah, tanda tangan Kepsek, daftar nilai, dan QR Code yang dapat dipindai ke `/verify/[token]`.
- **Statistik Pembukaan Real-Time**: Pantau siswa mana yang sudah/belum membuka pengumuman dan ekspor rekap `.xlsx` untuk wali kelas.
- **Freemium + Aktivasi Kode Lisensi**: Gratis hingga 40 siswa per event; upgrade ke **Pro Sekolah (Rp 149.000/event)** menggunakan kode lisensi dari `/admin`.

---

## Pengembangan Lokal

1. Salin `.env.example` menjadi `.env`:
   ```bash
   cp .env.example .env
   ```
2. Install dependensi & jalankan server dev (otomatis membuat database lokal di `.data/kabary.sqlite` + data demo):
   ```bash
   npm install
   npm run dev
   ```
3. Jalankan unit & integration test:
   ```bash
   npm test
   ```

---

## Deploy ke Cloudflare Pages + D1 + R2 (`kabary.awanbeo.my.id`)

1. Buat database Cloudflare D1:
   ```bash
   npx wrangler d1 create kabary-db
   ```
   Salin `database_id` yang muncul ke `wrangler.toml`.
2. Jalankan migrasi tabel ke D1 remote:
   ```bash
   npm run db:migrate:remote
   ```
3. (Opsional) Buat bucket R2 untuk logo sekolah & tanda tangan Kepsek:
   ```bash
   npx wrangler r2 bucket create kabary-media
   ```
4. Build & deploy ke Cloudflare Pages:
   ```bash
   npm run build
   npx wrangler pages deploy .output/public --project-name=kabary
   ```
5. Di dashboard Cloudflare Pages (`Settings -> Environment Variables` & `Bindings`):
   - Tambahkan D1 binding `DB` -> `kabary-db`
   - Tambahkan R2 binding `BUCKET` -> `kabary-media`
   - Set environment variables: `NUXT_SESSION_SECRET`, `NUXT_ADMIN_SECRET`, `NUXT_PUBLIC_APP_URL=https://kabary.awanbeo.my.id`, `NUXT_PUBLIC_ADMIN_WA`
   - Hubungkan Custom Domain `kabary.awanbeo.my.id`.

---

## Snippet Integrasi ke `awans-port/data/projects.ts`

Tambahkan objek berikut ke array `projects` di repository `awans-port` agar **Kabary by Awanbeo** tampil di katalog utama:

```ts
  {
    id: 'kabary',
    title: 'Kabary by Awanbeo',
    subtitle: 'Portal pengumuman kelulusan, PPDB, & cetak SKL digital ber-QR Code untuk sekolah (Self-Service SaaS)',
    category: 'Pendidikan & Sekolah',
    badge: 'Produk Baru · SaaS Sekolah',
    featured: true,
    status: 'Live Demo',
    year: '2026',
    clientView: {
      targetAudience: 'Sekolah SD/MI, SMP/MTs, SMA/SMK, & Operator TU Sekolah',
      problem: 'Banyak sekolah masih memakai Google Form atau file JSON statis yang rawan membocorkan data seluruh siswa sebelum jadwal rilis, sementara operator kesulitan menerbitkan SKL satu per satu.',
      solution: 'Platform self-service pengumuman sekolah dengan countdown terkunci server, import Excel 1-klik, statistik pembukaan real-time, dan cetak PDF SKL resmi ber-QR Code.',
      keyBenefits: [
        'Anti-bocor data siswa: pencarian NISN + Tanggal Lahir diproses aman di server',
        'Countdown terkunci server (WIB/WITA/WIT) yang tidak bisa diakali lewat jam HP',
        'Import data & nilai dari Excel dengan normalisasi otomatis NISN berawalan nol',
        'Cetak PDF SKL resmi A4 berkop surat sekolah lengkap dengan QR Code verifikasi keaslian'
      ]
    },
    techView: {
      stack: ['Nuxt 3', 'Tailwind CSS', 'Cloudflare Pages', 'Cloudflare D1', 'Cloudflare R2'],
      architecture: 'Multi-tenant Edge SaaS di Cloudflare Pages dengan database serverless D1 (SQLite), penyimpanan aset R2, serta kriptografi Web Crypto PBKDF2 & HMAC.',
      technicalHighlights: [
        'Dual-runtime database adapter (Cloudflare D1 di produksi & Node 22 SQLite di lokal)',
        'Server-side SVG QR Code generator untuk verifikasi publik keaslian SKL',
        'Freemium self-service hingga 40 siswa & aktivasi Pro instan via kode lisensi'
      ]
    },
    links: {
      demo: 'https://kabary.awanbeo.my.id/s/sdn-merdeka-01-demo',
      demoLabel: 'Coba Demo Portal & SKL'
    },
    screenshots: []
  }
```
