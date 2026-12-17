# Spesifikasi Data & Kontrak API — Kabary by Awanbeo

| Atribut | Detail |
| :--- | :--- |
| **Produk** | **Kabary by Awanbeo** (`https://kabary.awanbeo.my.id`) |
| **Tahap Roadmap** | **Tahap 2 — Analisis & Kebutuhan Sistem** |
| **Dokumen Terkait** | [PRD.md](./PRD.md) · [SYSTEM-SPEC.md](./SYSTEM-SPEC.md) |
| **Basis Migrasi** | `migrations/0001_init.sql` (MVP) → `migrations/0002_kabary_v2.sql` (Target Kabary) |

---

## 1. Entity Relationship Diagram (ERD)

```mermaid
erDiagram
  SCHOOLS ||--o{ EVENTS : "memiliki"
  SCHOOLS ||--o{ PASSWORD_RESETS : "meminta"
  SCHOOLS ||--o{ MEDIA_FILES : "mengunggah"
  EVENTS ||--o{ STUDENTS : "memuat"
  SCHOOLS ||--o{ LICENSE_CODES : "menukarkan"

  SCHOOLS {
    text id PK
    text name
    text org_type
    text npsn
    text jenjang
    text email UK
    text plan
    text pro_activated_at
    text addons_json
    text custom_domain
  }

  EVENTS {
    text id PK
    text school_id FK
    text slug UK
    text title
    text event_type
    text status
    text announcement_at
    text timezone
    text primary_key_label
    text secondary_key_mode
    text doc_template
    text doc_number_format
    text prestige_config_json
  }

  STUDENTS {
    text id PK
    text event_id FK
    text nisn
    text birth_date
    text access_code
    text name
    text status
    text doc_number
    int row_order
    text grades_json
    text extra_fields_json
    text verify_token UK
    int checked_count
  }

  LICENSE_CODES {
    text code PK
    text scope
    text note
    int max_uses
    int used_count
    text redeemed_school_id FK
    text redeemed_at
  }

  PASSWORD_RESETS {
    text id PK
    text school_id FK
    text token_hash
    text expires_at
    text used_at
  }

  MEDIA_FILES {
    text key PK
    text school_id FK
    text mime_type
    text data_base64
  }
```

---

## 2. Spesifikasi Skema Database (D1 / SQLite)

Mempertahankan nama tabel inti `schools`, `events`, dan `students` dari `migrations/0001_init.sql` agar migrasi ke `0002_kabary_v2.sql` tetap kompatibel ke belakang tanpa merusak data MVP.

### A. Perubahan pada `schools` (Level Akun & Lisensi Permanen)
| Kolom Baru | Tipe & Default | Keterangan |
| :--- | :--- | :--- |
| `org_type` | `TEXT NOT NULL DEFAULT 'SEKOLAH'` | `'SEKOLAH'`, `'MADRASAH'`, `'LEMBAGA'`, atau `'INSTANSI'` |
| `plan` | `TEXT NOT NULL DEFAULT 'FREE'` | `'FREE'` (Starter) atau `'PRO'` (Permanen seumur akun) |
| `pro_activated_at` | `TEXT` | Timestamp UTC saat akun di-upgrade ke Pro (dipakai di Kwitansi BOS) |
| `pro_receipt_number` | `TEXT` | Nomor kwitansi resmi Awanbeo untuk SPJ Dana BOS |
| `addons_json` | `TEXT NOT NULL DEFAULT '{}'` | JSON flag add-on: `{"prestige": bool, "whitelabel": bool}` |
| `custom_domain` | `TEXT` | Domain kustom sekolah (khusus add-on *White-Label*) |

### B. Perubahan pada `events` (Multi-Event & Kunci Fleksibel)
| Kolom Baru / Diubah | Tipe & Default | Keterangan |
| :--- | :--- | :--- |
| `status` | `TEXT NOT NULL DEFAULT 'PUBLISHED'` | Ditambah state `'ARCHIVED'` untuk membebaskan slot event aktif Starter |
| `primary_key_label` | `TEXT NOT NULL DEFAULT 'NISN'` | Label input kunci pertama (mis. `'NISN'`, `'Nomor Pendaftaran'`, `'ID Peserta'`) |
| `secondary_key_mode` | `TEXT NOT NULL DEFAULT 'BIRTH_DATE'` | `'BIRTH_DATE'`, `'ACCESS_CODE'`, atau `'NONE'` |
| `secondary_key_label` | `TEXT` | Label kustom kunci kedua jika mode `'ACCESS_CODE'` (mis. `'PIN Ujian'`) |
| `doc_template` | `TEXT NOT NULL DEFAULT 'SKL'` | `'SKL'`, `'SPMB'`, `'KELAS'`, atau `'SURAT_KETERANGAN'` |
| `doc_number_format` | `TEXT` | Nomor kolektif atau pola dinamis dengan `{NO_URUT}` |
| `prestige_config_json` | `TEXT` | Konfigurasi Add-on Prestige (animasi confetti, `hero_photo_url`, `principal_photo_url`) |

### C. Perubahan pada `students` (Peserta Fleksibel)
| Kolom Baru | Tipe & Default | Keterangan |
| :--- | :--- | :--- |
| `access_code` | `TEXT` | PIN / kode akses sekunder (dipakai jika `secondary_key_mode = 'ACCESS_CODE'`) |
| `doc_number` | `TEXT` | Override nomor surat khusus peserta dari Excel |
| `row_order` | `INTEGER NOT NULL DEFAULT 0` | Nomor urut peserta untuk placeholder `{NO_URUT}` |
| `extra_fields_json` | `TEXT` | Atribut tambahan non-nilai (mis. jadwal daftar ulang, ruang kelas, wali kelas) |

