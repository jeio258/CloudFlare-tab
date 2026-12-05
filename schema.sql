-- GoTab v2 数据模型（幂等）
CREATE TABLE IF NOT EXISTS users(
  id TEXT PRIMARY KEY, username TEXT UNIQUE NOT NULL, password TEXT NOT NULL,
  nickname TEXT DEFAULT '', email TEXT DEFAULT '', phone TEXT DEFAULT '', avatar TEXT DEFAULT '',
  sex INTEGER DEFAULT 0, birthday TEXT DEFAULT '', role TEXT NOT NULL DEFAULT 'user',
  status INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS user_data(
  user_id TEXT PRIMARY KEY, data TEXT NOT NULL, timestamp INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS notices(
  id TEXT PRIMARY KEY, title TEXT NOT NULL, content TEXT DEFAULT '', status INTEGER NOT NULL DEFAULT 0,
  created_by TEXT DEFAULT '', created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS default_data(
  id INTEGER PRIMARY KEY CHECK (id = 1), data TEXT NOT NULL, created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS default_data_history(
  id TEXT PRIMARY KEY, data TEXT NOT NULL, enabled INTEGER NOT NULL DEFAULT 0,
  created_by TEXT DEFAULT '', created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS shares(
  user_id TEXT PRIMARY KEY, code TEXT UNIQUE NOT NULL, title TEXT DEFAULT '', description TEXT DEFAULT '',
  keywords TEXT DEFAULT '', say TEXT DEFAULT '', enabled INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS site_settings(key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS engines(
  id TEXT PRIMARY KEY, user_id TEXT, name TEXT NOT NULL, url TEXT NOT NULL, icon TEXT DEFAULT '', sort INTEGER DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_shares_code ON shares(code);

-- 控制台通用业务表（每页一张，字段按现网列名）
CREATE TABLE IF NOT EXISTS wallpaper_sources(
  id TEXT PRIMARY KEY, title TEXT, url TEXT, type TEXT DEFAULT 'api', sort INTEGER DEFAULT 0,
  description TEXT, status INTEGER DEFAULT 1, updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS email_verifications (
  user_id TEXT,
  email TEXT NOT NULL,
  purpose TEXT NOT NULL,
  code TEXT NOT NULL,
  expires_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_email_codes ON email_verifications(email, purpose, expires_at);
