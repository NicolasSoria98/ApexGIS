# ── Etapa única: desarrollo ───────────────────────────────────────────────
FROM node:18-alpine

# Metadatos
LABEL maintainer="ApexGIS" \
      description="ApexGIS Backend — Node.js + Express"

WORKDIR /app

# Copiar package files primero para aprovechar la caché de capas de Docker.
# Si package.json no cambia, npm install no se re-ejecuta en rebuilds.
COPY package*.json ./

# Instalar todas las dependencias (incluyendo devDependencies para nodemon)
RUN npm install

# Copiar el código fuente.
# En desarrollo, este COPY es sobreescrito por el volume mount de docker-compose,
# pero es necesario para que la imagen sea funcional de forma autónoma.
COPY . .

# Make the entrypoint executable
RUN chmod +x entrypoint.sh

EXPOSE 4000

# Entrypoint runs migrations + seeds (both idempotent) before starting the server.
ENTRYPOINT ["./entrypoint.sh"]
CMD ["npm", "run", "dev"]
