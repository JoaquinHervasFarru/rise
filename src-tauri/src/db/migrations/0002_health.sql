CREATE TABLE health_checks (
  id                  TEXT PRIMARY KEY,
  device_id           TEXT NOT NULL REFERENCES devices(id) ON DELETE CASCADE,
  status              TEXT NOT NULL CHECK (status IN ('queued','running','paused','completed','cancelled','failed')),
  verdict             TEXT CHECK (verdict IN ('good','warning','failing')),
  smart_json          TEXT, -- informe S.M.A.R.T. tal cual; NULL si el dispositivo no lo expone
  avg_bytes_per_sec   INTEGER,
  min_bytes_per_sec   INTEGER,
  read_errors         INTEGER NOT NULL DEFAULT 0,
  started_at          TEXT NOT NULL,
  finished_at         TEXT
);
CREATE INDEX idx_health_checks_device ON health_checks(device_id, started_at);

CREATE TABLE health_segments (
  check_id        TEXT NOT NULL REFERENCES health_checks(id) ON DELETE CASCADE,
  seq             INTEGER NOT NULL,
  start_byte      INTEGER NOT NULL,
  end_byte        INTEGER NOT NULL,
  bytes_per_sec   INTEGER NOT NULL,
  status          TEXT NOT NULL CHECK (status IN ('ok','slow','unreadable')),
  read_errors     INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (check_id, seq)
) WITHOUT ROWID;