### D. Pembaruan `license_codes` & Tabel Baru `password_resets`
* **`license_codes`**: Tambah kolom `scope TEXT NOT NULL DEFAULT 'PRO_ACCOUNT'` (`'PRO_ACCOUNT'`, `'ADDON_PRESTIGE'`, `'ADDON_WHITELABEL'`) dan `redeemed_school_id TEXT`.
* **`password_resets`**: `id TEXT PRIMARY KEY`, `school_id TEXT NOT NULL`, `token_hash TEXT NOT NULL`, `expires_at TEXT NOT NULL`, `used_at TEXT`, `created_at TEXT NOT NULL`.

---

## 3. Kontrak API

### 3.1. Auth & Pemulihan Sandi
| Method & Path | Auth | Request Ringkas | Response / Error Utama |
| :--- | :--- | :--- | :--- |
| `POST /api/auth/register` | Publik | `{ schoolName, orgType, jenjang, email, password, npsn? }` | `200` `{ school, starterEventId }` · `409` email terdaftar |
| `POST /api/auth/login` | Publik (RL 10/m) | `{ email, password }` | `200` `{ school }` + set cookie · `401` · `429` |
| `POST /api/auth/logout` | Cookie | — | `200` `{ ok: true }` |
| `GET /api/auth/me` | Cookie (Opsional) | — | `200` `{ school }` (termasuk `plan` & `addons`) atau `{ school: null }` |
| `POST /api/auth/forgot-password` | Publik (RL 5/m) | `{ email }` | `200` `{ ok: true, mode: 'email' \| 'admin_manual' }` |
| `POST /api/auth/reset-password` | Publik | `{ token, newPassword }` | `200` `{ ok: true }` · `400` token kadaluarsa/tidak valid |

### 3.2. Dashboard Profil, Media, Event & Peserta
| Method & Path | Auth | Request Ringkas | Response / Error Utama |
| :--- | :--- | :--- | :--- |
| `PUT /api/dashboard/school` | Operator | Profil instansi, kop surat, Kepsek | `200` `{ ok: true }` |
| `POST /api/dashboard/media` | Operator | `{ kind: 'logo'\|'signature'\|'hero'\|'principal', mimeType, dataBase64 }` | `200` `{ url }` · `400` ukuran/format |
| `GET /api/dashboard/events` | Operator | — | `200` `{ events, quota: { plan, activeCount, maxActive } }` |
| `POST /api/dashboard/events` | Operator | `{ title, event_type, academic_year, timezone, announcement_local }` | `200` `{ id, slug }` · `402` melebihi 1 event aktif Starter |
| `GET /api/dashboard/events/[id]` | Operator | — | `200` `{ school, event, students }` · `404` |
| `PUT /api/dashboard/events/[id]` | Operator | Pengaturan portal, jadwal, kunci cek, status (`ARCHIVED`), format dokumen | `200` `{ ok: true, slug }` · `402` unarchive melanggar kuota · `409` slug bentrok |
| `POST /api/dashboard/events/[id]/students/import` | Operator | `{ mode: 'upsert'\|'replace', students: [...] }` | `200` `{ inserted, updated }` · `402` melebihi 50 peserta Starter |
| `POST /api/dashboard/events/[id]/students` | Operator | Data 1 peserta manual | `200` `{ ok: true, id }` · `402` kuota penuh |
| `DELETE /api/dashboard/events/[id]/students/[studentId]` | Operator | — | `200` `{ ok: true }` |
| `DELETE /api/dashboard/events/[id]/students/purge` | Operator | `{ confirmSlug }` | `200` `{ deletedCount }` (Kepatuhan UU PDP) |

### 3.3. Lisensi, Add-on & Kwitansi BOS
| Method & Path | Auth | Request Ringkas | Response / Error Utama |
| :--- | :--- | :--- | :--- |
| `POST /api/dashboard/redeem` | Operator | `{ code }` | `200` `{ scope, plan, addons }` · `404` kode salah · `409` sudah terpakai |
| `GET /api/dashboard/receipt` | Operator (`PRO`) | — | `200` Data Kwitansi SPJ BOS (nomor kwitansi, instansi, Rp 299.000, tanggal) |

### 3.4. Portal Publik, Dokumen Resmi & Verifikasi QR
| Method & Path | Auth | Request Ringkas | Response / Error Utama |
| :--- | :--- | :--- | :--- |
| `GET /api/public/events/[slug]` | Publik (`?preview=`) | Query `preview` opsional | `200` `{ serverNow, isOpen, isPreview, event, school, prestige }` *(tanpa list peserta)* |
| `POST /api/public/events/[slug]/check` | Publik (RL 15/m) | `{ primaryKey, secondaryKey?, previewToken? }` | `200` `{ student, docToken, graduationNote }` · `403` belum buka · `404` tidak cocok |
| `GET /api/public/doc/[token]` *(alias `/api/public/skl/[token]`)* | Publik (`?preview=`) | Query `preview` opsional | `200` `{ verifyUrl, qrSvg, student, event, school }` (Aktif untuk Starter & Pro) |
| `GET /api/public/verify/[token]` | Publik | — | `200` `{ verified: true, document, student, school }` · `404` |

### 3.5. Superadmin (`/admin`)
| Method & Path | Auth | Request Ringkas | Response / Error Utama |
| :--- | :--- | :--- | :--- |
| `GET /api/admin/overview` | `x-admin-secret` | — | `200` `{ schools, events, licenses }` · `401` |
| `POST /api/admin/licenses` | `x-admin-secret` | `{ scope, count, note, maxUses }` | `200` `{ codes: [...] }` |
| `POST /api/admin/reset-link` | `x-admin-secret` | `{ schoolId }` | `200` `{ resetUrl, expiresAt }` |
