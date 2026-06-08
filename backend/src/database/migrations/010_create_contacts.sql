CREATE TABLE IF NOT EXISTS contacts (
  id               UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id        INTEGER     NOT NULL REFERENCES clients(id),
  province_id      INTEGER     REFERENCES provinces(id),
  channel_id       INTEGER     REFERENCES contact_channels(id),
  status_id        INTEGER     REFERENCES contact_statuses(id),
  started_at       TIMESTAMPTZ,
  ended_at         TIMESTAMPTZ,
  duration_seconds INTEGER,
  metadata         JSONB       NOT NULL DEFAULT '{}',
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_contacts_client_id   ON contacts(client_id);
CREATE INDEX IF NOT EXISTS idx_contacts_province_id ON contacts(province_id);
CREATE INDEX IF NOT EXISTS idx_contacts_channel_id  ON contacts(channel_id);
CREATE INDEX IF NOT EXISTS idx_contacts_status_id   ON contacts(status_id);
CREATE INDEX IF NOT EXISTS idx_contacts_started_at  ON contacts(started_at);
CREATE INDEX IF NOT EXISTS idx_contacts_created_at  ON contacts(created_at);

CREATE TRIGGER trg_contacts_updated_at
  BEFORE UPDATE ON contacts
  FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();
