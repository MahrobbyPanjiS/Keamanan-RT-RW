CREATE TABLE users (
  id TEXT PRIMARY KEY,
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL UNIQUE,
  address TEXT,
  unit_rt TEXT,
  role TEXT NOT NULL CHECK (role IN ('warga','keamanan','rt','rw')),
  housing_status TEXT CHECK (housing_status IN ('PEMILIK','KONTRAK','KELUARGA') OR housing_status IS NULL),
  vehicle_plate TEXT,
  emergency_contact TEXT,
  password_hash TEXT NOT NULL,
  verification_status TEXT NOT NULL DEFAULT 'MENUNGGU_VERIFIKASI'
    CHECK (verification_status IN ('MENUNGGU_VERIFIKASI','TERVERIFIKASI','DITOLAK','NONAKTIF')),
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0,1)),
  created_by TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (created_by) REFERENCES users(id)
);
CREATE INDEX idx_users_phone ON users(phone);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_unit_rt ON users(unit_rt);
CREATE INDEX idx_users_vehicle_plate ON users(vehicle_plate);

CREATE TABLE sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TEXT NOT NULL,
  revoked_at TEXT,
  user_agent TEXT,
  ip_address TEXT,
  created_at TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX idx_sessions_user_id ON sessions(user_id);
CREATE INDEX idx_sessions_token_hash ON sessions(token_hash);
