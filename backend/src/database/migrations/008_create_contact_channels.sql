-- Catálogo de canales de atención. Evita valores hardcodeados en la aplicación.
CREATE TABLE IF NOT EXISTS contact_channels (
  id   SERIAL       PRIMARY KEY,
  code VARCHAR(50)  NOT NULL UNIQUE,
  name VARCHAR(100) NOT NULL
);
