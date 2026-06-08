-- Núcleo analítico del sistema. Almacena indicadores operativos como series temporales.
-- Métricas previstas: AHT, CSAT, Calidad, Volumen, SLA.
CREATE TABLE IF NOT EXISTS metrics (
  id           UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id    INTEGER      REFERENCES clients(id),
  metric_key   VARCHAR(100) NOT NULL,  -- ej: 'AHT', 'CSAT', 'SLA_COMPLIANCE'
  metric_value NUMERIC,
  unit         VARCHAR(50),            -- ej: 'seconds', 'percent', 'count'
  period_start TIMESTAMPTZ,
  period_end   TIMESTAMPTZ,
  metadata     JSONB        NOT NULL DEFAULT '{}',
  created_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- Índices individuales para consultas de filtrado simple
CREATE INDEX IF NOT EXISTS idx_metrics_client_id    ON metrics(client_id);
CREATE INDEX IF NOT EXISTS idx_metrics_metric_key   ON metrics(metric_key);
CREATE INDEX IF NOT EXISTS idx_metrics_period_start ON metrics(period_start);
CREATE INDEX IF NOT EXISTS idx_metrics_period_end   ON metrics(period_end);

-- Índice compuesto para el patrón de consulta principal de los dashboards:
-- WHERE client_id = X AND metric_key = Y AND period_start >= Z AND period_end <= W
CREATE INDEX IF NOT EXISTS idx_metrics_dashboard
  ON metrics(client_id, metric_key, period_start, period_end);
