-- Optional dedicated staging D1 binding STUDY_DB. Never a public asset.
CREATE TABLE IF NOT EXISTS progress (
  owner TEXT PRIMARY KEY, version INTEGER NOT NULL, payload TEXT NOT NULL,
  finished INTEGER NOT NULL, updated INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS progress_updated ON progress(updated);
