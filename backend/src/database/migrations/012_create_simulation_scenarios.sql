CREATE TABLE IF NOT EXISTS simulation_scenarios (
  id          SERIAL       PRIMARY KEY,
  client_id   INTEGER      REFERENCES clients(id) ON DELETE SET NULL,
  name        VARCHAR(255) NOT NULL UNIQUE,
  description TEXT,
  config      JSONB        NOT NULL DEFAULT '{}',
  status      VARCHAR(50)  NOT NULL DEFAULT 'DRAFT',  -- DRAFT | ACTIVE | PAUSED | COMPLETED
  is_active   BOOLEAN      NOT NULL DEFAULT TRUE,
  created_by  UUID         REFERENCES users(id) ON DELETE SET NULL,
  created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sim_scenarios_client_id ON simulation_scenarios(client_id);
CREATE INDEX IF NOT EXISTS idx_sim_scenarios_status    ON simulation_scenarios(status);
CREATE INDEX IF NOT EXISTS idx_sim_scenarios_is_active ON simulation_scenarios(is_active);

CREATE TRIGGER trg_sim_scenarios_updated_at
  BEFORE UPDATE ON simulation_scenarios
  FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();
