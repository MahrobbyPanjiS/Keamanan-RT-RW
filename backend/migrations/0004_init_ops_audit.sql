CREATE TABLE guestbook_logs (
  id TEXT PRIMARY KEY,
  visitor_name TEXT NOT NULL,
  phone TEXT,
  destination_address TEXT,
  vehicle_type TEXT CHECK (vehicle_type IN ('MOTOR','MOBIL','JALAN_KAKI','EKSPEDISI')),
  vehicle_plate TEXT,
  is_matched_resident INTEGER NOT NULL DEFAULT 0 CHECK (is_matched_resident IN (0,1)),
  matched_user_id TEXT,
  purpose TEXT,
  note TEXT,
  entry_at TEXT NOT NULL,
  exit_at TEXT,
  recorded_by TEXT NOT NULL,
  closed_by TEXT,
  FOREIGN KEY (matched_user_id) REFERENCES users(id),
  FOREIGN KEY (recorded_by) REFERENCES users(id),
  FOREIGN KEY (closed_by) REFERENCES users(id)
);

CREATE TABLE patrol_shifts (
  id TEXT PRIMARY KEY,
  shift_type TEXT NOT NULL CHECK (shift_type IN ('PAGI','SIANG','MALAM')),
  shift_date TEXT NOT NULL,
  start_time TEXT NOT NULL,
  end_time TEXT NOT NULL,
  unit_rt TEXT,
  personnel_summary TEXT,
  checkpoints_json TEXT NOT NULL DEFAULT '[]',
  created_by TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (created_by) REFERENCES users(id)
);

CREATE TABLE patrol_checkins (
  id TEXT PRIMARY KEY,
  shift_id TEXT,
  officer_id TEXT NOT NULL,
  checkpoint_name TEXT NOT NULL,
  lng REAL,
  lat REAL,
  status TEXT NOT NULL CHECK (status IN ('AMAN','PERLU_PERHATIAN')),
  note TEXT,
  checked_at TEXT NOT NULL,
  FOREIGN KEY (shift_id) REFERENCES patrol_shifts(id),
  FOREIGN KEY (officer_id) REFERENCES users(id)
);

CREATE TABLE announcements (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  urgency TEXT NOT NULL CHECK (urgency IN ('INFO','WASPADA','DARURAT')),
  target_scope TEXT NOT NULL CHECK (target_scope IN ('SEMUA','WARGA','KHUSUS_PETUGAS','UNIT_RT')),
  target_rt TEXT,
  expires_at TEXT,
  created_by TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (created_by) REFERENCES users(id)
);

CREATE TABLE system_settings (
  key TEXT PRIMARY KEY,
  value_json TEXT NOT NULL,
  updated_by TEXT,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (updated_by) REFERENCES users(id)
);

INSERT INTO system_settings (key, value_json, updated_by, updated_at)
VALUES
  ('show_officers_to_residents', 'false', NULL, '1970-01-01T00:00:00Z'),
  ('self_register_requires_approval', 'true', NULL, '1970-01-01T00:00:00Z');

CREATE TABLE audit_logs (
  id TEXT PRIMARY KEY,
  actor_id TEXT,
  actor_role TEXT,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  summary TEXT NOT NULL,
  metadata_json TEXT,
  ip_address TEXT,
  created_at TEXT NOT NULL,
  FOREIGN KEY (actor_id) REFERENCES users(id)
);
