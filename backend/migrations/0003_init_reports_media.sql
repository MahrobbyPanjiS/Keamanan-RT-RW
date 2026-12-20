CREATE TABLE reports (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  reporter_id TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('MALING_PENCURIAN','OTK','PEMULUNG_MENCURIGAKAN','KERIBUTAN','KDRT_SENSITIF','DARURAT_MEDIS_KEBAKARAN','GANGGUAN_FASILITAS','LAINNYA')),
  urgency TEXT NOT NULL CHECK (urgency IN ('RENDAH','SEDANG','TINGGI','SOS')),
  is_sensitive INTEGER NOT NULL DEFAULT 0 CHECK (is_sensitive IN (0,1)),
  silent_mode INTEGER NOT NULL DEFAULT 0 CHECK (silent_mode IN (0,1)),
  title TEXT NOT NULL,
  description TEXT,
  address TEXT,
  house_id TEXT,
  lng REAL,
  lat REAL,
  status TEXT NOT NULL DEFAULT 'MENUNGGU' CHECK (status IN ('MENUNGGU','DITANGANI','SELESAI','TIDAK_VALID','DIBATALKAN')),
  assigned_officer_id TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  resolved_at TEXT,
  FOREIGN KEY (reporter_id) REFERENCES users(id),
  FOREIGN KEY (house_id) REFERENCES map_houses(id),
  FOREIGN KEY (assigned_officer_id) REFERENCES users(id)
);

CREATE TABLE report_updates (
  id TEXT PRIMARY KEY,
  report_id TEXT NOT NULL,
  actor_id TEXT NOT NULL,
  status_before TEXT,
  status_after TEXT,
  note TEXT,
  created_at TEXT NOT NULL,
  FOREIGN KEY (report_id) REFERENCES reports(id) ON DELETE CASCADE,
  FOREIGN KEY (actor_id) REFERENCES users(id)
);

CREATE TABLE media_files (
  id TEXT PRIMARY KEY,
  sha256_hash TEXT NOT NULL UNIQUE,
  stored_rel_path TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  size_bytes INTEGER NOT NULL,
  ref_count INTEGER NOT NULL DEFAULT 1,
  created_by TEXT,
  created_at TEXT NOT NULL,
  FOREIGN KEY (created_by) REFERENCES users(id)
);

CREATE TABLE report_attachments (
  id TEXT PRIMARY KEY,
  report_id TEXT NOT NULL,
  media_id TEXT NOT NULL,
  is_purged INTEGER NOT NULL DEFAULT 0 CHECK (is_purged IN (0,1)),
  purged_by TEXT,
  purged_at TEXT,
  created_at TEXT NOT NULL,
  FOREIGN KEY (report_id) REFERENCES reports(id) ON DELETE CASCADE,
  FOREIGN KEY (media_id) REFERENCES media_files(id),
  FOREIGN KEY (purged_by) REFERENCES users(id)
);
