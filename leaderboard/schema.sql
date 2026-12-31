-- All times are whole hundredths of a second. Run this once on the D1 database.
CREATE TABLE IF NOT EXISTS vajra_starts (
  token TEXT PRIMARY KEY,
  weather TEXT NOT NULL CHECK(weather IN ('sunset','storm')),
  started INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS starts_expiry ON vajra_starts(started);
CREATE TABLE IF NOT EXISTS vajra_best (
  weather TEXT NOT NULL CHECK(weather IN ('sunset','storm')),
  driver TEXT NOT NULL,
  name TEXT NOT NULL,
  total INTEGER NOT NULL CHECK(total BETWEEN 3600 AND 180000),
  lap INTEGER NOT NULL CHECK(lap >= 1750 AND 2 * lap <= total + 1),
  PRIMARY KEY (weather,driver)
);
CREATE INDEX IF NOT EXISTS board_order ON vajra_best(weather,total,driver);
