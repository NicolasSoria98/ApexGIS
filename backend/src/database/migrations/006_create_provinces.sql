-- 24 jurisdicciones argentinas (23 provincias + CABA)
-- La columna geometry queda preparada para la fase GIS.
-- Los polígonos se cargarán desde el shapefile del IGN (EPSG:4326) en esa fase.
CREATE TABLE IF NOT EXISTS provinces (
  id         SERIAL       PRIMARY KEY,
  name       VARCHAR(100) NOT NULL,
  code       VARCHAR(20)  UNIQUE,          -- código INDEC de 2 dígitos (campo in1 del IGN)
  region_id  INTEGER      REFERENCES regions(id),
  geometry   GEOMETRY(MULTIPOLYGON, 4326), -- vacío hasta la fase GIS
  created_at TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_provinces_code      ON provinces(code);
CREATE INDEX IF NOT EXISTS idx_provinces_region_id ON provinces(region_id);
-- Índice espacial GIST listo para consultas geográficas futuras
CREATE INDEX IF NOT EXISTS idx_provinces_geometry  ON provinces USING GIST(geometry);

CREATE TRIGGER trg_provinces_updated_at
  BEFORE UPDATE ON provinces
  FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();
