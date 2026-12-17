export const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS schools (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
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
  theme_color TEXT NOT NULL DEFAULT 'navy',
  status TEXT NOT NULL DEFAULT 'PUBLISHED',
  plan TEXT NOT NULL DEFAULT 'FREE',
  preview_token TEXT NOT NULL,
  welcome_note TEXT,
  graduation_note TEXT,
  skl_number_format TEXT,
  skl_issue_place_date TEXT,
  skl_intro_text TEXT,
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
  name TEXT NOT NULL,
  class_name TEXT,
  exam_number TEXT,
  status TEXT NOT NULL DEFAULT 'LULUS',
  average_score REAL,
  grades_json TEXT,
  custom_note TEXT,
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
  note TEXT,
  max_uses INTEGER NOT NULL DEFAULT 1,
  used_count INTEGER NOT NULL DEFAULT 0,
  redeemed_event_id TEXT,
  redeemed_at TEXT,
  created_at TEXT NOT NULL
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
CREATE INDEX IF NOT EXISTS idx_events_school_id ON events(school_id);
CREATE INDEX IF NOT EXISTS idx_events_slug ON events(slug);
`;
