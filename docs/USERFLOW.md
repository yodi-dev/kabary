# User Flow — Kabary by Awanbeo

Dokumen ini menjabarkan alur interaksi utama tiap persona di platform **Kabary by Awanbeo**, merujuk pada peta rute di [SITEMAP.md](./SITEMAP.md) dan spesifikasi fitur di [PRD.md](./PRD.md).

---

## Ringkasan Persona

| Persona | Peran Utama |
| :--- | :--- |
| **Penyelenggara / Operator** | Staf TU sekolah, panitia PPDB, admin lembaga kursus/kampus, atau panitia seleksi yang mengelola data & jadwal pengumuman. |
| **Peserta / Wali Murid** | Siswa, orang tua, atau peserta seleksi yang mengecek hasil pengumuman dan mengunduh dokumen keterangan resmi. |
| **Verifikator Pihak Ketiga** | Panitia PPDB sekolah tujuan, instansi penerima, atau pihak lain yang memindai QR Code untuk memastikan keaslian dokumen. |
| **Owner / Admin Awanbeo** | Pengelola platform Kabary yang menerbitkan kode lisensi Pro setelah konfirmasi pembayaran QRIS/transfer. |

---

## Flow 1 — Onboarding & Publikasi Event (Penyelenggara)

Operator dapat menyiapkan portal pengumuman resmi secara mandiri dalam hitungan menit.

```mermaid
flowchart LR
  A["Daftar di /register"] --> B["Masuk /dashboard/events/[id]"]
  B --> C["Pilih Preset Event (Kelulusan / SPMB / Kelas / Seleksi)"]
  C --> D["Atur Kunci Cek, Jadwal Server & Tema"]
  D --> E["Unduh Template & Upload Excel Peserta"]
  E --> F["Uji Coba via Link Pratinjau (?preview=)"]
  F --> G["Sebar Link /s/[slug] & Broadcast WA"]
```

1. Penyelenggara mendaftar di `/register` (otomatis mendapat 1 starter event) atau membuat event baru dari `/dashboard`.
2. Di `/dashboard/events/[id]`, operator memilih jenis event (Kelulusan, SPMB/PPDB, Pembagian Kelas, atau Seleksi/Beasiswa), mengatur jadwal rilis (`WIB`/`WITA`/`WIT`), serta label kunci pencarian.
3. Operator mengunduh template `.xlsx`, mengisi data peserta dan kolom atribut/nilai, lalu mengunggahnya (sistem menormalisasi NISN berawalan `0`, format tanggal, dan nilai rata-rata).
4. Operator melengkapi Kop Surat, Logo, dan TTD Pimpinan/Kepsek (jika memakai fitur dokumen resmi).
5. Operator mengecek hasil tampilan menggunakan tautan **Pratinjau** (`?preview=<preview_token>`) sebelum jadwal rilis tiba, lalu menyebarkan tautan publik `/s/[slug]` menggunakan template pesan WhatsApp siap salin.

---

## Flow 2 — Pengecekan Hasil & Unduh Dokumen Resmi (Peserta / Wali Murid)

```mermaid
sequenceDiagram
  actor P as Peserta / Wali Murid
  participant UI as Portal /s/[slug]
  participant API as Server Kabary
  participant DOC as Dokumen /doc/[token]

  P->>UI: Buka tautan /s/[slug]
  UI->>API: GET /api/public/events/[slug]
  alt Sebelum Jadwal Rilis (serverNow < announcement_at)
    API-->>UI: isOpen: false + serverNow
    UI-->>P: Tampilkan Countdown Terkunci Server
  else Sudah Rilis (serverNow >= announcement_at)
    API-->>UI: isOpen: true
    UI-->>P: Tampilkan Form Kunci Verifikasi + Tgl Lahir/PIN
    P->>UI: Submit data peserta
    UI->>API: POST /api/public/events/[slug]/check
    alt Data Tidak Cocok
      API-->>UI: 404 Data tidak ditemukan
    else Data Cocok
      API-->>UI: Catat checked_count + kembalikan 1 data peserta
      UI-->>P: Tampilkan Modal Hasil + Rincian Nilai/Atribut
      opt Starter & Pro · Status Berhak Dokumen
        P->>DOC: Klik Unduh/Cetak Dokumen Resmi PDF A4
        DOC-->>P: Render Surat Resmi + QR Code Verifikasi
      end
    end
  end
```

---

## Flow 3 — Verifikasi Keaslian Dokumen (Verifikator)

```mermaid
flowchart LR
  A["Pindai QR Code pada PDF Cetak"] --> B["Buka /verify/[token]"]
  B --> C["Sistem Cek Token di Database"]
  C --> D["Tampilkan Status Sah, Penerbit, Nomor Surat & Data Peserta"]
```

1. Verifikator memindai QR Code yang tercetak di sudut dokumen PDF peserta.
2. Browser membuka `/verify/[token]` dan menampilkan badge **Dokumen Sah & Terdaftar** beserta identitas instansi penerbit, nama peserta, nomor identitas, status pengumuman, dan nomor surat resmi.

---

## Flow 4 — Upgrade Paket Pro Sekolah (Sekali Bayar via QRIS + Kode Lisensi)

```mermaid
flowchart LR
  A["Tab 4: Paket Pro & Add-on"] --> B["Klik Pesan via WhatsApp"]
  B --> C["Bayar QRIS/Transfer Rp 299.000"]
  C --> D["Admin Generate KABARY-PRO-XXXX di /admin"]
  D --> E["Operator Input Kode di Tab 4"]
  E --> F["Akun Sekolah Jadi Pro Permanen (Event & Peserta Unlimited)"]
```

1. Operator membuka **Tab 4 (Paket Pro & Add-on)** saat membutuhkan lebih dari 1 event aktif, kuota di atas 50 peserta, atau ingin memesan add-on (*Prestige / White-Label / Setup Kilat*).
2. Operator mengklik tombol WhatsApp (pesan otomatis terisi nama instansi dan email akun), lalu menyelesaikan pembayaran QRIS/transfer sebesar **Rp 299.000 sekali bayar**.
3. Admin Awanbeo membuat kode lisensi sekali pakai di `/admin` dan mengirimkannya ke operator.
4. Operator memasukkan kode di Tab 4; sistem memvalidasi secara atomik, meng-upgrade **seluruh akun sekolah menjadi Pro permanen** (event & peserta tanpa batas), dan menyediakan tombol cetak Kwitansi SPJ BOS.
