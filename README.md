# ApexGIS

Plataforma de monitoreo y análisis operacional de centros de contacto.

## Stack

| Capa | Tecnología |
|---|---|
| Frontend | React 18 + Vite + Material UI |
| Backend | Node.js + Express |
| Base de datos | PostgreSQL + PostGIS |
| Autenticación | JWT (Access + Refresh Token) |
| Infraestructura | Docker Compose |

## Puertos

| Servicio | Puerto |
|---|---|
| Frontend | 5173 |
| Backend | 4000 |
| PostgreSQL | 5432 |

## Inicio rápido

```bash
# 1. Levantar toda la infraestructura
#    Las migraciones y seeds se ejecutan automáticamente al iniciar el backend.
docker compose up
```

El backend espera a que la base de datos esté lista (`service_healthy`) y luego corre
migraciones + seeds antes de arrancar el servidor. Ambas operaciones son **idempotentes**:
se pueden ejecutar múltiples veces sin efectos secundarios.

```bash
# Modo detached (en segundo plano)
docker compose up -d

# Ver logs del backend
docker compose logs -f backend

# Resetear base de datos completa (borra volúmenes)
docker compose down -v && docker compose up
```

### Desarrollo sin Docker (opcional)

```bash
# Backend
cd backend
cp .env.example .env   # ajustar valores si es necesario
npm install
npm run migrate:seed
npm run dev

# Frontend (en otra terminal)
cd frontend
cp .env.example .env
npm install
npm run dev
```

## Estructura del proyecto

```
ApexGIS/
├── frontend/          # React + Vite + MUI
├── backend/           # Node.js + Express
│   └── src/
│       ├── modules/   # Módulos por dominio (auth, users, clients, geography, metrics, simulation)
│       ├── config/    # Configuración de entorno y base de datos
│       ├── database/  # Migraciones y seeds
│       ├── middleware/ # Auth, autorización, errores
│       └── shared/    # Utilidades transversales
├── docker-compose.yml
└── .gitignore
```

## Módulos

| Módulo | Estado | Descripción |
|---|---|---|
| auth | ✅ Activo | Login, Access Token, Refresh Token |
| users | ✅ Activo | Gestión de usuarios |
| clients | ✅ Activo | Gestión de clientes |
| geography | 🔜 Preparado | Regiones, provincias, geometrías PostGIS |
| metrics | 🔜 Preparado | Series temporales, KPIs operacionales |
| simulation | 🔜 Preparado | Motor de simulación operacional |

## Credenciales iniciales

```
Email:    admin@apexgis.com
Password: Admin1234!
```

> Cambiar la contraseña en el primer inicio de sesión en producción.
