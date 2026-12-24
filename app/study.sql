-- Optional dedicated staging D1 binding STUDY_DB. Never a public asset.
CREATE TABLE IF NOT EXISTS progress (
  owner TEXT PRIMARY KEY, version INTEGER NOT NULL, payload TEXT NOT NULL,
  finished INTEGER NOT NULL, updated INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS progress_updated ON progress(updated);
CREATE TABLE IF NOT EXISTS journals (
  owner TEXT PRIMARY KEY, version INTEGER NOT NULL, payload TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS browsers (
  owner TEXT NOT NULL, installation TEXT NOT NULL, expires INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY(owner,installation)
);
CREATE TABLE IF NOT EXISTS reader_resets (
  owner TEXT PRIMARY KEY, cutoff INTEGER NOT NULL
);
