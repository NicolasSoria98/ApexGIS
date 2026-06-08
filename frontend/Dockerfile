# ── Etapa única: desarrollo ───────────────────────────────────────────────
FROM node:18-alpine

LABEL maintainer="ApexGIS" \
      description="ApexGIS Frontend — React + Vite"

WORKDIR /app

# Copiar package files primero para caché de capas
COPY package*.json ./

RUN npm install

# Copiar el código fuente.
# En desarrollo, el volume mount de docker-compose sobrescribe este COPY.
COPY . .

EXPOSE 5173

# El flag --host está configurado en vite.config.js (host: true)
# para que el dev server escuche en 0.0.0.0 y sea accesible fuera del contenedor
CMD ["npm", "run", "dev"]
