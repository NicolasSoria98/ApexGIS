-- Regiones geográficas de Argentina
-- Ejemplos: NOA, NEA, Cuyo, Pampeana, Patagonia, Buenos Aires, CABA
CREATE TABLE IF NOT EXISTS regions (
  id         SERIAL       PRIMARY KEY,
  name       VARCHAR(100) NOT NULL,
  code       VARCHAR(20)  UNIQUE,
  created_at TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_regions_code ON regions(code);

CREATE TRIGGER trg_regions_updated_at
  BEFORE UPDATE ON regions
  FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();
