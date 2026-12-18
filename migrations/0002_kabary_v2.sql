-- Migrasi Kabary v2: Lisensi level akun, multi-event fleksibel, reset sandi hybrid

-- 1. Pembaruan tabel schools
ALTER TABLE schools ADD COLUMN org_type TEXT NOT NULL DEFAULT 'SEKOLAH';
ALTER TABLE schools ADD COLUMN plan TEXT NOT NULL DEFAULT 'FREE';
ALTER TABLE schools ADD COLUMN pro_activated_at TEXT;
ALTER TABLE schools ADD COLUMN pro_receipt_number TEXT;
ALTER TABLE schools ADD COLUMN addons_json TEXT NOT NULL DEFAULT '{}';
ALTER TABLE schools ADD COLUMN custom_domain TEXT;

-- 2. Pembaruan tabel events
ALTER TABLE events ADD COLUMN primary_key_label TEXT NOT NULL DEFAULT 'NISN';
ALTER TABLE events ADD COLUMN secondary_key_mode TEXT NOT NULL DEFAULT 'BIRTH_DATE';
ALTER TABLE events ADD COLUMN secondary_key_label TEXT;
ALTER TABLE events ADD COLUMN doc_template TEXT NOT NULL DEFAULT 'SKL';
ALTER TABLE events ADD COLUMN doc_number_format TEXT;
ALTER TABLE events ADD COLUMN prestige_config_json TEXT;

-- 3. Pembaruan tabel students
ALTER TABLE students ADD COLUMN access_code TEXT;
ALTER TABLE students ADD COLUMN doc_number TEXT;
ALTER TABLE students ADD COLUMN row_order INTEGER NOT NULL DEFAULT 0;
ALTER TABLE students ADD COLUMN extra_fields_json TEXT;

-- 4. Pembaruan tabel license_codes
ALTER TABLE license_codes ADD COLUMN scope TEXT NOT NULL DEFAULT 'PRO_ACCOUNT';
ALTER TABLE license_codes ADD COLUMN redeemed_school_id TEXT;

-- 5. Tabel baru password_resets
CREATE TABLE IF NOT EXISTS password_resets (
  id TEXT PRIMARY KEY,
  school_id TEXT NOT NULL,
  token_hash TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  used_at TEXT,
  created_at TEXT NOT NULL,
  FOREIGN KEY (school_id) REFERENCES schools(id) ON DELETE CASCADE
);

-- 6. Indeks tambahan
CREATE INDEX IF NOT EXISTS idx_password_resets_token_hash ON password_resets(token_hash);
CREATE INDEX IF NOT EXISTS idx_password_resets_school_id ON password_resets(school_id);
CREATE INDEX IF NOT EXISTS idx_students_event_row_order ON students(event_id, row_order);
