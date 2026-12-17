# Sitemap — Kabary by Awanbeo

Dokumen ini mendefinisikan struktur halaman dan peta rute untuk platform **Kabary by Awanbeo** (`https://kabary.awanbeo.my.id`), sebagai pendamping spesifikasi di [PRD.md](./PRD.md) dan alur pengguna di [USERFLOW.md](./USERFLOW.md).

---

## 1. Hierarki Peta Situs

```mermaid
flowchart TD
  ROOT["/ (Landing Page Kabary)"] --> AUTH["Autentikasi Penyelenggara"]
  ROOT --> LEGAL["Halaman Legal (Fase 2)"]
  ROOT --> PORTAL["Portal Peserta & Dokumen"]
  ROOT --> ADMIN["/admin (Superadmin Awanbeo)"]

  AUTH --> REG["/register (Daftar Sekolah/Instansi)"]
  AUTH --> LOG["/login (Masuk Operator)"]
  AUTH --> FORGOT["/forgot-password (Reset Sandi - Fase 2)"]

  LOG --> DASH["/dashboard (Ringkasan & Daftar Event)"]
  REG --> DASH
  DASH --> EVT["/dashboard/events/[id] (Workspace 4 Tab)"]
  EVT --> TAB1["Tab 1: Data Peserta & Excel"]
  EVT --> TAB2["Tab 2: Jadwal, Kunci Cek & Tampilan"]
  EVT --> TAB3["Tab 3: Kop Surat & Dokumen Resmi"]
  EVT --> TAB4["Tab 4: Paket Pro (Rp 299K) & Add-on"]

  LEGAL --> PRIV["/privacy (Kebijakan Privasi UU PDP)"]
  LEGAL --> TERMS["/terms (Syarat & Ketentuan)"]

  PORTAL --> SLUG["/s/[slug] (Portal Pengumuman Multi-Event)"]
  SLUG --> DOC["/doc/[token] (Dokumen PDF A4 + QR · Alias: /skl/[token])"]
  DOC --> VERIFY["/verify/[token] (Verifikasi Keaslian QR Publik)"]
```

---

## 2. Daftar Rute & Status Implementasi

### A. Publik, Marketing & Legal
| Rute | Akses | Tujuan Utama | Status |
| :--- | :--- | :--- | :--- |
| `/` | Publik | Landing page produk Kabary, simulasi demo interaktif, & tabel harga | Sudah Ada di MVP |
| `/privacy` | Publik | Kebijakan privasi pengelolaan data peserta (kepatuhan UU PDP) | Rencana Fase 2 |
| `/terms` | Publik | Syarat & ketentuan layanan SaaS serta kebijakan lisensi event | Rencana Fase 2 |

### B. Portal Peserta & Dokumen Resmi
| Rute | Akses | Tujuan Utama | Status |
| :--- | :--- | :--- | :--- |
| `/s/[slug]` | Publik | Portal pengumuman per event (countdown terkunci server & form cek hasil) | Sudah Ada di MVP |
| `/doc/[token]` *(alias `/skl/[token]`)* | Publik (Starter & Pro) | Dokumen resmi PDF A4 siap cetak (SKL, Bukti SPMB, Surat Keterangan) + QR Code | `/skl/[token]` Ada di MVP; `/doc/[token]` Fase 2 |
| `/verify/[token]` | Publik | Halaman verifikasi keaslian dokumen digital saat QR Code dipindai | Sudah Ada di MVP |

### C. Auth & Workspace Penyelenggara
| Rute | Akses | Tujuan Utama | Status |
| :--- | :--- | :--- | :--- |
| `/register` | Publik | Pendaftaran mandiri akun sekolah/instansi + pembuatan starter event | Sudah Ada di MVP |
| `/login` | Publik | Halaman masuk operator penyelenggara | Sudah Ada di MVP |
| `/forgot-password` | Publik | Pemulihan kata sandi operator secara mandiri | Rencana Fase 2 |
| `/dashboard` | Operator | Ringkasan statistik pembukaan & manajemen daftar event | Sudah Ada di MVP |
| `/dashboard/events/[id]` | Operator | Workspace 4 tab: Data Peserta & Excel, Jadwal & Tampilan, Kop & Dokumen, Paket Pro | Sudah Ada di MVP |

### D. Superadmin Awanbeo
| Rute | Akses | Tujuan Utama | Status |
| :--- | :--- | :--- | :--- |
| `/admin` | Owner (`NUXT_ADMIN_SECRET`) | Generator kode lisensi `KABARY-PRO-...` & monitoring event terdaftar | Sudah Ada di MVP |
