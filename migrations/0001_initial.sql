CREATE TABLE submissions (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('guest', 'ama', 'feedback')),
  alias TEXT CHECK (alias IS NULL OR length(alias) BETWEEN 1 AND 40),
  body TEXT NOT NULL CHECK (length(body) BETWEEN 1 AND 1000),
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'approved', 'rejected')),
  answer TEXT CHECK (answer IS NULL OR length(answer) BETWEEN 1 AND 2000),
  created_at INTEGER NOT NULL,
  CHECK (kind <> 'feedback' OR (status <> 'approved' AND alias IS NULL)),
  CHECK (kind <> 'ama' OR status <> 'approved'
    OR (answer IS NOT NULL AND length(trim(answer)) > 0))
);
CREATE INDEX submission_feed ON submissions(kind, status, created_at DESC, id DESC);
CREATE INDEX submission_age ON submissions(status, created_at);

CREATE TABLE pixels (
  x INTEGER NOT NULL CHECK (x BETWEEN 0 AND 31),
  y INTEGER NOT NULL CHECK (y BETWEEN 0 AND 31),
  color INTEGER NOT NULL CHECK (color BETWEEN 0 AND 7),
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (x, y)
);

CREATE TABLE reaction_votes (
  project TEXT NOT NULL,
  voter_day TEXT NOT NULL,
  reaction TEXT NOT NULL CHECK (reaction IN ('useful', 'clever', 'inspiring')),
  created_at INTEGER NOT NULL,
  PRIMARY KEY (project, voter_day)
);
CREATE INDEX vote_age ON reaction_votes(created_at);
CREATE TABLE reaction_totals (
  project TEXT NOT NULL,
  reaction TEXT NOT NULL,
  total INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (project, reaction)
);
CREATE TRIGGER count_vote AFTER INSERT ON reaction_votes
BEGIN
  INSERT INTO reaction_totals(project, reaction, total)
  VALUES (NEW.project, NEW.reaction, 1)
  ON CONFLICT(project, reaction) DO UPDATE SET total = total + 1;
END;

CREATE TABLE countries (
  code TEXT PRIMARY KEY CHECK (length(code) = 2),
  total INTEGER NOT NULL CHECK (total >= 0)
);
CREATE TABLE pairs (
  id TEXT PRIMARY KEY,
  host_hash TEXT NOT NULL,
  invite_hash TEXT UNIQUE,
  phone_hash TEXT,
  state TEXT NOT NULL CHECK (state IN ('open', 'waiting', 'active', 'closed')),
  selected TEXT NOT NULL,
  details INTEGER NOT NULL DEFAULT 0 CHECK (details IN (0, 1)),
  seq INTEGER NOT NULL DEFAULT 0,
  expires_at INTEGER NOT NULL
);
CREATE INDEX pair_expiry ON pairs(expires_at);
