CREATE TABLE devices (
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  model       TEXT,
  serial      TEXT,
  kind        TEXT NOT NULL CHECK (kind IN ('physical','volume','image')),
  path        TEXT NOT NULL,
  size_bytes  INTEGER NOT NULL,
  sector_size INTEGER NOT NULL DEFAULT 512,
  parent_id   TEXT REFERENCES devices(id) ON DELETE CASCADE,
  file_system TEXT,
  last_seen   TEXT NOT NULL
);

CREATE TABLE scans (
  id            TEXT PRIMARY KEY,
  device_id     TEXT NOT NULL REFERENCES devices(id),
  kind          TEXT NOT NULL CHECK (kind IN ('quick','deep','deleted')),
  status        TEXT NOT NULL CHECK (status IN ('queued','running','paused','completed','cancelled','failed')),
  start_sector  INTEGER,
  end_sector    INTEGER,
  progress      REAL NOT NULL DEFAULT 0,
  files_found   INTEGER NOT NULL DEFAULT 0,
  read_errors   INTEGER NOT NULL DEFAULT 0,
  started_at    TEXT NOT NULL,
  finished_at   TEXT
);

CREATE TABLE found_files (
  id          INTEGER PRIMARY KEY,
  scan_id     TEXT NOT NULL REFERENCES scans(id) ON DELETE CASCADE,
  parent_id   INTEGER REFERENCES found_files(id) ON DELETE CASCADE,
  name        TEXT NOT NULL,
  is_dir      INTEGER NOT NULL DEFAULT 0,
  size_bytes  INTEGER NOT NULL DEFAULT 0,
  created_at  TEXT,
  modified_at TEXT,
  origin      TEXT NOT NULL CHECK (origin IN ('filesystem','reconstructed','deleted')),
  category    TEXT,
  extension   TEXT,
  quality     TEXT CHECK (quality IN ('good','partial','poor')),
  marked      INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX idx_found_files_tree ON found_files(scan_id, parent_id);
CREATE INDEX idx_found_files_name ON found_files(scan_id, name);

CREATE TABLE file_extents (
  file_id  INTEGER NOT NULL REFERENCES found_files(id) ON DELETE CASCADE,
  seq      INTEGER NOT NULL,
  offset   INTEGER NOT NULL,
  length   INTEGER NOT NULL,
  PRIMARY KEY (file_id, seq)
) WITHOUT ROWID;

CREATE TABLE file_signatures (
  id        TEXT PRIMARY KEY,
  name      TEXT NOT NULL,
  extension TEXT NOT NULL,
  category  TEXT NOT NULL,
  header    BLOB NOT NULL,
  footer    BLOB,
  max_size  INTEGER NOT NULL,
  enabled   INTEGER NOT NULL DEFAULT 1,
  builtin   INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE recovery_jobs (
  id           TEXT PRIMARY KEY,
  scan_id      TEXT NOT NULL REFERENCES scans(id) ON DELETE CASCADE,
  destination  TEXT NOT NULL,
  status       TEXT NOT NULL CHECK (status IN ('queued','running','completed','cancelled','failed')),
  files_ok     INTEGER NOT NULL DEFAULT 0,
  files_failed INTEGER NOT NULL DEFAULT 0,
  bytes_copied INTEGER NOT NULL DEFAULT 0,
  started_at   TEXT NOT NULL,
  finished_at  TEXT
);

CREATE TABLE recovery_items (
  job_id  TEXT NOT NULL REFERENCES recovery_jobs(id) ON DELETE CASCADE,
  file_id INTEGER NOT NULL REFERENCES found_files(id) ON DELETE CASCADE,
  status  TEXT NOT NULL CHECK (status IN ('pending','ok','partial','failed')),
  error   TEXT,
  PRIMARY KEY (job_id, file_id)
) WITHOUT ROWID;

CREATE TABLE clone_jobs (
  id           TEXT PRIMARY KEY,
  source_id    TEXT NOT NULL REFERENCES devices(id),
  destination  TEXT NOT NULL,
  status       TEXT NOT NULL CHECK (status IN ('queued','running','paused','completed','cancelled','failed')),
  bytes_copied INTEGER NOT NULL DEFAULT 0,
  read_errors  INTEGER NOT NULL DEFAULT 0,
  started_at   TEXT NOT NULL,
  finished_at  TEXT
);

CREATE TABLE logs (
  id      INTEGER PRIMARY KEY,
  scan_id TEXT REFERENCES scans(id) ON DELETE CASCADE,
  level   TEXT NOT NULL CHECK (level IN ('debug','info','warn','error')),
  message TEXT NOT NULL,
  at      TEXT NOT NULL
);

CREATE TABLE settings (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
) WITHOUT ROWID;
