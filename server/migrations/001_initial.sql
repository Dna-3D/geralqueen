CREATE TABLE IF NOT EXISTS users (
  id BIGSERIAL PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('student', 'staff', 'admin')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS students (
  admission_no TEXT PRIMARY KEY,
  full_name TEXT NOT NULL,
  class_name TEXT NOT NULL,
  section TEXT NOT NULL CHECK (section IN ('Nursery', 'Primary', 'JSS', 'SSS')),
  age SMALLINT CHECK (age BETWEEN 2 AND 25),
  passport_url TEXT,
  user_id BIGINT REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS results (
  id BIGSERIAL PRIMARY KEY,
  admission_no TEXT NOT NULL REFERENCES students(admission_no) ON DELETE CASCADE,
  term TEXT NOT NULL,
  session TEXT NOT NULL,
  section TEXT NOT NULL CHECK (section IN ('Nursery', 'Primary', 'JSS', 'SSS')),
  subjects JSONB NOT NULL DEFAULT '[]'::jsonb,
  ratings JSONB NOT NULL DEFAULT '{}'::jsonb,
  attendance JSONB NOT NULL DEFAULT '{}'::jsonb,
  class_position INTEGER CHECK (class_position > 0),
  overall_average NUMERIC(5,2) CHECK (overall_average BETWEEN 0 AND 100),
  teacher_remark TEXT NOT NULL DEFAULT '',
  head_remark TEXT NOT NULL DEFAULT '',
  promotion_status TEXT NOT NULL DEFAULT '',
  next_term_begins DATE,
  is_published BOOLEAN NOT NULL DEFAULT false,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (admission_no, term, session)
);

CREATE TABLE IF NOT EXISTS pins (
  id BIGSERIAL PRIMARY KEY,
  pin_code CHAR(12) NOT NULL UNIQUE,
  serial_no TEXT NOT NULL UNIQUE,
  term TEXT NOT NULL,
  session TEXT NOT NULL,
  max_uses SMALLINT NOT NULL DEFAULT 3 CHECK (max_uses > 0),
  uses_count SMALLINT NOT NULL DEFAULT 0 CHECK (uses_count >= 0),
  bound_admission_no TEXT REFERENCES students(admission_no) ON DELETE SET NULL,
  purchased_by BIGINT NOT NULL REFERENCES users(id),
  tx_ref TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS payment_intents (
  tx_ref TEXT PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id),
  term TEXT NOT NULL,
  session TEXT NOT NULL,
  amount NUMERIC(10,2) NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'failed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS results_lookup_idx ON results (admission_no, session, term);
CREATE INDEX IF NOT EXISTS pins_owner_idx ON pins (purchased_by, created_at DESC);
