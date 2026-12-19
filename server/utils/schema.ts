export const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS schools (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  org_type TEXT NOT NULL DEFAULT 'SEKOLAH',
  npsn TEXT,
  jenjang TEXT NOT NULL DEFAULT 'SD',
  kabupaten TEXT,
  provinsi TEXT,
  address TEXT,
  kop_header_1 TEXT,
  kop_header_2 TEXT,
  principal_name TEXT,
  principal_nip TEXT,
  logo_url TEXT,
  signature_url TEXT,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  plan TEXT NOT NULL DEFAULT 'FREE',
  pro_activated_at TEXT,
  pro_receipt_number TEXT,
  addons_json TEXT NOT NULL DEFAULT '{}',
  custom_domain TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS events (
  id TEXT PRIMARY KEY,
  school_id TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  event_type TEXT NOT NULL DEFAULT 'KELULUSAN',
  academic_year TEXT NOT NULL,
  announcement_at TEXT NOT NULL,
  timezone TEXT NOT NULL DEFAULT 'WIB',
  theme_color TEXT NOT NULL DEFAULT 'teal',
  status TEXT NOT NULL DEFAULT 'PUBLISHED',
  plan TEXT NOT NULL DEFAULT 'FREE',
  preview_token TEXT NOT NULL,
  welcome_note TEXT,
  graduation_note TEXT,
  wa_template TEXT,
  skl_number_format TEXT,
  skl_issue_place_date TEXT,
  skl_intro_text TEXT,
  primary_key_label TEXT NOT NULL DEFAULT 'NISN',
  secondary_key_mode TEXT NOT NULL DEFAULT 'BIRTH_DATE',
  secondary_key_label TEXT,
  doc_template TEXT NOT NULL DEFAULT 'SKL',
  doc_number_format TEXT,
  prestige_config_json TEXT,
  is_demo INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  FOREIGN KEY (school_id) REFERENCES schools(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS students (
  id TEXT PRIMARY KEY,
  event_id TEXT NOT NULL,
  nisn TEXT NOT NULL,
  birth_date TEXT NOT NULL,
  birth_place TEXT,
  access_code TEXT,
  name TEXT NOT NULL,
  class_name TEXT,
  exam_number TEXT,
  status TEXT NOT NULL DEFAULT 'LULUS',
  average_score REAL,
  grades_json TEXT,
  custom_note TEXT,
  doc_number TEXT,
  row_order INTEGER NOT NULL DEFAULT 0,
  extra_fields_json TEXT,
  verify_token TEXT NOT NULL UNIQUE,
  checked_count INTEGER NOT NULL DEFAULT 0,
  first_checked_at TEXT,
  last_checked_at TEXT,
  UNIQUE(event_id, nisn),
  FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS license_codes (
  code TEXT PRIMARY KEY,
  plan TEXT NOT NULL DEFAULT 'PRO',
  scope TEXT NOT NULL DEFAULT 'PRO_ACCOUNT',
  note TEXT,
  max_uses INTEGER NOT NULL DEFAULT 1,
  used_count INTEGER NOT NULL DEFAULT 0,
  redeemed_event_id TEXT,
  redeemed_school_id TEXT,
  redeemed_at TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS password_resets (
  id TEXT PRIMARY KEY,
  school_id TEXT NOT NULL,
  token_hash TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  used_at TEXT,
  created_at TEXT NOT NULL,
  FOREIGN KEY (school_id) REFERENCES schools(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS media_files (
  key TEXT PRIMARY KEY,
  mime_type TEXT NOT NULL,
  data_base64 TEXT NOT NULL,
  school_id TEXT,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_students_event_nisn ON students(event_id, nisn);
CREATE INDEX IF NOT EXISTS idx_students_verify_token ON students(verify_token);
CREATE INDEX IF NOT EXISTS idx_students_event_row_order ON students(event_id, row_order);
CREATE INDEX IF NOT EXISTS idx_events_school_id ON events(school_id);
CREATE INDEX IF NOT EXISTS idx_events_slug ON events(slug);
CREATE INDEX IF NOT EXISTS idx_password_resets_token_hash ON password_resets(token_hash);
CREATE INDEX IF NOT EXISTS idx_password_resets_school_id ON password_resets(school_id);
`;
