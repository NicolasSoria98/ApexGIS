CREATE TABLE IF NOT EXISTS simulation_config (
  id          SERIAL       PRIMARY KEY,
  scenario_id INTEGER      NOT NULL REFERENCES simulation_scenarios(id) ON DELETE CASCADE,
  param_key   VARCHAR(100) NOT NULL,
  param_value JSONB,
  description TEXT,
  created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  UNIQUE(scenario_id, param_key)
);

CREATE INDEX IF NOT EXISTS idx_sim_config_scenario_id ON simulation_config(scenario_id);

CREATE TRIGGER trg_sim_config_updated_at
  BEFORE UPDATE ON simulation_config
  FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();
