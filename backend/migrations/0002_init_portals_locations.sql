CREATE TABLE map_geofences (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  polygon_geojson TEXT NOT NULL,
  stroke_color TEXT NOT NULL,
  fill_opacity REAL NOT NULL,
  is_visible INTEGER NOT NULL DEFAULT 1 CHECK (is_visible IN (0,1)),
  updated_by TEXT,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (updated_by) REFERENCES users(id)
);

CREATE TABLE map_houses (
  id TEXT PRIMARY KEY,
  block_code TEXT NOT NULL,
  house_number TEXT NOT NULL,
  label TEXT NOT NULL,
  unit_rt TEXT,
  center_lng REAL NOT NULL,
  center_lat REAL NOT NULL,
  width_m REAL NOT NULL,
  length_m REAL NOT NULL,
  rotation_deg REAL NOT NULL,
  height_m REAL NOT NULL,
  status_note TEXT,
  polygon_geojson TEXT NOT NULL,
  updated_by TEXT,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (updated_by) REFERENCES users(id)
);

CREATE TABLE portals (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  unit_rt TEXT,
  lng REAL NOT NULL,
  lat REAL NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('TERBUKA','TERTUTUP')),
  auto_close_note TEXT,
  updated_by TEXT,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (updated_by) REFERENCES users(id)
);

CREATE TABLE portal_logs (
  id TEXT PRIMARY KEY,
  portal_id TEXT NOT NULL,
  actor_id TEXT,
  old_status TEXT NOT NULL,
  new_status TEXT NOT NULL,
  note TEXT,
  created_at TEXT NOT NULL,
  FOREIGN KEY (portal_id) REFERENCES portals(id),
  FOREIGN KEY (actor_id) REFERENCES users(id)
);

CREATE TABLE officer_locations (
  officer_id TEXT PRIMARY KEY,
  lng REAL NOT NULL,
  lat REAL NOT NULL,
  accuracy_m REAL,
  heading REAL,
  mode TEXT NOT NULL CHECK (mode IN ('LIVE','SIMULASI','TERPUTUS')),
  is_inside_geofence INTEGER NOT NULL DEFAULT 1 CHECK (is_inside_geofence IN (0,1)),
  trail_json TEXT NOT NULL DEFAULT '[]',
  updated_at TEXT NOT NULL,
  FOREIGN KEY (officer_id) REFERENCES users(id)
);
