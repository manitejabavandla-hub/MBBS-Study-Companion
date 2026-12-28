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

-- Apply to the dedicated test database before enabling FRIENDS_PILOT.
CREATE TABLE IF NOT EXISTS friendships (
 id TEXT PRIMARY KEY, sender TEXT NOT NULL, sender_alias TEXT NOT NULL,
 recipient TEXT, recipient_alias TEXT, expires INTEGER NOT NULL,
 accepted INTEGER NOT NULL DEFAULT 0, CHECK(sender<>recipient)
);
CREATE INDEX IF NOT EXISTS friend_sender ON friendships(sender);
CREATE INDEX IF NOT EXISTS friend_recipient ON friendships(recipient);

-- Apply before setting READER_INSIGHTS=enabled. One sample/account/minute.
CREATE TABLE IF NOT EXISTS reader_samples (
  owner TEXT NOT NULL, minute INTEGER NOT NULL, chapter TEXT NOT NULL,
  viewport TEXT NOT NULL, PRIMARY KEY(owner,minute)
);
CREATE INDEX IF NOT EXISTS sample_time ON reader_samples(minute);

CREATE TABLE IF NOT EXISTS answer_flags (owner TEXT NOT NULL, question TEXT NOT NULL, created INTEGER NOT NULL, PRIMARY KEY(owner,question));
CREATE INDEX IF NOT EXISTS flag_time ON answer_flags(created);
