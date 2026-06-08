CREATE TABLE IF NOT EXISTS clients (
  id         SERIAL       PRIMARY KEY,
  name       VARCHAR(255) NOT NULL,
  code       VARCHAR(50)  UNIQUE,
  address    TEXT,
  phone      VARCHAR(50),
  email      VARCHAR(255),
  is_active  BOOLEAN      NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_clients_code      ON clients(code);
CREATE INDEX IF NOT EXISTS idx_clients_is_active ON clients(is_active);

CREATE TRIGGER trg_clients_updated_at
  BEFORE UPDATE ON clients
  FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();
