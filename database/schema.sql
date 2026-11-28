CREATE TABLE IF NOT EXISTS profiles (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  age INTEGER NOT NULL CHECK (age >= 18),
  photo_url TEXT NOT NULL,
  bio TEXT NOT NULL,
  city TEXT NOT NULL,
  college TEXT,
  interests TEXT NOT NULL CHECK (json_valid(interests) AND json_type(interests) = 'array' AND json_array_length(interests) BETWEEN 3 AND 5),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
) STRICT;

CREATE TABLE IF NOT EXISTS swipes (
  id INTEGER PRIMARY KEY,
  from_user_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  to_user_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  action TEXT NOT NULL CHECK (action IN ('like', 'pass')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE (from_user_id, to_user_id),
  CHECK (from_user_id <> to_user_id)
) STRICT;
CREATE INDEX IF NOT EXISTS swipes_recipient ON swipes(to_user_id);

CREATE TABLE IF NOT EXISTS matches (
  id INTEGER PRIMARY KEY,
  user_one_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  user_two_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  matched_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE (user_one_id, user_two_id),
  CHECK (user_one_id < user_two_id)
) STRICT;
CREATE INDEX IF NOT EXISTS matches_second_user ON matches(user_two_id, matched_at);
CREATE INDEX IF NOT EXISTS matches_first_user ON matches(user_one_id, matched_at);
